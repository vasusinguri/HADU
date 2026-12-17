const { contextBridge, ipcRenderer } = require('electron');

function toUint8Array(data) {
  if (!data) return undefined;
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  return new Uint8Array(data);
}

contextBridge.exposeInMainWorld('__HADU_STORAGE__', {
  kind: 'desktop-fs',

  getAllBooks: () => ipcRenderer.invoke('hadu-storage:getAllBooks'),
  getBook: (id) => ipcRenderer.invoke('hadu-storage:getBook', id),
  saveBook: (book, fileData) => {
    const cleanBook = book ? { ...book } : {};
    const binaryPayload = toUint8Array(fileData || cleanBook.fileData);
    delete cleanBook.fileData;
    return ipcRenderer.invoke('hadu-storage:saveBook', cleanBook, binaryPayload);
  },
  getBookFileData: async (bookId) => {
    const bytes = await ipcRenderer.invoke('hadu-storage:getBookFileData', bookId);
    const view = toUint8Array(bytes);
    return view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength);
  },
  deleteBook: (id) => ipcRenderer.invoke('hadu-storage:deleteBook', id),

  updateBookProgress: (id, progress, currentLocation, currentPage, totalPages) =>
    ipcRenderer.invoke('hadu-storage:updateBookProgress', id, progress, currentLocation, currentPage, totalPages),
  updateBookZoom: (id, zoomScale) => ipcRenderer.invoke('hadu-storage:updateBookZoom', id, zoomScale),
  addReadingTime: (id, additionalMinutes) => ipcRenderer.invoke('hadu-storage:addReadingTime', id, additionalMinutes),
  toggleFavorite: (id) => ipcRenderer.invoke('hadu-storage:toggleFavorite', id),
  updateBookShelf: (id, shelf) => ipcRenderer.invoke('hadu-storage:updateBookShelf', id, shelf),
  updateBookMetadata: (id, updates) => ipcRenderer.invoke('hadu-storage:updateBookMetadata', id, updates),

  getBookmarksForBook: (bookId) => ipcRenderer.invoke('hadu-storage:getBookmarksForBook', bookId),
  addBookmark: (bookmark) => ipcRenderer.invoke('hadu-storage:addBookmark', bookmark),
  deleteBookmark: (id) => ipcRenderer.invoke('hadu-storage:deleteBookmark', id),

  getHighlightsForBook: (bookId) => ipcRenderer.invoke('hadu-storage:getHighlightsForBook', bookId),
  addHighlight: (highlight) => ipcRenderer.invoke('hadu-storage:addHighlight', highlight),
  deleteHighlight: (id) => ipcRenderer.invoke('hadu-storage:deleteHighlight', id),

  getStoredSettings: () => ipcRenderer.invoke('hadu-storage:getStoredSettings'),
  saveStoredSettings: (settings) => ipcRenderer.invoke('hadu-storage:saveStoredSettings', settings),
  exportLibraryMetadata: () => ipcRenderer.invoke('hadu-storage:exportLibraryMetadata'),
});
