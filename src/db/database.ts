import { Book, Bookmark, Highlight, ReaderSettings } from '../types/book';
import { getStorageAdapter } from '../storage';

export { defaultSettings } from '../storage/defaults';
export { getStorageAdapter, getStorageBackendKind } from '../storage';
export type { HaduStorageAdapter, StorageBackendKind } from '../storage';

// Books metadata & isolated binary access
export async function getAllBooks(): Promise<Book[]> {
  return await getStorageAdapter().getAllBooks();
}

export async function getBook(id: string): Promise<Book | undefined> {
  return await getStorageAdapter().getBook(id);
}

export async function saveBook(book: Book, fileData?: ArrayBuffer): Promise<string> {
  return await getStorageAdapter().saveBook(book, fileData);
}

export async function getBookFileData(bookId: string): Promise<ArrayBuffer> {
  return await getStorageAdapter().getBookFileData(bookId);
}

export async function resolveBookFileData(book: Book): Promise<ArrayBuffer> {
  if (book.fileData) {
    return book.fileData;
  }
  return await getBookFileData(book.id);
}

export async function exportBookFile(book: Book): Promise<void> {
  const fileData = await resolveBookFileData(book);
  const blob = new Blob([fileData]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = book.fileName || `${book.title}.${book.format}`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function updateBookProgress(
  id: string,
  progress: number,
  currentLocation?: string,
  currentPage?: number,
  totalPages?: number
): Promise<void> {
  await getStorageAdapter().updateBookProgress(id, progress, currentLocation, currentPage, totalPages);
}

export async function updateBookZoom(id: string, zoomScale: number | undefined): Promise<void> {
  await getStorageAdapter().updateBookZoom(id, zoomScale);
}

export async function addReadingTime(id: string, additionalMinutes: number): Promise<void> {
  await getStorageAdapter().addReadingTime(id, additionalMinutes);
}

export async function deleteBook(id: string): Promise<void> {
  await getStorageAdapter().deleteBook(id);
}

export async function toggleFavorite(id: string): Promise<boolean> {
  return await getStorageAdapter().toggleFavorite(id);
}

export async function updateBookShelf(id: string, shelf: Book['shelf']): Promise<void> {
  await getStorageAdapter().updateBookShelf(id, shelf);
}

export async function updateBookMetadata(
  id: string,
  updates: { title?: string; author?: string; tags?: string[] }
): Promise<void> {
  await getStorageAdapter().updateBookMetadata(id, updates);
}

// Bookmarks
export async function getBookmarksForBook(bookId: string): Promise<Bookmark[]> {
  return await getStorageAdapter().getBookmarksForBook(bookId);
}

export async function addBookmark(bookmark: Omit<Bookmark, 'id' | 'createdAt'>): Promise<Bookmark> {
  return await getStorageAdapter().addBookmark(bookmark);
}

export async function deleteBookmark(id: string): Promise<void> {
  await getStorageAdapter().deleteBookmark(id);
}

// Highlights
export async function getHighlightsForBook(bookId: string): Promise<Highlight[]> {
  return await getStorageAdapter().getHighlightsForBook(bookId);
}

export async function addHighlight(highlight: Omit<Highlight, 'id' | 'createdAt'>): Promise<Highlight> {
  return await getStorageAdapter().addHighlight(highlight);
}

export async function deleteHighlight(id: string): Promise<void> {
  await getStorageAdapter().deleteHighlight(id);
}

// Settings
export async function getStoredSettings(): Promise<ReaderSettings> {
  return await getStorageAdapter().getStoredSettings();
}

export async function saveStoredSettings(settings: Partial<ReaderSettings>): Promise<ReaderSettings> {
  return await getStorageAdapter().saveStoredSettings(settings);
}

// Backup & Export Helpers
export async function exportLibraryMetadata(): Promise<string> {
  return await getStorageAdapter().exportLibraryMetadata();
}
