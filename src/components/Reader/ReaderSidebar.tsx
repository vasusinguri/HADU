import React, { useState, useEffect, useRef } from 'react';
import { Bookmark, Highlight, Book } from '../../types/book';
import { 
  X, ListTree, Bookmark as BookmarkIcon, Highlighter, 
  BarChart3, Plus, Trash2, ExternalLink, Clock, BookOpen, Quote
} from 'lucide-react';
import { formatReadingTime } from '../../utils/fileParser';
import {
  formatTocPageRange,
  isTocItemDirectMatch,
  hasMatchingTocDescendant,
  TocMatchContext
} from '../../utils/tocRanges';

interface ReaderSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  book: Book;
  toc: any[];
  bookmarks: Bookmark[];
  highlights: Highlight[];
  onSelectChapter: (hrefOrCfiOrPage: string | number) => void;
  onSelectBookmark: (loc: string) => void;
  onAddBookmark: () => void;
  onDeleteBookmark: (id: string) => void;
  onDeleteHighlight: (id: string) => void;
  currentPage?: number;
  totalPages?: number;
  currentPercentage: number;
  activeSectionId?: string;
  activeEpubHref?: string;
  activeEpubLocation?: number;
}

export const ReaderSidebar: React.FC<ReaderSidebarProps> = ({
  isOpen,
  onClose,
  book,
  toc,
  bookmarks,
  highlights,
  onSelectChapter,
  onSelectBookmark,
  onAddBookmark,
  onDeleteBookmark,
  onDeleteHighlight,
  currentPage,
  totalPages,
  currentPercentage,
  activeSectionId,
  activeEpubHref,
  activeEpubLocation
}) => {
  const [activeTab, setActiveTab] = useState<'toc' | 'bookmarks' | 'highlights' | 'stats'>('toc');
  const [tocFilter, setTocFilter] = useState('');
  const activeItemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && activeTab === 'toc' && activeItemRef.current) {
      const timer = setTimeout(() => {
        activeItemRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const tocContext: TocMatchContext = {
    format: book.format,
    currentPage,
    activeEpubLocation,
    activeEpubHref,
    activeSectionId,
  };

  // Filter TOC items
  const filterTocItems = (items: any[]): any[] => {
    if (!tocFilter.trim()) return items;
    return items.reduce((acc: any[], item: any) => {
      const label = item.label || item.title || '';
      const match = label.toLowerCase().includes(tocFilter.toLowerCase());
      const filteredSub = item.subitems ? filterTocItems(item.subitems) : [];
      if (match || filteredSub.length > 0) {
        acc.push({ ...item, subitems: filteredSub });
      }
      return acc;
    }, []);
  };

  const renderTocItem = (item: any, depth = 0, index = 0) => {
    const label = item.label || item.title || 'Untitled Section';
    const target = item.href || item.cfi || item.pageNumber || item.dest || item.id;
    const pageRange = formatTocPageRange(item.startPage, item.endPage);
    const childMatches = hasMatchingTocDescendant(item.subitems, tocContext);
    const isExactActive = isTocItemDirectMatch(item, tocContext) && !childMatches;
    const isBranchActive = !isExactActive && childMatches;

    return (
      <div key={item.id || item.href || `${label}-${depth}-${index}`} className="flex flex-col">
        <button
          ref={isExactActive ? activeItemRef : undefined}
          onClick={() => {
            if (target !== undefined && target !== null && target !== '') {
              onSelectChapter(target);
            }
          }}
          style={{ paddingLeft: `${12 + depth * 14}px` }}
          className={`w-full text-left py-2.5 pr-3 text-xs sm:text-sm rounded-xl transition-all active:scale-[0.99] flex items-center justify-between gap-2.5 group ${
            isExactActive
              ? 'bg-ribbon-100/90 dark:bg-ribbon-400/20 backdrop-blur-sm border-l-4 border-ribbon-600 dark:border-ribbon-400 text-vellum-900 dark:text-white font-semibold shadow-[inset_4px_0_12px_-4px_rgba(245,158,11,0.5)]'
              : isBranchActive
              ? 'text-ribbon-700 dark:text-ribbon-300 font-semibold hover:bg-vellum-900/5 dark:hover:bg-white/10'
              : 'text-vellum-900 dark:text-espresso-50 font-medium hover:bg-vellum-900/5 dark:hover:bg-white/10'
          }`}
        >
          <span className="min-w-0 flex items-center gap-2">
            {isExactActive && (
              <span className="w-1.5 h-1.5 rounded-full bg-ribbon-600 dark:bg-ribbon-400 shadow-[0_0_8px_rgba(245,158,11,0.8)] shrink-0" />
            )}
            <span className="line-clamp-2 leading-snug">{label}</span>
          </span>
          <span className="flex items-center gap-1.5 shrink-0">
            {pageRange && (
              <span
                className={`text-[11px] font-mono tabular-nums transition-all ${
                  isExactActive
                    ? 'px-1.5 py-0.5 rounded-md hadu-pill-active'
                    : 'text-vellum-600 dark:text-espresso-300 group-hover:text-ribbon-700 dark:group-hover:text-ribbon-300'
                }`}
              >
                {pageRange}
              </span>
            )}
            <ExternalLink
              className={`w-3 h-3 transition-opacity shrink-0 ${
                isExactActive ? 'opacity-80 text-ribbon-700 dark:text-ribbon-300' : 'opacity-0 group-hover:opacity-60'
              }`}
            />
          </span>
        </button>
        {item.subitems && item.subitems.length > 0 && (
          <div className="flex flex-col border-l border-vellum-300/80 dark:border-white/10 ml-3.5 pl-1 my-0.5">
            {item.subitems.map((sub: any, subIdx: number) => renderTocItem(sub, depth + 1, subIdx))}
          </div>
        )}
      </div>
    );
  };

  const filteredToc = filterTocItems(toc);

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Reader Contents Sidebar"
    >
      {/* Soft Dimmed Backdrop so underlying book blurs smoothly right through drawer */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-vellum-900/20 dark:bg-black/35 backdrop-blur-[2px] transition-opacity"
      />

      <aside className="relative z-10 w-full max-w-xs sm:max-w-sm h-full sm:h-[calc(100vh-1.5rem)] sm:my-3 sm:ml-3 sm:rounded-3xl hadu-frost flex flex-col overflow-hidden animate-slide-right">
      {/* Sticky Frosted Sidebar Header */}
      <div className="p-4 border-b border-vellum-300/60 dark:border-white/10 bg-white/20 dark:bg-white/[0.04] backdrop-blur-xl flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2 overflow-hidden">
          <BookOpen className="w-5 h-5 text-ribbon-600 dark:text-ribbon-400 shrink-0" />
          <h2 className="font-bold text-sm truncate text-vellum-900 dark:text-espresso-50">
            {book.title}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-full text-vellum-600 hover:text-vellum-900 dark:text-espresso-300 dark:hover:text-white hover:bg-vellum-900/5 dark:hover:bg-white/10 active:scale-95 transition-all"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Segmented Frosted Tabs */}
      <div className="flex border-b border-vellum-300/60 dark:border-white/10 bg-vellum-900/5 dark:bg-white/[0.05] backdrop-blur-md p-1.5 gap-1 text-[11px] overflow-x-auto shrink-0">
        {[
          { id: 'toc' as const, label: 'Contents', icon: <ListTree className="w-3.5 h-3.5" /> },
          { id: 'bookmarks' as const, label: `Marks (${bookmarks.length})`, icon: <BookmarkIcon className="w-3.5 h-3.5" /> },
          { id: 'highlights' as const, label: `Notes (${highlights.length})`, icon: <Highlighter className="w-3.5 h-3.5" /> },
          { id: 'stats' as const, label: 'Stats', icon: <BarChart3 className="w-3.5 h-3.5" /> },
        ].map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={isSelected}
              className={`flex-1 flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg transition-all active:scale-95 shrink-0 ${
                isSelected
                  ? 'hadu-pill-active'
                  : 'text-vellum-700 dark:text-espresso-200 font-medium hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-800 dark:hover:text-ribbon-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Table of Contents Tab */}
        {activeTab === 'toc' && (
          <div className="space-y-3">
            {/* Current Reading Position Strip */}
            <div className="px-3 py-2.5 rounded-xl bg-white/35 dark:bg-white/[0.06] border border-vellum-300/60 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-vellum-700 dark:text-espresso-200">
                  {currentPage ? `Reading: Page ${currentPage}${totalPages ? ` of ${totalPages}` : ''}` : 'Reading Progress'}
                </span>
                <span className="font-mono font-semibold text-ribbon-700 dark:text-ribbon-300">
                  {currentPercentage}%
                </span>
              </div>
              <div className="w-full h-1 rounded-full bg-vellum-300/80 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-ribbon-600 to-ribbon-400 shadow-[0_0_8px_rgba(245,158,11,0.5)] transition-all duration-300"
                  style={{ width: `${currentPercentage}%` }}
                />
              </div>
            </div>
            {toc.length > 5 && (
              <input
                type="text"
                placeholder="Search chapters..."
                value={tocFilter}
                onChange={(e) => setTocFilter(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white/40 dark:bg-white/[0.06] text-vellum-900 dark:text-espresso-50 rounded-lg border border-vellum-300/70 dark:border-white/10 outline-none focus:ring-1 focus:ring-ribbon-500 placeholder:text-vellum-500 dark:placeholder:text-espresso-400"
              />
            )}

            {filteredToc.length > 0 ? (
              <div className="space-y-0.5">
                {filteredToc.map((item, idx) => renderTocItem(item, 0, idx))}
              </div>
            ) : (
              <div className="text-center py-12 text-vellum-500 dark:text-espresso-400 text-xs">
                {toc.length === 0 ? 'No chapters found in this document.' : 'No matching chapters.'}
              </div>
            )}
          </div>
        )}

        {/* Bookmarks Tab */}
        {activeTab === 'bookmarks' && (
          <div className="space-y-3">
            <button
              onClick={onAddBookmark}
              className="w-full py-2.5 px-3 hadu-pill-active rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              Bookmark Current Position
            </button>

            {bookmarks.length > 0 ? (
              <div className="space-y-2 pt-2">
                {bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="p-3 bg-white/35 dark:bg-white/[0.06] border border-vellum-300/60 dark:border-white/10 rounded-xl flex items-start justify-between group hover:border-ribbon-400 dark:hover:border-ribbon-600 transition-colors"
                  >
                    <button
                      onClick={() => onSelectBookmark(bm.location)}
                      className="text-left flex-1 mr-2"
                    >
                      <p className="text-xs font-semibold text-vellum-900 dark:text-espresso-50">
                        {bm.title}
                      </p>
                      {bm.snippet && (
                        <p className="text-[11px] text-vellum-600 dark:text-espresso-300 line-clamp-2 mt-1 italic">
                          "{bm.snippet}"
                        </p>
                      )}
                      <p className="text-[10px] text-vellum-500 dark:text-espresso-400 mt-1.5">
                        {new Date(bm.createdAt).toLocaleDateString()} · {new Date(bm.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </button>
                    <button
                      onClick={() => onDeleteBookmark(bm.id)}
                      className="p-1 text-vellum-500 dark:text-espresso-400 hover:text-rose-600 rounded opacity-60 hover:opacity-100 transition-opacity"
                      title="Delete bookmark"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-vellum-500 dark:text-espresso-400 text-xs">
                No bookmarks yet. Click above to save your favorite passages or page numbers!
              </div>
            )}
          </div>
        )}

        {/* Highlights & Notes Tab */}
        {activeTab === 'highlights' && (
          <div className="space-y-3">
            <p className="text-[11px] text-vellum-600 dark:text-espresso-300">
              Select any text in the book to highlight or attach personal notes.
            </p>

            {highlights.length > 0 ? (
              <div className="space-y-2.5 pt-1">
                {highlights.map((hl) => (
                  <div
                    key={hl.id}
                    className="p-3 bg-white/35 dark:bg-white/[0.06] border border-vellum-300/60 dark:border-white/10 rounded-xl flex flex-col gap-2 group hover:border-ribbon-400 dark:hover:border-ribbon-600 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span 
                          className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm"
                          style={{ backgroundColor: hl.color || '#fef08a' }}
                        />
                        <span className="text-[10px] text-vellum-500 dark:text-espresso-400 font-mono">
                          {new Date(hl.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <button
                        onClick={() => onDeleteHighlight(hl.id)}
                        className="p-1 text-vellum-500 dark:text-espresso-400 hover:text-rose-600 rounded opacity-60 group-hover:opacity-100 transition-opacity"
                        title="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <blockquote className="text-xs italic text-vellum-800 dark:text-espresso-100 border-l-2 pl-2 border-ribbon-500 leading-relaxed">
                      "{hl.text}"
                    </blockquote>

                    {hl.note && (
                      <div className="mt-1 p-2 rounded-lg bg-ribbon-100/80 dark:bg-ribbon-400/15 border border-ribbon-300 dark:border-ribbon-400/30 text-[11px] text-ribbon-900 dark:text-ribbon-200 font-medium">
                        💭 {hl.note}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-vellum-500 dark:text-espresso-400 text-xs">
                No highlights yet. Select text while reading to save quotes and notes!
              </div>
            )}
          </div>
        )}

        {/* Stats Tab */}
        {activeTab === 'stats' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-ribbon-600 to-ribbon-800 text-vellum-50 shadow-md">
              <span className="text-xs text-ribbon-100 uppercase tracking-wider font-medium">
                Overall Progress
              </span>
              <div className="text-3xl font-bold mt-1">
                {currentPercentage}%
              </div>
              <div className="w-full bg-ribbon-300/30 rounded-full h-2 mt-3 overflow-hidden">
                <div
                  className="bg-vellum-50 h-full rounded-full transition-all duration-300"
                  style={{ width: `${currentPercentage}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white/35 dark:bg-white/[0.06] rounded-xl border border-vellum-300/60 dark:border-white/10">
                <div className="flex items-center gap-1.5 text-vellum-600 dark:text-espresso-300 mb-1">
                  <Clock className="w-3.5 h-3.5 text-ribbon-600 dark:text-ribbon-400" />
                  <span>Time Read</span>
                </div>
                <div className="text-base font-semibold text-vellum-900 dark:text-espresso-50">
                  {formatReadingTime(book.readingTimeMinutes || 0)}
                </div>
              </div>

              <div className="p-3 bg-white/35 dark:bg-white/[0.06] rounded-xl border border-vellum-300/60 dark:border-white/10">
                <div className="flex items-center gap-1.5 text-vellum-600 dark:text-espresso-300 mb-1">
                  <BookOpen className="w-3.5 h-3.5 text-ribbon-600 dark:text-ribbon-400" />
                  <span>Page / Loc</span>
                </div>
                <div className="text-base font-semibold text-vellum-900 dark:text-espresso-50">
                  {currentPage ? `${currentPage} / ${totalPages || '?'}` : `${currentPercentage}%`}
                </div>
              </div>
            </div>

            <div className="p-3.5 bg-white/35 dark:bg-white/[0.06] rounded-xl border border-vellum-300/60 dark:border-white/10 text-xs space-y-2">
              <div className="flex justify-between text-vellum-600 dark:text-espresso-300">
                <span>Format:</span>
                <span className="font-mono font-semibold uppercase text-ribbon-600 dark:text-ribbon-400">
                  {book.format}
                </span>
              </div>
              <div className="flex justify-between text-vellum-600 dark:text-espresso-300">
                <span>File Size:</span>
                <span className="font-mono">
                  {(book.fileSize / 1024).toFixed(1)} KB
                </span>
              </div>
              <div className="flex justify-between text-vellum-600 dark:text-espresso-300">
                <span>Shelf:</span>
                <span className="capitalize font-medium text-vellum-900 dark:text-espresso-100">
                  {book.shelf}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
      </aside>
    </div>
  );
};
