import React, { useState, useMemo, useEffect } from 'react';
import { Book, BookFormat, BookShelf } from '../types/book';
import { BookCard } from './BookCard';
import { 
  BookOpen, Plus, ArrowUpDown
} from 'lucide-react';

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
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'progress' | 'added'>(() => {
    try {
      const saved = window.localStorage.getItem('hadu:sortBy');
      if (saved === 'recent' || saved === 'title' || saved === 'progress' || saved === 'added') {
        return saved;
      }
    } catch {}
    return 'recent';
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('hadu:sortBy', sortBy);
    } catch {}
  }, [sortBy]);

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

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-8 sm:pt-7 space-y-6 animate-fade-in">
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
