import { indexedDbStorageAdapter } from './indexedDbAdapter';
import { HaduStorageAdapter, StorageBackendKind } from './types';

declare global {
  interface Window {
    /** Optional desktop runtime bridge (Tauri/Electron) that routes storage to Windows AppData/disk. */
    __HADU_STORAGE__?: HaduStorageAdapter;
  }
}

export function getStorageAdapter(): HaduStorageAdapter {
  if (typeof window !== 'undefined' && window.__HADU_STORAGE__) {
    return window.__HADU_STORAGE__;
  }
  return indexedDbStorageAdapter;
}

export function getStorageBackendKind(): StorageBackendKind {
  return getStorageAdapter().kind;
}

export type { HaduStorageAdapter, StorageBackendKind, BookBinaryRecord } from './types';
