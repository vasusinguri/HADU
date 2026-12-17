export type BookFormat = 'pdf' | 'epub' | 'txt' | 'md' | 'cbz';

export type BookShelf = 'all' | 'reading' | 'favorites' | 'completed';

export interface Book {
  id: string;
  title: string;
  author: string;
  format: BookFormat;
  fileData?: ArrayBuffer; // Present during import; persisted separately by storage adapter
  storagePath?: string; // Optional native filesystem path when running as a Windows desktop app
  fileSize: number;
  fileName: string;
  coverUrl?: string; // base64 or blob URL
  addedAt: number;
  lastReadAt: number;
  progress: number; // 0 to 100
  currentPage?: number;
  totalPages?: number;
  currentLocation?: string; // CFI string for EPUB or scroll position/page for PDF/TXT
  zoomScale?: number; // Individual saved zoom scale for this book (PDF)
  shelf: BookShelf;
  tags: string[];
  readingTimeMinutes: number; // total accumulated minutes read
  description?: string;
  isFavorite?: boolean;
}

export interface Bookmark {
  id: string;
  bookId: string;
  location: string; // page number or EPUB CFI
  title: string;
  snippet?: string;
  percentage?: number;
  createdAt: number;
}

export interface Highlight {
  id: string;
  bookId: string;
  cfiRangeOrPage: string;
  text: string;
  color: string; // 'yellow' | 'green' | 'blue' | 'pink'
  note?: string;
  createdAt: number;
}

export type ReaderTheme = 'light' | 'sepia' | 'dark' | 'amoled' | 'sage';
export type FontFamily = 'sans' | 'serif' | 'mono' | 'dyslexic';
export type ViewMode = 'paginated' | 'continuous';
export type TextAlignment = 'justify' | 'left';

export interface ReaderSettings {
  theme: ReaderTheme;
  fontFamily: FontFamily;
  fontSize: number; // in px or rem, default ~18px
  lineHeight: number; // 1.4 to 2.2, default 1.7
  letterSpacing: number; // -0.5 to 2
  marginHorizontal: number; // padding in px, default 24 to 64
  viewMode: ViewMode;
  textAlign?: TextAlignment;
  brightness: number; // 0.3 to 1.0
  autoHideControls: boolean;
  ttsRate: number; // 0.75 to 2.0
  ttsVoiceUri?: string;
}
