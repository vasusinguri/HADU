import React, { useState, useEffect } from 'react';
import { Book, BookFormat, BookShelf } from './types/book';
import { 
  getAllBooks, toggleFavorite, updateBookShelf, deleteBook 
} from './db/database';
import { Navbar } from './components/Navbar';
import { LibraryView } from './components/LibraryView';
import { LibrarySkeleton } from './components/LibrarySkeleton';
import { ReaderContainer } from './components/Reader/ReaderContainer';
import { AddBookModal } from './components/AddBookModal';
import { BookDetailsModal } from './components/BookDetailsModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { GlobalDropzone } from './components/GlobalDropzone';
import { ToastProvider, useToast } from './context/ToastContext';

function AppContent() {
  const [books, setBooks] = useState<Book[]>([]);
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [formatFilter, setFormatFilter] = useState<BookFormat | 'all'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    try {
      const saved = window.localStorage.getItem('hadu:viewMode');
      if (saved === 'grid' || saved === 'list') return saved;
    } catch {}
    return 'grid';
  });
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('hadu:darkMode');
      if (saved === 'true') return true;
      if (saved === 'false') return false;
    } catch {}
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState<boolean>(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [pendingDeleteBook, setPendingDeleteBook] = useState<Book | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { showToast } = useToast();

  // Sync & persist dark mode preference
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('hadu:darkMode', String(isDarkMode));
    } catch {}
  }, [isDarkMode]);

  // Persist library view mode
  useEffect(() => {
    try {
      window.localStorage.setItem('hadu:viewMode', viewMode);
    } catch {}
  }, [viewMode]);

  // Load books from Dexie (clean empty library on first launch)
  const refreshBooks = async () => {
    try {
      const storedBooks = await getAllBooks();
      setBooks(storedBooks);
    } catch (err) {
      console.error('Error loading library books:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshBooks();
  }, []);

  // Global keyboard shortcut for ? to show shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '?' && !activeBook) {
        e.preventDefault();
        setIsShortcutsModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeBook]);

  // Handlers
  const handleOpenBook = (book: Book) => {
    setActiveBook(book);
  };

  const handleBackToLibrary = () => {
    setActiveBook(null);
    refreshBooks();
  };

  const handleToggleFavorite = async (id: string) => {
    const isFav = await toggleFavorite(id);
    setBooks(prev => prev.map(b => b.id === id ? { ...b, isFavorite: isFav } : b));
    showToast(isFav ? 'Added to favorites ⭐' : 'Removed from favorites', 'info');
  };

  const handleUpdateShelf = async (id: string, shelf: BookShelf) => {
    await updateBookShelf(id, shelf);
    setBooks(prev => prev.map(b => b.id === id ? { ...b, shelf } : b));
    showToast(`Moved to ${shelf}`, 'info');
  };

  const handleDeleteBook = (id: string) => {
    const target = books.find((b) => b.id === id) || null;
    setPendingDeleteBook(target);
  };

  const confirmDeleteBook = async () => {
    if (!pendingDeleteBook) return;
    const id = pendingDeleteBook.id;
    setPendingDeleteBook(null);
    await deleteBook(id);
    setBooks(prev => prev.filter(b => b.id !== id));
    if (activeBook?.id === id) {
      setActiveBook(null);
    }
    showToast('Book deleted from your library', 'info');
  };

  // If a book is currently being read, render ReaderContainer
  if (activeBook) {
    return (
      <ReaderContainer
        book={activeBook}
        onBackToLibrary={handleBackToLibrary}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-vellum-100 dark:bg-espresso-950 text-vellum-900 dark:text-espresso-50 flex flex-col transition-colors overflow-x-hidden">
      {/* Subtle Warm Reading-Lamp Ambient Glow Layer (for frosted glass refraction) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[32rem] h-[32rem] rounded-full bg-ribbon-400/20 dark:bg-ribbon-400/15 blur-3xl" />
        <div className="absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full bg-amber-300/25 dark:bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-[26rem] h-[26rem] rounded-full bg-orange-200/20 dark:bg-ribbon-600/10 blur-3xl" />
      </div>

      {/* Global Drag and Drop Everywhere */}
      <GlobalDropzone onBooksImported={refreshBooks} />

      {/* Top App Bar */}
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        formatFilter={formatFilter}
        onFormatFilterChange={setFormatFilter}
        totalBooks={books.length}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onOpenAddModal={() => setIsAddModalOpen(true)}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(prev => !prev)}
      />

      {/* Main Library View */}
      <main className="relative z-10 flex-1 w-full">
        {isLoading ? (
          <LibrarySkeleton />
        ) : (
          <LibraryView
            books={books}
            viewMode={viewMode}
            searchQuery={searchQuery}
            formatFilter={formatFilter}
            onOpenBook={handleOpenBook}
            onToggleFavorite={handleToggleFavorite}
            onUpdateShelf={handleUpdateShelf}
            onDeleteBook={handleDeleteBook}
            onEditMetadata={setEditingBook}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        )}
      </main>

      {/* Footer (Full Width, Corner-to-Corner) */}
      <footer className="relative z-10 py-4 border-t border-white/50 dark:border-white/10 bg-vellum-50/55 dark:bg-espresso-900/55 backdrop-blur-2xl backdrop-saturate-150">
        <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-vellum-500 dark:text-espresso-400">
          <p className="flex items-center gap-2">
            <img
              src="./hadu-logo.png"
              alt=""
              aria-hidden="true"
              className="w-4 h-4 rounded-md object-cover border border-white/15 shrink-0"
            />
            <span>
              <span className="font-serif font-bold text-vellum-800 dark:text-espresso-100">HADU</span> — Your books, your device, your privacy. Local-first reading.
            </span>
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsShortcutsModalOpen(true)}
              className="hover:text-ribbon-600 dark:hover:text-ribbon-400 transition-colors"
            >
              Keyboard Shortcuts (?)
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AddBookModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onBooksAdded={refreshBooks}
      />

      <BookDetailsModal
        book={editingBook}
        isOpen={!!editingBook}
        onClose={() => setEditingBook(null)}
        onUpdated={refreshBooks}
        onOpenBook={handleOpenBook}
      />

      <ShortcutsModal
        isOpen={isShortcutsModalOpen}
        onClose={() => setIsShortcutsModalOpen(false)}
      />

      <ConfirmDialog
        isOpen={!!pendingDeleteBook}
        title="Delete book from library?"
        description={
          pendingDeleteBook
            ? `Remove "${pendingDeleteBook.title}" along with its saved bookmarks, highlights, and reading progress? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete Book"
        cancelLabel="Keep Book"
        isDestructive
        onConfirm={confirmDeleteBook}
        onCancel={() => setPendingDeleteBook(null)}
      />
    </div>
  );
}

export function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

export default App;
