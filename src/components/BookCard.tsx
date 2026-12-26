import React, { useState, useEffect, useRef } from 'react';
import { Book, BookShelf } from '../types/book';
import { 
  BookOpen, Star, MoreVertical, Trash2, Download, 
  Clock, CheckCircle, Edit3, Play
} from 'lucide-react';
import { formatReadingTime, formatFileSize } from '../utils/fileParser';
import { exportBookFile } from '../db/database';

interface BookCardProps {
  book: Book;
  viewMode: 'grid' | 'list';
  onOpenBook: (book: Book) => void;
  onToggleFavorite: (id: string) => void;
  onUpdateShelf: (id: string, shelf: BookShelf) => void;
  onDeleteBook: (id: string) => void;
  onEditMetadata: (book: Book) => void;
}

export const BookCard: React.FC<BookCardProps> = ({
  book,
  viewMode,
  onOpenBook,
  onToggleFavorite,
  onUpdateShelf,
  onDeleteBook,
  onEditMetadata
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [menuOpen]);

  const getFormatBadgeColor = (format: Book['format']) => {
    switch (format) {
      case 'epub': return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
      case 'pdf': return 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30';
      case 'txt': return 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30';
      case 'md': return 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30';
      case 'cbz': return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
      default: return 'bg-slate-500/15 text-slate-600 border-slate-500/30';
    }
  };

  const handleDownload = async () => {
    try {
      await exportBookFile(book);
    } catch (err) {
      console.error('Failed to export book file:', err);
    }
  };

  const renderContextMenu = (alignClass = 'right-0 bottom-full mb-1.5') => (
    <div className="relative" ref={menuRef} onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label="More book actions"
        title="More actions"
        className={`p-1.5 rounded-lg transition-colors ${
          menuOpen
            ? 'bg-vellum-200 dark:bg-espresso-700 text-vellum-900 dark:text-espresso-50'
            : 'hover:bg-vellum-200 dark:hover:bg-espresso-800 text-vellum-500 hover:text-vellum-800 dark:text-espresso-400 dark:hover:text-espresso-100'
        }`}
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {menuOpen && (
        <div
          role="menu"
          className={`absolute ${alignClass} w-44 hadu-frost rounded-xl py-1.5 z-50 text-xs animate-fade-in text-vellum-900 dark:text-espresso-50`}
        >
          <button
            role="menuitem"
            onClick={() => { setMenuOpen(false); onOpenBook(book); }}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-vellum-900/10 dark:hover:bg-white/10 font-medium"
          >
            <BookOpen className="w-3.5 h-3.5 text-ribbon-600 dark:text-ribbon-400" />
            Read Book
          </button>
          <button
            role="menuitem"
            onClick={() => { setMenuOpen(false); onEditMetadata(book); }}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-vellum-900/10 dark:hover:bg-white/10 font-medium"
          >
            <Edit3 className="w-3.5 h-3.5 text-vellum-600 dark:text-espresso-300" />
            Edit Details
          </button>
          <button
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              onUpdateShelf(book.id, book.shelf === 'completed' ? 'reading' : 'completed');
            }}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-vellum-900/10 dark:hover:bg-white/10 font-medium"
          >
            <CheckCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            {book.shelf === 'completed' ? 'Mark as Reading' : 'Mark as Finished'}
          </button>
          <button
            role="menuitem"
            onClick={() => { setMenuOpen(false); handleDownload(); }}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-vellum-900/10 dark:hover:bg-white/10 font-medium"
          >
            <Download className="w-3.5 h-3.5 text-vellum-600 dark:text-espresso-300" />
            Export File
          </button>
          <div className="my-1 border-t border-vellum-300/60 dark:border-white/10" />
          <button
            role="menuitem"
            onClick={() => { setMenuOpen(false); onDeleteBook(book.id); }}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2 text-rose-700 dark:text-rose-400 hover:bg-rose-500/15 font-medium"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Book
          </button>
        </div>
      )}
    </div>
  );

  // GRID VIEW (Physical Book Aesthetic)
  if (viewMode === 'grid') {
    return (
      <div 
        className={`group relative flex flex-col hadu-glass rounded-2xl shadow-sm hover:shadow-[0_14px_34px_-10px_rgba(180,83,9,0.28)] dark:hover:shadow-[0_14px_34px_-10px_rgba(245,158,11,0.22)] hover:border-ribbon-500 dark:hover:border-ribbon-400 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer ${
          menuOpen ? 'z-40' : 'z-0'
        }`}
        onClick={() => onOpenBook(book)}
      >
        {/* Cover Container with 3D Book Spine Shadow */}
        <div className="relative aspect-[2/3] w-full rounded-t-2xl overflow-hidden bg-vellum-200 dark:bg-espresso-800 flex items-center justify-center select-none before:absolute before:inset-y-0 before:left-0 before:w-3.5 before:bg-gradient-to-r before:from-black/40 before:to-transparent before:z-10 after:absolute after:inset-y-0 after:right-0 after:w-1 after:bg-gradient-to-l after:from-white/30 after:to-transparent after:z-10">
          {book.coverUrl ? (
            <img
              src={book.coverUrl}
              alt={book.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              loading="lazy"
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-4 text-center">
              <BookOpen className="w-10 h-10 text-vellum-400 dark:text-espresso-400 mb-2" />
              <p className="text-xs font-semibold text-vellum-700 dark:text-espresso-200 line-clamp-2">
                {book.title}
              </p>
            </div>
          )}

          {/* Frosted Bottom Action Pill on Hover (keeps cover artwork visible) */}
          <div className="absolute inset-x-2.5 bottom-3 z-20 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 pointer-events-none flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-espresso-950/50 backdrop-blur-xl backdrop-saturate-150 border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_10px_24px_rgba(0,0,0,0.4)]">
            <span className="text-[11px] font-semibold text-white flex items-center gap-1.5">
              <Play className="w-3 h-3 fill-ribbon-400 text-ribbon-400" />
              {book.progress > 0 ? 'Continue' : 'Read'}
            </span>
            {book.progress > 0 && (
              <span className="text-[10px] font-mono text-ribbon-300 font-semibold">
                {book.progress}%
              </span>
            )}
          </div>

          {/* Format Badge (z-30: always crisp & above hover overlay) */}
          <span className={`absolute top-2.5 left-3 z-30 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider backdrop-blur-md border shadow-sm ${getFormatBadgeColor(book.format)}`}>
            {book.format}
          </span>

          {/* Favorite Star Button (z-30: always crisp, never blurred, 100% clickable) */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(book.id);
            }}
            className={`absolute top-2.5 right-2.5 z-30 p-1.5 rounded-full backdrop-blur-md shadow-md transition-all active:scale-90 hover:scale-110 pointer-events-auto ${
              book.isFavorite
                ? 'bg-amber-400 text-white shadow-amber-400/50'
                : 'bg-black/50 text-white hover:bg-black/70 hover:text-amber-300'
            }`}
            title={book.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star className={`w-3.5 h-3.5 ${book.isFavorite ? 'fill-white' : ''}`} />
          </button>

          {/* Glowing Progress Ribbon along cover bottom */}
          {book.progress > 0 && (
            <div className="absolute bottom-0 inset-x-0 h-1 bg-black/40 backdrop-blur-sm z-30">
              <div 
                className="h-full bg-gradient-to-r from-ribbon-600 to-ribbon-400 shadow-[0_0_8px_rgba(245,158,11,0.55)] rounded-r-full transition-all duration-300"
                style={{ width: `${book.progress}%` }}
              />
            </div>
          )}
        </div>

        {/* Book Info */}
        <div className="p-3.5 flex flex-col flex-1 justify-between">
          <div>
            <h4 className="font-semibold text-xs sm:text-sm text-vellum-900 dark:text-espresso-50 line-clamp-1 group-hover:text-ribbon-600 dark:group-hover:text-ribbon-400 transition-colors">
              {book.title}
            </h4>
            <p className="text-[11px] text-vellum-600 dark:text-espresso-300 line-clamp-1 mt-0.5 font-medium">
              {book.author}
            </p>
          </div>

          <div className="mt-3 pt-2.5 border-t border-vellum-300/50 dark:border-white/10 flex items-center justify-between text-[11px] text-vellum-500 dark:text-espresso-400">
            <div className="flex items-center gap-1 font-medium">
              <Clock className="w-3 h-3 text-vellum-500 dark:text-espresso-400" />
              <span>{formatReadingTime(book.readingTimeMinutes || 0)}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-mono font-semibold text-vellum-700 dark:text-espresso-200">
                {book.progress}%
              </span>

              {/* Context Menu Button */}
              {renderContextMenu('right-0 bottom-full mb-1.5')}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LIST VIEW
  return (
    <div
      onClick={() => onOpenBook(book)}
      className={`group relative flex items-center justify-between p-3.5 hadu-glass rounded-2xl shadow-sm hover:shadow-[0_10px_28px_-8px_rgba(180,83,9,0.22)] dark:hover:shadow-[0_10px_28px_-8px_rgba(245,158,11,0.18)] hover:border-ribbon-500 dark:hover:border-ribbon-400 transition-all cursor-pointer ${
        menuOpen ? 'z-40' : 'z-0'
      }`}
    >
      <div className="flex items-center gap-3.5 overflow-hidden">
        {/* Thumbnail with mini spine shadow */}
        <div className="w-12 h-16 rounded-lg bg-vellum-200 dark:bg-espresso-800 overflow-hidden shrink-0 shadow-sm relative before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-black/30 before:z-10">
          {book.coverUrl ? (
            <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-vellum-500 dark:text-espresso-400" />
            </div>
          )}
        </div>

        {/* Title, Author & Badges */}
        <div className="truncate">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-xs sm:text-sm text-vellum-900 dark:text-espresso-50 truncate group-hover:text-ribbon-600 dark:group-hover:text-ribbon-400">
              {book.title}
            </h4>
            <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold uppercase tracking-wider border ${getFormatBadgeColor(book.format)}`}>
              {book.format}
            </span>
          </div>
          <p className="text-[11px] text-vellum-600 dark:text-espresso-300 truncate mt-0.5">
            {book.author} · {formatFileSize(book.fileSize)}
          </p>
        </div>
      </div>

      {/* Stats & Actions */}
      <div className="flex items-center gap-4 shrink-0" onClick={(e) => e.stopPropagation()}>
        <div className="hidden sm:flex flex-col items-end">
          <span className="text-xs font-mono font-semibold text-vellum-800 dark:text-espresso-100">
            {book.progress}%
          </span>
          <span className="text-[10px] text-vellum-500 dark:text-espresso-400">
            {formatReadingTime(book.readingTimeMinutes || 0)} read
          </span>
        </div>

        <button
          onClick={() => onToggleFavorite(book.id)}
          className={`p-1.5 rounded-lg transition-transform active:scale-90 ${
            book.isFavorite ? 'text-amber-500 hover:text-amber-600' : 'text-vellum-400 dark:text-espresso-400 hover:text-vellum-600'
          }`}
          title={book.isFavorite ? 'Favorited' : 'Add to favorites'}
        >
          <Star className={`w-4 h-4 ${book.isFavorite ? 'fill-amber-400' : ''}`} />
        </button>

        <button
          onClick={() => onOpenBook(book)}
          className="px-3.5 py-1.5 bg-ribbon-100 hover:bg-ribbon-200 dark:bg-ribbon-400/20 dark:hover:bg-ribbon-400/30 text-ribbon-800 dark:text-ribbon-300 border border-ribbon-300/70 dark:border-ribbon-400/40 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>Read</span>
        </button>

        {renderContextMenu('right-0 top-full mt-1.5')}
      </div>
    </div>
  );
};
