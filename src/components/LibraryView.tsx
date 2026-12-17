import React, { useState, useMemo } from 'react';
import { Book, BookFormat, BookShelf } from '../types/book';
import { BookCard } from './BookCard';
import { 
  BookOpen, Plus, ArrowUpDown, Play, Clock
} from 'lucide-react';
import { formatReadingTime } from '../utils/fileParser';

interface LibraryViewProps {
  books: Book[];
  viewMode: 'grid' | 'list';
  searchQuery: string;
  formatFilter: BookFormat | 'all';
  onOpenBook: (book: Book) => void;
  onToggleFavorite: (id: string) => void;
  onUpdateShelf: (id: string, shelf: BookShelf) => void;
  onDeleteBook: (id: string) => void;
  onEditMetadata: (book: Book) => void;
  onOpenAddModal: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  books,
  viewMode,
  searchQuery,
  formatFilter,
  onOpenBook,
  onToggleFavorite,
  onUpdateShelf,
  onDeleteBook,
  onEditMetadata,
  onOpenAddModal
}) => {
  const [activeShelf, setActiveShelf] = useState<BookShelf | 'all'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'progress' | 'added'>('recent');

  // Filter & Sort books
  const filteredBooks = useMemo(() => {
    return books
      .filter((book) => {
        // Shelf filter
        if (activeShelf === 'favorites' && !book.isFavorite) return false;
        if (activeShelf !== 'all' && activeShelf !== 'favorites' && book.shelf !== activeShelf) {
          return false;
        }

        // Format filter
        if (formatFilter !== 'all' && book.format !== formatFilter) {
          return false;
        }

        // Search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = book.title.toLowerCase().includes(q);
          const matchAuthor = book.author.toLowerCase().includes(q);
          const matchTag = book.tags?.some(t => t.toLowerCase().includes(q));
          if (!matchTitle && !matchAuthor && !matchTag) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'recent') return (b.lastReadAt || 0) - (a.lastReadAt || 0);
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'progress') return (b.progress || 0) - (a.progress || 0);
        if (sortBy === 'added') return (b.addedAt || 0) - (a.addedAt || 0);
        return 0;
      });
  }, [books, activeShelf, formatFilter, searchQuery, sortBy]);

  const readingCount = useMemo(() => {
    return books.filter(b => b.shelf === 'reading' && b.progress < 100).length;
  }, [books]);

  const completedCount = useMemo(() => {
    return books.filter(b => b.shelf === 'completed' || b.progress >= 100).length;
  }, [books]);

  const favoritesCount = useMemo(() => {
    return books.filter(b => b.isFavorite).length;
  }, [books]);

  const continueBook = useMemo(() => {
    if (books.length === 0) return null;
    const inProgress = books
      .filter((b) => b.progress > 0 && b.progress < 100)
      .sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0));
    if (inProgress.length > 0) return inProgress[0];
    return [...books].sort((a, b) => (b.lastReadAt || 0) - (a.lastReadAt || 0))[0];
  }, [books]);

  const showSpotlight =
    Boolean(continueBook) &&
    activeShelf === 'all' &&
    formatFilter === 'all' &&
    !searchQuery.trim();

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-8 sm:pt-7 space-y-6 animate-fade-in">
      {/* Continue Reading Spotlight Banner */}
      {showSpotlight && continueBook && (
        <div
          onClick={() => onOpenBook(continueBook)}
          className="group relative overflow-hidden rounded-3xl hadu-frost p-4 sm:p-5 hover:shadow-[0_14px_34px_-10px_rgba(180,83,9,0.22)] dark:hover:shadow-[0_14px_34px_-10px_rgba(245,158,11,0.18)] hover:border-ribbon-500/70 dark:hover:border-ribbon-400/60 transition-all cursor-pointer"
        >
          {/* Blurred Cover Color Aura */}
          {continueBook.coverUrl && (
            <>
              <img
                src={continueBook.coverUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -left-8 -bottom-10 w-56 h-56 object-cover blur-3xl opacity-25 dark:opacity-35 scale-125 transition-transform duration-700"
              />
              <img
                src={continueBook.coverUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 w-64 h-64 object-cover blur-3xl opacity-35 dark:opacity-45 scale-125 group-hover:scale-150 transition-transform duration-700"
              />
            </>
          )}

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              {/* Miniature Cover */}
              <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-xl bg-vellum-200 dark:bg-espresso-800 overflow-hidden shrink-0 shadow-md relative before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-black/35 before:z-10 border border-vellum-300/80 dark:border-white/10">
                {continueBook.coverUrl ? (
                  <img
                    src={continueBook.coverUrl}
                    alt={continueBook.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <BookOpen className="w-6 h-6 text-vellum-500 dark:text-espresso-400" />
                  </div>
                )}
              </div>

              {/* Meta & Glowing Progress */}
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-ribbon-100 dark:bg-ribbon-400/20 text-ribbon-800 dark:text-ribbon-300 border border-ribbon-300/70 dark:border-ribbon-400/30">
                    Continue Reading
                  </span>
                  <span className="text-[10px] font-mono uppercase text-vellum-500 dark:text-espresso-300">
                    {continueBook.format}
                  </span>
                </div>

                <h2 className="text-sm sm:text-base font-bold text-vellum-900 dark:text-espresso-50 truncate group-hover:text-ribbon-700 dark:group-hover:text-ribbon-300 transition-colors">
                  {continueBook.title}
                </h2>
                <p className="text-xs text-vellum-600 dark:text-espresso-300 truncate">
                  {continueBook.author}
                  {continueBook.currentPage ? ` · Page ${continueBook.currentPage}${continueBook.totalPages ? ` of ${continueBook.totalPages}` : ''}` : ''}
                </p>

                <div className="flex items-center gap-3 pt-1 max-w-sm">
                  <div className="flex-1 h-1.5 rounded-full bg-vellum-200 dark:bg-espresso-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-ribbon-600 to-ribbon-400 shadow-[0_0_8px_rgba(245,158,11,0.55)] transition-all duration-300"
                      style={{ width: `${continueBook.progress}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-vellum-700 dark:text-espresso-200 shrink-0">
                    {continueBook.progress}%
                  </span>
                  <span className="hidden md:flex items-center gap-1 text-[11px] text-vellum-500 dark:text-espresso-400 shrink-0">
                    <Clock className="w-3 h-3" />
                    {formatReadingTime(continueBook.readingTimeMinutes || 0)}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenBook(continueBook);
              }}
              className="self-start sm:self-center px-4 py-2 rounded-xl text-xs hadu-pill-active flex items-center gap-1.5 active:scale-95 transition-all shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{continueBook.progress > 0 ? 'Resume' : 'Start Reading'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Shelves & Sorting Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-vellum-300/70 dark:border-white/10 pb-4">
        {/* Segmented Frosted Shelf Track (Left Edge) */}
        <div className="inline-flex items-center gap-1 hadu-frost p-1 rounded-2xl overflow-x-auto max-w-full">
          {[
            { id: 'all' as const, label: 'All', count: books.length },
            { id: 'reading' as const, label: 'Reading', count: readingCount },
            { id: 'favorites' as const, label: 'Favorites', count: favoritesCount },
            { id: 'completed' as const, label: 'Finished', count: completedCount },
          ].map((tab) => {
            const isSelected = activeShelf === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveShelf(tab.id)}
                aria-pressed={isSelected}
                className={`px-3.5 py-1.5 rounded-xl text-xs transition-all active:scale-95 shrink-0 ${
                  isSelected
                    ? 'hadu-pill-active'
                    : 'text-vellum-700 dark:text-espresso-200 font-medium hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-vellum-900 dark:hover:text-white'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        {/* Sort Dropdown (Right Edge) */}
        <div className="flex items-center gap-2 shrink-0">
          <ArrowUpDown className="w-3.5 h-3.5 text-vellum-500 dark:text-espresso-400" />
          <span className="text-xs text-vellum-600 dark:text-espresso-300">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="text-xs hadu-frost text-vellum-900 dark:text-espresso-50 rounded-xl px-2.5 py-1.5 outline-none cursor-pointer hover:border-ribbon-500 focus:border-ribbon-600 focus:ring-2 focus:ring-ribbon-500/25 transition-all"
          >
            <option value="recent" className="bg-vellum-50 dark:bg-espresso-900">Recently Read</option>
            <option value="title" className="bg-vellum-50 dark:bg-espresso-900">Title (A-Z)</option>
            <option value="progress" className="bg-vellum-50 dark:bg-espresso-900">Reading Progress</option>
            <option value="added" className="bg-vellum-50 dark:bg-espresso-900">Recently Added</option>
          </select>
        </div>
      </div>

      {/* Books Content */}
      {filteredBooks.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4 sm:gap-6">
            {filteredBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                viewMode="grid"
                onOpenBook={onOpenBook}
                onToggleFavorite={onToggleFavorite}
                onUpdateShelf={onUpdateShelf}
                onDeleteBook={onDeleteBook}
                onEditMetadata={onEditMetadata}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                viewMode="list"
                onOpenBook={onOpenBook}
                onToggleFavorite={onToggleFavorite}
                onUpdateShelf={onUpdateShelf}
                onDeleteBook={onDeleteBook}
                onEditMetadata={onEditMetadata}
              />
            ))}
          </div>
        )
      ) : (
        /* Empty State */
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          {books.length === 0 ? (
            <img
              src="./hadu-logo.png"
              alt="HADU logo"
              className="w-20 h-20 rounded-3xl object-cover mb-5 shadow-[0_14px_34px_-8px_rgba(180,83,9,0.45)] border border-white/15"
            />
          ) : (
            <div className="w-16 h-16 rounded-3xl bg-ribbon-100 dark:bg-ribbon-400/15 text-ribbon-600 dark:text-ribbon-400 border border-ribbon-200 dark:border-ribbon-400/30 flex items-center justify-center mb-4 shadow-sm">
              <BookOpen className="w-8 h-8" />
            </div>
          )}
          <h3 className="text-lg font-bold text-vellum-900 dark:text-espresso-50 mb-1">
            {books.length === 0 ? 'Your library is empty' : 'No books found'}
          </h3>
          <p className="text-xs sm:text-sm text-vellum-600 dark:text-espresso-300 max-w-sm mb-6">
            {books.length === 0
              ? 'Drag and drop any EPUB, PDF, TXT, Markdown, or CBZ file anywhere onto this page, or add your books below to start reading.'
              : 'Try clearing your search query or switching shelves.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={onOpenAddModal}
              className="px-5 py-2.5 hadu-pill-active hover:opacity-95 rounded-xl text-xs flex items-center gap-2 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your Books</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
