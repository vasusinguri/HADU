import Dexie, { Table } from 'dexie';
import { Book, Bookmark, Highlight, ReaderSettings } from '../types/book';
import { defaultSettings } from './defaults';
import { BookBinaryRecord, HaduStorageAdapter } from './types';

class BookDatabase extends Dexie {
  books!: Table<Book, string>;
  bookFiles!: Table<BookBinaryRecord, string>;
  bookmarks!: Table<Bookmark, string>;
  highlights!: Table<Highlight, string>;
  settings!: Table<ReaderSettings & { id: string }, string>;

  constructor() {
    super('HADUDatabase');

    // v1 stored binary fileData inline inside `books`
    this.version(1).stores({
      books: 'id, format, shelf, isFavorite, addedAt, lastReadAt, progress',
      bookmarks: 'id, bookId, createdAt',
      highlights: 'id, bookId, createdAt',
      settings: 'id',
    });

    // v2 isolates heavy binary blobs in `bookFiles` so `books` remains lightweight metadata
    this.version(2)
      .stores({
        books: 'id, format, shelf, isFavorite, addedAt, lastReadAt, progress',
        bookFiles: 'bookId',
        bookmarks: 'id, bookId, createdAt',
        highlights: 'id, bookId, createdAt',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        const booksTable = tx.table('books');
        const filesTable = tx.table('bookFiles');
        const keys = await booksTable.toCollection().primaryKeys();
        for (const key of keys) {
          const item = await booksTable.get(key);
          if (item?.fileData) {
            await filesTable.put({
              bookId: item.id,
              fileData: item.fileData,
            });
            const { fileData: _stripped, ...metadataOnly } = item;
            await booksTable.put(metadataOnly);
          }
        }
      });
  }
}

export const dexieDb = new BookDatabase();

function stripInlineBinary(book: Book): Book {
  if (!book.fileData) return book;
  const { fileData: _stripped, ...metadataOnly } = book;
  return metadataOnly;
}

export const indexedDbStorageAdapter: HaduStorageAdapter = {
  kind: 'indexeddb',

  async getAllBooks(): Promise<Book[]> {
    const records = await dexieDb.books.orderBy('lastReadAt').reverse().toArray();
    return records.map(stripInlineBinary);
  },

  async getBook(id: string): Promise<Book | undefined> {
    const record = await dexieDb.books.get(id);
    return record ? stripInlineBinary(record) : undefined;
  },

  async saveBook(book: Book, explicitFileData?: ArrayBuffer): Promise<string> {
    const binaryData = explicitFileData ?? book.fileData;
    const metadataOnly = stripInlineBinary(book);

    await dexieDb.transaction('rw', dexieDb.books, dexieDb.bookFiles, async () => {
      await dexieDb.books.put(metadataOnly);
      if (binaryData) {
        await dexieDb.bookFiles.put({
          bookId: metadataOnly.id,
          fileData: binaryData,
        });
      }
    });

    return metadataOnly.id;
  },

  async getBookFileData(bookId: string): Promise<ArrayBuffer> {
    const fileRecord = await dexieDb.bookFiles.get(bookId);
    if (fileRecord?.fileData) {
      return fileRecord.fileData;
    }

    // Fallback in case a pre-migration inline record still exists
    const legacyBook = await dexieDb.books.get(bookId);
    if (legacyBook?.fileData) {
      await dexieDb.bookFiles.put({
        bookId,
        fileData: legacyBook.fileData,
      });
      return legacyBook.fileData;
    }

    throw new Error(`Book binary not found in storage for "${bookId}".`);
  },

  async deleteBook(id: string): Promise<void> {
    await dexieDb.transaction(
      'rw',
      dexieDb.books,
      dexieDb.bookFiles,
      dexieDb.bookmarks,
      dexieDb.highlights,
      async () => {
        await dexieDb.books.delete(id);
        await dexieDb.bookFiles.delete(id);
        await dexieDb.bookmarks.where('bookId').equals(id).delete();
        await dexieDb.highlights.where('bookId').equals(id).delete();
      }
    );
  },

  async updateBookProgress(
    id: string,
    progress: number,
    currentLocation?: string,
    currentPage?: number,
    totalPages?: number
  ): Promise<void> {
    const updates: Partial<Book> = {
      progress: Math.min(100, Math.max(0, Math.round(progress))),
      lastReadAt: Date.now(),
    };
    if (currentLocation !== undefined) updates.currentLocation = currentLocation;
    if (currentPage !== undefined) updates.currentPage = currentPage;
    if (totalPages !== undefined) updates.totalPages = totalPages;

    await dexieDb.books.update(id, updates);
  },

  async updateBookZoom(id: string, zoomScale: number | undefined): Promise<void> {
    await dexieDb.books.update(id, { zoomScale });
  },

  async addReadingTime(id: string, additionalMinutes: number): Promise<void> {
    const book = await dexieDb.books.get(id);
    if (book) {
      const current = book.readingTimeMinutes || 0;
      await dexieDb.books.update(id, { readingTimeMinutes: current + additionalMinutes });
    }
  },

  async toggleFavorite(id: string): Promise<boolean> {
    const book = await dexieDb.books.get(id);
    if (!book) return false;
    const newFav = !book.isFavorite;
    await dexieDb.books.update(id, { isFavorite: newFav });
    return newFav;
  },

  async updateBookShelf(id: string, shelf: Book['shelf']): Promise<void> {
    await dexieDb.books.update(id, { shelf });
  },

  async updateBookMetadata(
    id: string,
    updates: { title?: string; author?: string; tags?: string[] }
  ): Promise<void> {
    await dexieDb.books.update(id, updates);
  },

  async getBookmarksForBook(bookId: string): Promise<Bookmark[]> {
    return await dexieDb.bookmarks.where('bookId').equals(bookId).reverse().sortBy('createdAt');
  },

  async addBookmark(bookmark: Omit<Bookmark, 'id' | 'createdAt'>): Promise<Bookmark> {
    const newBookmark: Bookmark = {
      ...bookmark,
      id: 'bm_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      createdAt: Date.now(),
    };
    await dexieDb.bookmarks.add(newBookmark);
    return newBookmark;
  },

  async deleteBookmark(id: string): Promise<void> {
    await dexieDb.bookmarks.delete(id);
  },

  async getHighlightsForBook(bookId: string): Promise<Highlight[]> {
    return await dexieDb.highlights.where('bookId').equals(bookId).reverse().sortBy('createdAt');
  },

  async addHighlight(highlight: Omit<Highlight, 'id' | 'createdAt'>): Promise<Highlight> {
    const newHighlight: Highlight = {
      ...highlight,
      id: 'hl_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      createdAt: Date.now(),
    };
    await dexieDb.highlights.add(newHighlight);
    return newHighlight;
  },

  async deleteHighlight(id: string): Promise<void> {
    await dexieDb.highlights.delete(id);
  },

  async getStoredSettings(): Promise<ReaderSettings> {
    const stored = await dexieDb.settings.get('global_settings');
    if (stored) {
      const { id: _id, ...settings } = stored;
      return { ...defaultSettings, ...settings };
    }
    return defaultSettings;
  },

  async saveStoredSettings(settings: Partial<ReaderSettings>): Promise<ReaderSettings> {
    const current = await this.getStoredSettings();
    const updated = { ...current, ...settings };
    await dexieDb.settings.put({ id: 'global_settings', ...updated });
    return updated;
  },

  async exportLibraryMetadata(): Promise<string> {
    const books = await this.getAllBooks();
    const bookmarks = await dexieDb.bookmarks.toArray();
    const highlights = await dexieDb.highlights.toArray();
    const settings = await this.getStoredSettings();

    const exportObj = {
      version: 2,
      exportedAt: Date.now(),
      books: books.map((b) => ({
        id: b.id,
        title: b.title,
        author: b.author,
        format: b.format,
        fileSize: b.fileSize,
        fileName: b.fileName,
        storagePath: b.storagePath,
        progress: b.progress,
        currentPage: b.currentPage,
        totalPages: b.totalPages,
        currentLocation: b.currentLocation,
        zoomScale: b.zoomScale,
        shelf: b.shelf,
        tags: b.tags,
        readingTimeMinutes: b.readingTimeMinutes,
        isFavorite: b.isFavorite,
      })),
      bookmarks,
      highlights,
      settings,
    };

    return JSON.stringify(exportObj, null, 2);
  },
};
