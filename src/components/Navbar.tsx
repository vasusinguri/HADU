import React, { useState, useEffect, useRef } from 'react';
import {
  Search, Plus, LayoutGrid, List,
  Moon, Sun, Menu, X, Keyboard, Filter, Check
} from 'lucide-react';
import { BookFormat } from '../types/book';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  formatFilter: BookFormat | 'all';
  onFormatFilterChange: (format: BookFormat | 'all') => void;
  totalBooks: number;
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  onOpenAddModal: () => void;
  onOpenShortcutsModal: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

const FORMAT_OPTIONS: { id: BookFormat | 'all'; label: string }[] = [
  { id: 'all', label: 'All Formats' },
  { id: 'pdf', label: 'PDF' },
  { id: 'epub', label: 'EPUB' },
  { id: 'md', label: 'Markdown' },
  { id: 'txt', label: 'TXT' },
  { id: 'cbz', label: 'CBZ' },
];

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  onSearchChange,
  formatFilter,
  onFormatFilterChange,
  totalBooks,
  viewMode,
  onViewModeChange,
  onOpenAddModal,
  onOpenShortcutsModal,
  isDarkMode,
  onToggleDarkMode
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  // Focus expanded search input in top bar
  useEffect(() => {
    if (isSearchExpanded) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      return () => clearTimeout(timer);
    }
  }, [isSearchExpanded]);

  // Press "/" to expand search; Escape to collapse search or close sidebar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSearchExpanded) {
          setIsSearchExpanded(false);
          return;
        }
        if (isSidebarOpen) {
          closeSidebar();
          return;
        }
      }

      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '/') {
        e.preventDefault();
        setIsSearchExpanded(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarOpen, isSearchExpanded]);

  const handleSearchButtonClick = () => {
    setIsSearchExpanded(true);
  };

  const handleSearchDismiss = () => {
    if (searchQuery) {
      onSearchChange('');
      searchInputRef.current?.focus();
    } else {
      setIsSearchExpanded(false);
    }
  };

  return (
    <>
      <div className="sticky top-2.5 z-30 w-full px-4 sm:px-6 lg:px-8 xl:px-10 pointer-events-none">
        <header className="pointer-events-auto w-full rounded-2xl hadu-frost transition-colors">
          <div className="w-full px-3 sm:px-4 h-14 flex items-center justify-between gap-4">
          {/* Top-Left Sidebar Toggle (3 horizontal lines) */}
          <div className="flex items-center shrink-0">
            <button
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open menu sidebar"
              className={`relative p-2 -ml-1 rounded-xl transition-all active:scale-95 ${
                isSidebarOpen
                  ? 'hadu-pill-active'
                  : 'text-vellum-800 dark:text-espresso-100 hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300'
              }`}
              title="Menu"
            >
              <Menu className="w-5 h-5" />
              {!isSidebarOpen && formatFilter !== 'all' && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-ribbon-600 dark:bg-ribbon-400 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
              )}
            </button>
          </div>

          {/* Top-Right: Expandable Search (left) + Grid / List View Toggle (right) */}
          <div className="flex items-center justify-end gap-2 flex-1 min-w-0">
            {isSearchExpanded ? (
              <div className="w-full max-w-xs sm:max-w-sm flex items-center relative animate-fade-in min-w-0">
                <Search className="w-4 h-4 text-vellum-500 dark:text-espresso-300 absolute left-3 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search by title, author, or tag..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full pl-9 pr-8 py-1.5 text-xs sm:text-sm bg-vellum-900/5 dark:bg-white/10 backdrop-blur-xl text-vellum-900 dark:text-espresso-50 rounded-xl border border-vellum-300/80 dark:border-white/15 outline-none focus:ring-2 focus:ring-ribbon-500/35 focus:border-ribbon-600 dark:focus:border-ribbon-400 transition-all placeholder:text-vellum-500 dark:placeholder:text-espresso-400"
                />
                <button
                  onClick={handleSearchDismiss}
                  aria-label={searchQuery ? 'Clear search' : 'Collapse search'}
                  className="absolute right-2 p-1 rounded-full text-vellum-500 hover:text-vellum-800 dark:text-espresso-400 dark:hover:text-espresso-100"
                  title={searchQuery ? 'Clear search' : 'Collapse search'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleSearchButtonClick}
                aria-label="Expand search"
                className="relative p-2 rounded-xl text-vellum-700 dark:text-espresso-100 hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 active:scale-95 transition-all shrink-0"
                title="Search library (/)"
              >
                <Search className="w-5 h-5" />
                {searchQuery.trim() && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-ribbon-600 dark:bg-ribbon-400 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
                )}
              </button>
            )}

            {/* Grid / List View Toggle */}
            <div className="flex items-center gap-1 bg-vellum-900/5 dark:bg-white/10 backdrop-blur-xl p-1 rounded-xl border border-vellum-300/70 dark:border-white/15 shrink-0">
              <button
                onClick={() => onViewModeChange('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`p-1.5 rounded-lg transition-all active:scale-95 ${
                  viewMode === 'grid'
                    ? 'hadu-pill-active'
                    : 'text-vellum-600 dark:text-espresso-300 hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-vellum-900 dark:hover:text-white'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => onViewModeChange('list')}
                aria-pressed={viewMode === 'list'}
                className={`p-1.5 rounded-lg transition-all active:scale-95 ${
                  viewMode === 'list'
                    ? 'hadu-pill-active'
                    : 'text-vellum-600 dark:text-espresso-300 hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-vellum-900 dark:hover:text-white'
                }`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
          </div>
        </header>
      </div>

      {/* Left Floating Frosted Sidebar Drawer */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="HADU Navigation Sidebar"
        >
          {/* Backdrop */}
          <div
            onClick={closeSidebar}
            className="fixed inset-0 bg-vellum-900/20 dark:bg-black/35 backdrop-blur-[2px] transition-opacity"
          />

          {/* Floating Frosted Drawer Panel */}
          <aside className="relative z-10 w-80 sm:w-96 max-w-[88vw] h-full sm:h-[calc(100vh-1.5rem)] sm:my-3 sm:ml-3 sm:rounded-3xl hadu-frost flex flex-col overflow-hidden animate-slide-right">
            {/* Sticky Frosted Sidebar Header */}
            <div className="px-4 h-16 border-b border-vellum-300/60 dark:border-white/10 bg-white/25 dark:bg-white/[0.04] backdrop-blur-xl flex items-center justify-between gap-2 shrink-0">
              {/* App Logo + Name */}
              <div className="flex items-center gap-2.5 shrink-0">
                <img
                  src="./hadu-logo.png"
                  alt="HADU logo"
                  className="w-9 h-9 rounded-xl object-cover shadow-[0_0_16px_rgba(217,119,6,0.35)] border border-white/15 shrink-0"
                />
                <div className="flex items-center gap-1.5">
                  <span className="font-serif font-bold text-base sm:text-lg tracking-tight text-vellum-900 dark:text-espresso-50">
                    HADU
                  </span>
                  <span className="px-1.5 py-0.5 text-[9px] font-semibold bg-ribbon-100/90 dark:bg-ribbon-400/20 text-ribbon-700 dark:text-ribbon-300 rounded-md">
                    v1.0
                  </span>
                </div>
              </div>

              <button
                onClick={closeSidebar}
                aria-label="Close sidebar"
                className="p-2 rounded-xl text-vellum-600 hover:text-vellum-900 dark:text-espresso-300 dark:hover:text-white hover:bg-vellum-900/5 dark:hover:bg-white/10 active:scale-95 transition-all shrink-0"
                title="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sidebar Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* Quick Summary & Add Book */}
              <div className="p-3.5 rounded-2xl bg-white/35 dark:bg-white/[0.06] backdrop-blur-md border border-vellum-300/60 dark:border-white/10 flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-vellum-500 dark:text-espresso-300">
                    Your Library
                  </p>
                  <p className="text-sm font-bold text-vellum-900 dark:text-espresso-50 mt-0.5">
                    {totalBooks} {totalBooks === 1 ? 'Book' : 'Books'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    closeSidebar();
                    onOpenAddModal();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs hadu-pill-active rounded-xl transition-all active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Book
                </button>
              </div>

              {/* Format Filter */}
              <div>
                <div className="flex items-center justify-between px-1 mb-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-vellum-500 dark:text-espresso-300">
                    <Filter className="w-3.5 h-3.5" />
                    <span>Filter by Format</span>
                  </div>
                  {(formatFilter !== 'all' || searchQuery.trim() !== '') && (
                    <button
                      onClick={() => {
                        onFormatFilterChange('all');
                        onSearchChange('');
                      }}
                      className="text-[11px] font-semibold text-ribbon-600 dark:text-ribbon-400 hover:underline"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {FORMAT_OPTIONS.map((fmt) => (
                    <button
                      key={fmt.id}
                      onClick={() => onFormatFilterChange(fmt.id)}
                      aria-pressed={formatFilter === fmt.id}
                      className={`px-3 py-2 rounded-xl text-xs text-left transition-all active:scale-95 flex items-center justify-between gap-1.5 ${
                        formatFilter === fmt.id
                          ? 'hadu-pill-active'
                          : 'bg-vellum-900/5 dark:bg-white/[0.06] text-vellum-800 dark:text-espresso-100 font-medium hover:bg-vellum-900/10 dark:hover:bg-white/10'
                      }`}
                    >
                      <span>{fmt.label}</span>
                      {formatFilter === fmt.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Appearance & Help */}
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-vellum-500 dark:text-espresso-300 px-1 mb-1.5">
                  Preferences
                </p>

                <button
                  onClick={onToggleDarkMode}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-vellum-900/5 dark:hover:bg-white/10 active:scale-[0.99] transition-all text-xs font-medium text-vellum-900 dark:text-espresso-50"
                >
                  <span>{isDarkMode ? 'Switch to Vellum Light' : 'Switch to Smoked Ink Dark'}</span>
                  {isDarkMode ? (
                    <Sun className="w-4 h-4 text-ribbon-400" />
                  ) : (
                    <Moon className="w-4 h-4 text-ribbon-600" />
                  )}
                </button>

                <button
                  onClick={() => {
                    closeSidebar();
                    onOpenShortcutsModal();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-vellum-900/5 dark:hover:bg-white/10 active:scale-[0.99] transition-all text-xs font-medium text-vellum-900 dark:text-espresso-50"
                >
                  <span>Keyboard Shortcuts</span>
                  <Keyboard className="w-4 h-4 text-ribbon-600 dark:text-ribbon-400" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
