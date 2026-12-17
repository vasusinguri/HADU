const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');

const DEFAULT_SETTINGS = {
  theme: 'light',
  fontFamily: 'serif',
  fontSize: 18,
  lineHeight: 1.7,
  letterSpacing: 0,
  marginHorizontal: 32,
  viewMode: 'paginated',
  brightness: 1.0,
  autoHideControls: false,
  ttsRate: 1.0,
};

function sanitizeSegment(value, fallback = 'book') {
  const cleaned = String(value || '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.+/g, '.');
  return cleaned || fallback;
}

/**
 * Native Windows filesystem storage backend under %APPDATA%\HADU\library.
 * Isolates lightweight JSON metadata from raw book binaries stored individually on disk.
 */
function createDesktopStorage(userDataDir) {
  const libraryDir = path.join(userDataDir, 'library');
  const booksDir = path.join(libraryDir, 'books');
  const metadataPath = path.join(libraryDir, 'metadata.json');

  let writeChain = Promise.resolve();
  let cachedState = null;

  async function ensureDirs() {
    await fsp.mkdir(booksDir, { recursive: true });
  }

  async function loadState() {
    if (cachedState) return cachedState;
    await ensureDirs();

    try {
      const raw = await fsp.readFile(metadataPath, 'utf8');
      const parsed = JSON.parse(raw);
      cachedState = {
        books: Array.isArray(parsed.books) ? parsed.books : [],
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      };
    } catch (err) {
      if (err && err.code !== 'ENOENT') {
        console.warn('[DesktopStorage] Reinitializing corrupt metadata store:', err.message);
      }
      cachedState = {
        books: [],
        bookmarks: [],
        highlights: [],
        settings: { ...DEFAULT_SETTINGS },
      };
      await persistState(cachedState);
    }

    return cachedState;
  }

  function persistState(state) {
    writeChain = writeChain.then(async () => {
      await ensureDirs();
      const tmpPath = `${metadataPath}.${process.pid}.tmp`;
      await fsp.writeFile(tmpPath, JSON.stringify(state, null, 2), 'utf8');
      await fsp.rename(tmpPath, metadataPath);
    });
    return writeChain;
  }

  function resolveBookBinaryPath(book) {
    if (book && typeof book.storagePath === 'string' && book.storagePath.length > 0) {
      const resolved = path.resolve(book.storagePath);
      const rootWithSep = booksDir.endsWith(path.sep) ? booksDir : booksDir + path.sep;
      if (resolved.startsWith(rootWithSep)) {
        return resolved;
      }
    }
    const ext = sanitizeSegment(book?.format || 'bin', 'bin');
    const safeId = sanitizeSegment(book?.id || 'unknown', 'unknown');
    return path.join(booksDir, `${safeId}.${ext}`);
  }

  function stripInlineBinary(book) {
    if (!book || typeof book !== 'object') return book;
    const { fileData: _stripped, ...metadataOnly } = book;
    return metadataOnly;
  }

  return {
    async getAllBooks() {
      const state = await loadState();
      return [...state.books]
        .sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0))
        .map(stripInlineBinary);
    },

    async getBook(id) {
      const state = await loadState();
      const found = state.books.find((b) => b.id === id);
      return found ? stripInlineBinary(found) : undefined;
    },

    async saveBook(book, explicitFileData) {
      const state = await loadState();
      const binaryInput = explicitFileData || book?.fileData;
      const cleanMeta = stripInlineBinary(book);
      const binaryPath = resolveBookBinaryPath(cleanMeta);

      if (binaryInput) {
        await ensureDirs();
        const nodeBuffer = Buffer.isBuffer(binaryInput)
          ? binaryInput
          : ArrayBuffer.isView(binaryInput)
          ? Buffer.from(binaryInput.buffer, binaryInput.byteOffset, binaryInput.byteLength)
          : Buffer.from(binaryInput);
        await fsp.writeFile(binaryPath, nodeBuffer);
      }

      const savedRecord = {
        ...cleanMeta,
        storagePath: binaryPath,
      };

      const existingIdx = state.books.findIndex((b) => b.id === savedRecord.id);
      if (existingIdx >= 0) {
        state.books[existingIdx] = savedRecord;
      } else {
        state.books.push(savedRecord);
      }

      await persistState(state);
      return savedRecord.id;
    },

    async getBookFileData(bookId) {
      const state = await loadState();
      const book = state.books.find((b) => b.id === bookId);
      if (!book) {
        throw new Error(`Book "${bookId}" not found in local library.`);
      }

      const binaryPath = resolveBookBinaryPath(book);
      const buffer = await fsp.readFile(binaryPath);
      return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    },

    async deleteBook(id) {
      const state = await loadState();
      const book = state.books.find((b) => b.id === id);

      if (book) {
        const binaryPath = resolveBookBinaryPath(book);
        if (fs.existsSync(binaryPath)) {
          await fsp.unlink(binaryPath).catch(() => {});
        }
      }

      state.books = state.books.filter((b) => b.id !== id);
      state.bookmarks = state.bookmarks.filter((bm) => bm.bookId !== id);
      state.highlights = state.highlights.filter((hl) => hl.bookId !== id);
      await persistState(state);
    },

    async updateBookProgress(id, progress, currentLocation, currentPage, totalPages) {
      const state = await loadState();
      const book = state.books.find((b) => b.id === id);
      if (!book) return;

      book.progress = Math.min(100, Math.max(0, Math.round(progress)));
      book.lastReadAt = Date.now();
      if (currentLocation !== undefined) book.currentLocation = currentLocation;
      if (currentPage !== undefined) book.currentPage = currentPage;
      if (totalPages !== undefined) book.totalPages = totalPages;

      await persistState(state);
    },

    async updateBookZoom(id, zoomScale) {
      const state = await loadState();
      const book = state.books.find((b) => b.id === id);
      if (!book) return;

      if (zoomScale === undefined) {
        delete book.zoomScale;
      } else {
        book.zoomScale = zoomScale;
      }
      await persistState(state);
    },

    async addReadingTime(id, additionalMinutes) {
      const state = await loadState();
      const book = state.books.find((b) => b.id === id);
      if (!book) return;

      book.readingTimeMinutes = (book.readingTimeMinutes || 0) + additionalMinutes;
      await persistState(state);
    },

    async toggleFavorite(id) {
      const state = await loadState();
      const book = state.books.find((b) => b.id === id);
      if (!book) return false;

      book.isFavorite = !book.isFavorite;
      await persistState(state);
      return book.isFavorite;
    },

    async updateBookShelf(id, shelf) {
      const state = await loadState();
      const book = state.books.find((b) => b.id === id);
      if (!book) return;

      book.shelf = shelf;
      await persistState(state);
    },

    async updateBookMetadata(id, updates) {
      const state = await loadState();
      const book = state.books.find((b) => b.id === id);
      if (!book) return;

      if (updates.title !== undefined) book.title = updates.title;
      if (updates.author !== undefined) book.author = updates.author;
      if (updates.tags !== undefined) book.tags = updates.tags;
      await persistState(state);
    },

    async getBookmarksForBook(bookId) {
      const state = await loadState();
      return state.bookmarks
        .filter((bm) => bm.bookId === bookId)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },

    async addBookmark(bookmark) {
      const state = await loadState();
      const newBookmark = {
        ...bookmark,
        id: 'bm_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        createdAt: Date.now(),
      };
      state.bookmarks.push(newBookmark);
      await persistState(state);
      return newBookmark;
    },

    async deleteBookmark(id) {
      const state = await loadState();
      state.bookmarks = state.bookmarks.filter((bm) => bm.id !== id);
      await persistState(state);
    },

    async getHighlightsForBook(bookId) {
      const state = await loadState();
      return state.highlights
        .filter((hl) => hl.bookId === bookId)
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    },

    async addHighlight(highlight) {
      const state = await loadState();
      const newHighlight = {
        ...highlight,
        id: 'hl_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        createdAt: Date.now(),
      };
      state.highlights.push(newHighlight);
      await persistState(state);
      return newHighlight;
    },

    async deleteHighlight(id) {
      const state = await loadState();
      state.highlights = state.highlights.filter((hl) => hl.id !== id);
      await persistState(state);
    },

    async getStoredSettings() {
      const state = await loadState();
      return { ...DEFAULT_SETTINGS, ...(state.settings || {}) };
    },

    async saveStoredSettings(settings) {
      const state = await loadState();
      state.settings = { ...DEFAULT_SETTINGS, ...(state.settings || {}), ...(settings || {}) };
      await persistState(state);
      return state.settings;
    },

    async exportLibraryMetadata() {
      const state = await loadState();
      return JSON.stringify(
        {
          version: 2,
          exportedAt: Date.now(),
          books: state.books.map(stripInlineBinary),
          bookmarks: state.bookmarks,
          highlights: state.highlights,
          settings: { ...DEFAULT_SETTINGS, ...(state.settings || {}) },
        },
        null,
        2
      );
    },
  };
}

module.exports = { createDesktopStorage };
