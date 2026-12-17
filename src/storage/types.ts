import { Book, Bookmark, Highlight, ReaderSettings } from '../types/book';

export type StorageBackendKind = 'indexeddb' | 'desktop-fs';

export interface BookBinaryRecord {
  bookId: string;
  fileData: ArrayBuffer;
}

/**
 * Storage contract separating lightweight library metadata from heavy book binaries.
 * Allows IndexedDB in browsers/PWAs and native Windows disk/SQLite storage in desktop builds.
 */
export interface HaduStorageAdapter {
  readonly kind: StorageBackendKind;

  // Books metadata & isolated binary files
  getAllBooks(): Promise<Book[]>;
  getBook(id: string): Promise<Book | undefined>;
  saveBook(book: Book, fileData?: ArrayBuffer): Promise<string>;
  getBookFileData(bookId: string): Promise<ArrayBuffer>;
  deleteBook(id: string): Promise<void>;

  updateBookProgress(
    id: string,
    progress: number,
    currentLocation?: string,
    currentPage?: number,
    totalPages?: number
  ): Promise<void>;
  updateBookZoom(id: string, zoomScale: number | undefined): Promise<void>;
  addReadingTime(id: string, additionalMinutes: number): Promise<void>;
  toggleFavorite(id: string): Promise<boolean>;
  updateBookShelf(id: string, shelf: Book['shelf']): Promise<void>;
  updateBookMetadata(
    id: string,
    updates: { title?: string; author?: string; tags?: string[] }
  ): Promise<void>;

  // Bookmarks
  getBookmarksForBook(bookId: string): Promise<Bookmark[]>;
  addBookmark(bookmark: Omit<Bookmark, 'id' | 'createdAt'>): Promise<Bookmark>;
  deleteBookmark(id: string): Promise<void>;

  // Highlights
  getHighlightsForBook(bookId: string): Promise<Highlight[]>;
  addHighlight(highlight: Omit<Highlight, 'id' | 'createdAt'>): Promise<Highlight>;
  deleteHighlight(id: string): Promise<void>;

  // Global settings & backup
  getStoredSettings(): Promise<ReaderSettings>;
  saveStoredSettings(settings: Partial<ReaderSettings>): Promise<ReaderSettings>;
  exportLibraryMetadata(): Promise<string>;
}
