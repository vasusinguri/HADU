import React, { useState, useEffect } from 'react';
import { Book, BookShelf } from '../types/book';
import { 
  X, Save, BookOpen, Play, Download, Check
} from 'lucide-react';
import { formatReadingTime, formatFileSize } from '../utils/fileParser';
import { updateBookMetadata, updateBookShelf, exportBookFile } from '../db/database';
import { useToast } from '../context/ToastContext';

interface BookDetailsModalProps {
  book: Book | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdated: () => void;
  onOpenBook?: (book: Book) => void;
}

export const BookDetailsModal: React.FC<BookDetailsModalProps> = ({
  book,
  isOpen,
  onClose,
  onUpdated,
  onOpenBook
}) => {
  const [title, setTitle] = useState(book?.title ?? '');
  const [author, setAuthor] = useState(book?.author ?? '');
  const [shelf, setShelf] = useState<BookShelf>(book?.shelf ?? 'reading');
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen && book) {
      setTitle(book.title);
      setAuthor(book.author);
      setShelf(book.shelf);
      setIsSaving(false);
    }
  }, [isOpen, book]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !book) return null;

  const handleSave = async () => {
    if (!book) return;
    setIsSaving(true);
    await updateBookMetadata(book.id, { title, author });
    if (shelf !== book.shelf) {
      await updateBookShelf(book.id, shelf);
    }
    setIsSaving(false);
    showToast('Book details updated', 'success');
    onUpdated();
    onClose();
  };

  const handleDownload = async () => {
    try {
      await exportBookFile(book);
      showToast('Book exported to your downloads', 'info');
    } catch (err) {
      console.error('Failed to export book file:', err);
      showToast('Failed to export book file', 'error');
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-vellum-900/25 dark:bg-black/45 backdrop-blur-sm animate-fade-in"
    >
      <div 
        className="w-full max-w-2xl hadu-glass rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-vellum-200/80 dark:border-white/10">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-ribbon-600 dark:text-ribbon-400" />
            <h3 className="font-bold text-base text-vellum-900 dark:text-espresso-50">
              Book Information
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-vellum-500 hover:text-vellum-800 dark:text-espresso-400 dark:hover:text-espresso-100 hover:bg-vellum-200 dark:hover:bg-espresso-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body (2 columns on desktop) */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Cover & Quick Actions Column */}
          <div className="flex flex-col items-center">
            <div className="w-36 aspect-[2/3] rounded-2xl overflow-hidden bg-vellum-200 dark:bg-espresso-800 shadow-xl relative before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-black/30 before:z-10 mb-4 border border-vellum-300 dark:border-espresso-700">
              {book.coverUrl ? (
                <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-vellum-500 dark:text-espresso-400" />
                </div>
              )}
            </div>

            {onOpenBook && (
              <button
                onClick={() => {
                  onClose();
                  onOpenBook(book);
                }}
                className="w-full py-2.5 px-4 hadu-pill-active hover:opacity-95 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 mb-2"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{book.progress > 0 ? 'Continue Reading' : 'Start Reading'}</span>
              </button>
            )}

            <button
              onClick={handleDownload}
              className="w-full py-2 px-3 bg-vellum-100 dark:bg-espresso-800 hover:bg-vellum-200 dark:hover:bg-espresso-700 text-vellum-800 dark:text-espresso-100 rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors border border-vellum-300 dark:border-espresso-700"
            >
              <Download className="w-3.5 h-3.5 text-vellum-600 dark:text-espresso-300" />
              <span>Export File</span>
            </button>
          </div>

          {/* Details & Form Column */}
          <div className="md:col-span-2 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider mb-1.5">
                Book Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-vellum-100 dark:bg-espresso-800 rounded-xl border border-vellum-300 dark:border-espresso-700 outline-none focus:ring-2 focus:ring-ribbon-500/30 focus:border-ribbon-600 text-vellum-900 dark:text-espresso-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider mb-1.5">
                Author
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-vellum-100 dark:bg-espresso-800 rounded-xl border border-vellum-300 dark:border-espresso-700 outline-none focus:ring-2 focus:ring-ribbon-500/30 focus:border-ribbon-600 text-vellum-900 dark:text-espresso-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider mb-1.5">
                Shelf Category
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'reading', label: 'Currently Reading' },
                  { id: 'favorites', label: 'Favorites' },
                  { id: 'completed', label: 'Finished' },
                  { id: 'all', label: 'Unsorted' },
                ].map(s => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setShelf(s.id as BookShelf)}
                    aria-pressed={shelf === s.id}
                    className={`px-3 py-2 text-xs rounded-xl border-2 text-left transition-all active:scale-95 flex items-center justify-between gap-2 ${
                      shelf === s.id
                        ? 'hadu-card-selected'
                        : 'border-vellum-300/80 dark:border-white/10 text-vellum-800 dark:text-espresso-100 font-medium hover:bg-vellum-900/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <span>{s.label}</span>
                    {shelf === s.id && (
                      <span className="w-4 h-4 rounded-full bg-ribbon-600 dark:bg-ribbon-400 text-white dark:text-espresso-950 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Reading Stats Grid */}
            <div className="pt-3 border-t border-vellum-200 dark:border-espresso-700 grid grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-vellum-100 dark:bg-espresso-800/70 border border-vellum-200 dark:border-espresso-700">
                <span className="text-[11px] text-vellum-500 dark:text-espresso-400 block mb-0.5">Progress</span>
                <span className="font-semibold text-vellum-900 dark:text-espresso-100 font-mono text-sm">
                  {book.progress}% complete
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-vellum-100 dark:bg-espresso-800/70 border border-vellum-200 dark:border-espresso-700">
                <span className="text-[11px] text-vellum-500 dark:text-espresso-400 block mb-0.5">Time Read</span>
                <span className="font-semibold text-vellum-900 dark:text-espresso-100 text-sm">
                  {formatReadingTime(book.readingTimeMinutes || 0)}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-vellum-100 dark:bg-espresso-800/70 border border-vellum-200 dark:border-espresso-700">
                <span className="text-[11px] text-vellum-500 dark:text-espresso-400 block mb-0.5">Format</span>
                <span className="font-mono font-bold uppercase text-ribbon-600 dark:text-ribbon-400">
                  {book.format}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-vellum-100 dark:bg-espresso-800/70 border border-vellum-200 dark:border-espresso-700">
                <span className="text-[11px] text-vellum-500 dark:text-espresso-400 block mb-0.5">File Size</span>
                <span className="font-mono font-medium text-vellum-800 dark:text-espresso-200">
                  {formatFileSize(book.fileSize)}
                </span>
              </div>
            </div>

            {book.description && (
              <div className="pt-2 text-xs">
                <span className="block text-[11px] font-semibold text-vellum-500 dark:text-espresso-400 uppercase tracking-wider mb-1">
                  Synopsis
                </span>
                <p className="text-vellum-700 dark:text-espresso-200 leading-relaxed text-justify line-clamp-4">
                  {book.description}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-vellum-100/60 dark:bg-white/5 border-t border-vellum-200/80 dark:border-white/10 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-vellum-700 dark:text-espresso-200 hover:bg-vellum-200 dark:hover:bg-espresso-800 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2 hadu-pill-active hover:opacity-95 rounded-xl text-xs flex items-center gap-1.5 transition-all active:scale-95"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};
