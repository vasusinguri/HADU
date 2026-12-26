import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { Book, ReaderSettings, Bookmark, Highlight } from '../../types/book';
import {
  getBookmarksForBook, addBookmark, deleteBookmark,
  getHighlightsForBook, addHighlight, deleteHighlight,
  updateBookProgress, updateBookZoom, addReadingTime, getStoredSettings, saveStoredSettings,
  defaultSettings
} from '../../db/database';
import { PdfReader } from './PdfReader';
import { EpubReader } from './EpubReader';
import { TextReader } from './TextReader';
import { ComicReader } from './ComicReader';
import { ReaderSettingsModal } from './ReaderSettingsModal';
import { ReaderSidebar } from './ReaderSidebar';
import { AudioPlayerBar } from './AudioPlayerBar';
import { TextSelectionPopover } from './TextSelectionPopover';
import { useToast } from '../../context/ToastContext';
import { findActiveTocSection } from '../../utils/tocRanges';
import {
  ArrowLeft, Settings, ListTree, Bookmark as BookmarkIcon,
  Maximize, Minimize, Volume2, Sun, ChevronLeft, ChevronRight, RotateCw, ZoomIn, ZoomOut
} from 'lucide-react';

interface ReaderContainerProps {
  book: Book;
  onBackToLibrary: () => void;
}

export const ReaderContainer: React.FC<ReaderContainerProps> = ({
  book,
  onBackToLibrary
}) => {
  const [settings, setSettings] = useState<ReaderSettings>(defaultSettings);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [toc, setToc] = useState<any[]>([]);
  const { showToast } = useToast();

  // Reader state
  const [currentPage, setCurrentPage] = useState<number>(book.currentPage || 1);
  const [totalPages, setTotalPages] = useState<number>(book.totalPages || 1);
  const [percentage, setPercentage] = useState<number>(book.progress || 0);
  const [currentCfiOrLoc, setCurrentCfiOrLoc] = useState<string>(book.currentLocation || '');
  const [extractedText, setExtractedText] = useState<string>('');
  const [rotation, setRotation] = useState<number>(0);
  const [activeEpubLoc, setActiveEpubLoc] = useState<{ href?: string; page?: number }>({});
  const [activeSectionId, setActiveSectionId] = useState<string | undefined>(undefined);

  // Distraction-free / Immersive tap modal state
  const [showControls, setShowControls] = useState<boolean>(true);

  // Modals / Panels
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isAudioBarOpen, setIsAudioBarOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [jumpTarget, setJumpTarget] = useState<string | number | null>(null);
  const [epubJumpPct, setEpubJumpPct] = useState<{ pct: number; id: number } | null>(null);
  const [epubStepAction, setEpubStepAction] = useState<{ dir: 'prev' | 'next'; id: number } | null>(null);
  const [pdfScale, setPdfScale] = useState<number>(book.zoomScale || 1.25);
  const [pdfFitScale, setPdfFitScale] = useState<number>(1.25);
  const [pdfZoomAction, setPdfZoomAction] = useState<{ type: 'in' | 'out' | 'reset'; id: number } | null>(null);
  const pendingZoomSaveRef = useRef<{ bookId: string; zoom: number | undefined; timer: number } | null>(null);

  const flushPendingZoomSave = useCallback(async () => {
    const pending = pendingZoomSaveRef.current;
    if (pending) {
      window.clearTimeout(pending.timer);
      pendingZoomSaveRef.current = null;
      await updateBookZoom(pending.bookId, pending.zoom);
    }
  }, []);

  const handlePersistPdfZoom = useCallback(
    (zoomScale: number | undefined) => {
      if (pendingZoomSaveRef.current) {
        window.clearTimeout(pendingZoomSaveRef.current.timer);
      }
      const targetBookId = book.id;
      const timer = window.setTimeout(() => {
        pendingZoomSaveRef.current = null;
        updateBookZoom(targetBookId, zoomScale);
      }, 150);
      pendingZoomSaveRef.current = { bookId: targetBookId, zoom: zoomScale, timer };
    },
    [book.id]
  );

  // Load Settings and Bookmarks
  useEffect(() => {
    setToc([]);
    setActiveEpubLoc({});
    setActiveSectionId(undefined);

    const defaultZoom = book.format === 'cbz' ? 1.0 : 1.25;
    setPdfScale(book.zoomScale || defaultZoom);
    setPdfFitScale(defaultZoom);
    setPdfZoomAction(null);
    getStoredSettings().then(setSettings);
    getBookmarksForBook(book.id).then(setBookmarks);
    getHighlightsForBook(book.id).then(setHighlights);
    return () => {
      void flushPendingZoomSave();
    };
  }, [book.id, flushPendingZoomSave]);

  // Clear one-shot jump target after readers react so repeated clicks to the same target work
  useEffect(() => {
    if (jumpTarget !== null) {
      const timer = setTimeout(() => setJumpTarget(null), 100);
      return () => clearTimeout(timer);
    }
  }, [jumpTarget]);

  // Track Reading Time (increments every 60s while reader is open)
  useEffect(() => {
    const timer = setInterval(() => {
      addReadingTime(book.id, 1);
    }, 60000);
    return () => clearInterval(timer);
  }, [book.id]);

  // Layered Escape handling: close active panel first, otherwise return to library
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isSettingsOpen) {
        setIsSettingsOpen(false);
        return;
      }
      if (isSidebarOpen) {
        setIsSidebarOpen(false);
        return;
      }
      if (isAudioBarOpen) {
        setIsAudioBarOpen(false);
        return;
      }
      void flushPendingZoomSave().then(onBackToLibrary);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSettingsOpen, isSidebarOpen, isAudioBarOpen, flushPendingZoomSave, onBackToLibrary]);

  // Progress update handler
  const handleProgressChange = (page: number, total: number, pct: number, loc?: string) => {
    setCurrentPage(page);
    setTotalPages(total);
    setPercentage(pct);
    if (loc) setCurrentCfiOrLoc(loc);

    // Persist to Dexie
    updateBookProgress(book.id, pct, loc, page, total);

    // Celebrate finish!
    if (pct >= 100 && percentage < 100) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
      showToast('Congratulations! You finished the book! ðŸŽ‰', 'success');
    }
  };

  // Jump to specific page
  const handleJumpPage = (newPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages || 1, newPage));
    setCurrentPage(clamped);
    setJumpTarget(clamped);
    const pct = Math.round((clamped / Math.max(1, totalPages)) * 100);
    handleProgressChange(clamped, totalPages, pct);
  };

  // Toggle UI Chrome (Top Bar + Brightness + Bottom Bar) on tap
  const handleToggleControls = () => {
    // If text was selected by the user, don't dismiss controls
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      return;
    }
    setShowControls(prev => !prev);
  };

  const handleUpdateSettings = async (newPartial: Partial<ReaderSettings>) => {
    const updated = await saveStoredSettings(newPartial);
    setSettings(updated);
  };

  const handleAddBookmark = async () => {
    const snippet = extractedText ? extractedText.slice(0, 120).trim() + '...' : undefined;
    const title = book.format === 'pdf'
      ? `Page ${currentPage}`
      : `Section at ${percentage}%`;
    const location = currentCfiOrLoc || `${currentPage}`;

    const newBm = await addBookmark({
      bookId: book.id,
      location,
      title,
      snippet,
      percentage
    });
    setBookmarks(prev => [newBm, ...prev]);
    showToast(`Bookmark added at ${title} ðŸ”–`, 'success');
  };

  const handleDeleteBookmark = async (id: string) => {
    await deleteBookmark(id);
    setBookmarks(prev => prev.filter(b => b.id !== id));
    showToast('Bookmark deleted', 'info');
  };

  const handleAddHighlight = async (text: string, color: string, note?: string) => {
    const newHl = await addHighlight({
      bookId: book.id,
      cfiRangeOrPage: currentCfiOrLoc || `${currentPage}`,
      text,
      color,
      note
    });
    setHighlights(prev => [newHl, ...prev]);
  };

  const handleDeleteHighlight = async (id: string) => {
    await deleteHighlight(id);
    setHighlights(prev => prev.filter(h => h.id !== id));
    showToast('Highlight deleted', 'info');
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.warn('Error enabling fullscreen:', err);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(err => {
        console.warn('Error exiting fullscreen:', err);
      });
      setIsFullscreen(false);
    }
  };

  // Determine container background / color theme (PDF viewport backdrop stays pure black)
  const getThemeClass = () => {
    if (book.format === 'pdf') {
      return 'bg-black text-espresso-50';
    }
    switch (settings.theme) {
      case 'sepia':
        return 'bg-[#fbf0d9] text-[#453523] selection:bg-[#e0ccb4]';
      case 'sage':
        return 'bg-[#f0f4f1] text-[#1c2826] selection:bg-[#c8d8cd]';
      case 'dark':
        return 'bg-espresso-900 text-espresso-50';
      case 'amoled':
        return 'bg-black text-espresso-50';
      default:
        return 'bg-vellum-50 text-vellum-900';
    }
  };

  const isDarkReaderContext =
    book.format === 'pdf' || settings.theme === 'dark' || settings.theme === 'amoled';

  const isCustomPdfZoom = Math.abs(pdfScale - pdfFitScale) >= 0.03;
  const pdfZoomPercent = Math.round(pdfScale * 100);

  const activeTocSection = useMemo(
    () =>
      findActiveTocSection(toc, {
        format: book.format,
        currentPage,
        totalPages,
        activeEpubLocation: activeEpubLoc.page,
        activeEpubHref: activeEpubLoc.href,
        activeSectionId,
      }),
    [toc, book.format, currentPage, totalPages, activeEpubLoc.page, activeEpubLoc.href, activeSectionId]
  );

  const triggerPdfZoom = (type: 'in' | 'out' | 'reset') => {
    setPdfZoomAction((prev) => ({ type, id: (prev?.id ?? 0) + 1 }));
  };

  const supportsZoomControls = book.format === 'pdf' || book.format === 'cbz';

  const renderPdfZoomControls = (visibilityClass: string) => {
    if (!supportsZoomControls) return null;
    return (
      <div
        className={`items-center gap-0.5 p-0.5 rounded-xl bg-vellum-900/5 dark:bg-white/[0.07] border border-vellum-400/35 dark:border-white/15 shrink-0 ${visibilityClass}`}
      >
        <button
          type="button"
          onClick={() => triggerPdfZoom('out')}
          disabled={pdfScale <= 0.5}
          className="p-1.5 rounded-lg hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition text-vellum-700 dark:text-espresso-200"
          title="Zoom Out (-)"
          aria-label="Zoom out"
        >
          <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        <button
          type="button"
          onClick={() => triggerPdfZoom('reset')}
          aria-pressed={isCustomPdfZoom}
          className={`px-2 py-1 rounded-lg text-[11px] font-mono tabular-nums transition-all active:scale-95 ${isCustomPdfZoom
              ? 'hadu-pill-active'
              : 'text-vellum-800 dark:text-espresso-100 font-semibold hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300'
            }`}
          title={isCustomPdfZoom ? 'Reset Zoom to Fit Width (Ctrl+0)' : 'Fit Width (Ctrl+0)'}
          aria-label={`Zoom ${pdfZoomPercent} percent, click to reset to fit width`}
        >
          {pdfZoomPercent}%
        </button>

        <button
          type="button"
          onClick={() => triggerPdfZoom('in')}
          disabled={pdfScale >= 3.0}
          className="p-1.5 rounded-lg hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition text-vellum-700 dark:text-espresso-200"
          title="Zoom In (+)"
          aria-label="Zoom in"
        >
          <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      </div>
    );
  };

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden transition-colors duration-200 select-none ${isDarkReaderContext ? 'dark' : ''} ${getThemeClass()}`}
      style={{
        filter: settings.brightness < 1.0 ? `brightness(${settings.brightness})` : undefined
      }}
    >
      {/* ========================================================= */}
      {/* TOP FLOATING CONTROLS DOCK (Slides down/up on tap)        */}
      {/* ========================================================= */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`fixed top-2.5 inset-x-3 sm:inset-x-6 z-40 flex flex-col rounded-2xl overflow-hidden hadu-frost transition-all duration-300 ease-in-out ${showControls ? 'translate-y-0 opacity-100 pointer-events-auto' : '-translate-y-[calc(100%+1.5rem)] opacity-0 pointer-events-none'
          }`}
      >
        {/* Main Top Navigation Header */}
        <header className="min-h-[3.75rem] py-2 px-4 text-vellum-900 dark:text-espresso-50 flex items-center justify-between gap-3 border-b border-vellum-300/60 dark:border-white/10 transition-colors">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={async () => {
                await flushPendingZoomSave();
                onBackToLibrary();
              }}
              className="p-2 rounded-xl hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 active:scale-95 transition-all text-vellum-800 dark:text-espresso-100 shrink-0"
              title="Return to Library"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="min-w-0 flex-1 max-w-2xl">
              <h1 className="text-xs sm:text-sm font-semibold truncate leading-tight text-vellum-900 dark:text-espresso-50">
                {book.title}
              </h1>
              {book.author && (
                <p className="text-[11px] sm:text-xs text-vellum-600 dark:text-espresso-300 truncate leading-snug">
                  {book.author}
                </p>
              )}
              {activeTocSection ? (
                <p
                  className="flex items-center gap-1 text-[10px] sm:text-[11px] text-vellum-600 dark:text-espresso-300 leading-snug min-w-0"
                  title={`Section: ${activeTocSection.label} - page ${activeTocSection.page} / ${activeTocSection.total}`}
                >
                  <span className="truncate min-w-0">
                    Section:{' '}
                    <span className="text-ribbon-700 dark:text-ribbon-300 font-medium">
                      {activeTocSection.label}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono tabular-nums text-vellum-700 dark:text-espresso-200">
                    - page {activeTocSection.page} / {activeTocSection.total}
                  </span>
                </p>
              ) : (
                <p className="text-[10px] sm:text-[11px] font-mono tabular-nums text-vellum-600 dark:text-espresso-300 truncate leading-snug">
                  Page {currentPage} / {totalPages} ({percentage}%)
                </p>
              )}
            </div>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Quick Bookmark Button */}
            <button
              onClick={handleAddBookmark}
              className="p-2 rounded-xl hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 active:scale-95 transition-all text-vellum-700 dark:text-espresso-200"
              title="Bookmark Current Page"
            >
              <BookmarkIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Audio TTS toggle */}
            <button
              onClick={() => setIsAudioBarOpen(!isAudioBarOpen)}
              aria-pressed={isAudioBarOpen}
              className={`p-2 rounded-xl transition-all active:scale-95 ${isAudioBarOpen
                  ? 'hadu-pill-active'
                  : 'hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 text-vellum-700 dark:text-espresso-200'
                }`}
              title="Listen Aloud (TTS)"
            >
              <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Contents / Sidebar Toggle */}
            <button
              onClick={() => setIsSidebarOpen(true)}
              aria-pressed={isSidebarOpen}
              className={`p-2 rounded-xl transition-all active:scale-95 ${isSidebarOpen
                  ? 'hadu-pill-active'
                  : 'hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 text-vellum-700 dark:text-espresso-200'
                }`}
              title="Table of Contents & Bookmarks"
            >
              <ListTree className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Reader Settings (Fonts / Theme) */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              aria-pressed={isSettingsOpen}
              className={`p-2 rounded-xl transition-all active:scale-95 ${isSettingsOpen
                  ? 'hadu-pill-active'
                  : 'hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 text-vellum-700 dark:text-espresso-200'
                }`}
              title="Display Preferences"
            >
              <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              aria-pressed={isFullscreen}
              className={`p-2 rounded-xl transition-all active:scale-95 hidden sm:flex ${isFullscreen
                  ? 'hadu-pill-active'
                  : 'hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 text-vellum-700 dark:text-espresso-200'
                }`}
              title="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          </div>
        </header>

        {/* Brightness Sub-Bar directly below Top Header */}
        <div className="bg-vellum-900/[0.04] dark:bg-white/[0.04] px-4 sm:px-6 py-2 flex items-center gap-3 text-vellum-800 dark:text-espresso-100 transition-colors">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-vellum-700 dark:text-espresso-200 shrink-0">
            <Sun className="w-4 h-4 text-ribbon-600 dark:text-ribbon-400" />
            <span className="hidden sm:inline">Brightness</span>
          </div>
          <input
            type="range"
            min="0.25"
            max="1.0"
            step="0.05"
            value={settings.brightness}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              handleUpdateSettings({ brightness: val });
            }}
            className="flex-1 h-2 bg-vellum-900/15 dark:bg-white/15 rounded-lg appearance-none cursor-pointer accent-ribbon-600 dark:accent-ribbon-400"
            title={`Brightness: ${Math.round(settings.brightness * 100)}%`}
          />
          <span className="text-xs font-mono font-medium text-vellum-600 dark:text-espresso-300 min-w-[36px] text-right">
            {Math.round(settings.brightness * 100)}%
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MAIN READER VIEWPORT (100% Screen, tap toggles controls)  */}
      {/* ========================================================= */}
      <main
        onClick={handleToggleControls}
        className="absolute inset-0 w-full h-full overflow-hidden flex items-center justify-center cursor-pointer select-auto"
      >
        {book.format === 'pdf' && (
          <PdfReader
            book={book}
            settings={settings}
            rotation={rotation}
            onRotationChange={setRotation}
            onProgressChange={(page, total, pct) => handleProgressChange(page, total, pct)}
            onPageTextExtracted={setExtractedText}
            onOutlineLoaded={setToc}
            jumpToPage={typeof jumpTarget === 'number' ? jumpTarget : null}
            zoomAction={pdfZoomAction}
            onZoomChange={(newScale, fitScale) => {
              setPdfScale(newScale);
              setPdfFitScale(fitScale);
            }}
            onPersistZoom={handlePersistPdfZoom}
          />
        )}

        {book.format === 'epub' && (
          <EpubReader
            book={book}
            settings={settings}
            onProgressChange={(page, total, pct, cfi) => handleProgressChange(page, total, pct, cfi)}
            onChapterTextExtracted={setExtractedText}
            onTocLoaded={setToc}
            onActiveLocationChange={setActiveEpubLoc}
            jumpToCfiOrHref={typeof jumpTarget === 'string' ? jumpTarget : null}
            jumpToPercentage={epubJumpPct}
            stepAction={epubStepAction}
          />
        )}

        {(book.format === 'txt' || book.format === 'md') && (
          <TextReader
            book={book}
            settings={settings}
            onProgressChange={(page, total, pct, loc) => handleProgressChange(page, total, pct, loc)}
            onTextExtracted={setExtractedText}
            onTocLoaded={setToc}
            onActiveSectionChange={setActiveSectionId}
            jumpToSectionId={typeof jumpTarget === 'string' ? jumpTarget : null}
          />
        )}

        {book.format === 'cbz' && (
          <ComicReader
            book={book}
            settings={settings}
            rotation={rotation}
            onRotationChange={setRotation}
            jumpToPage={typeof jumpTarget === 'number' ? jumpTarget : null}
            zoomAction={pdfZoomAction}
            onZoomChange={(newScale, fitScale) => {
              setPdfScale(newScale);
              setPdfFitScale(fitScale);
            }}
            onPersistZoom={handlePersistPdfZoom}
            onProgressChange={(page, total, pct) => handleProgressChange(page, total, pct)}
          />
        )}

        {/* Text Selection Floating Highlighter Popover */}
        <TextSelectionPopover onAddHighlight={handleAddHighlight} />
      </main>

      {/* ========================================================= */}
      {/* BOTTOM FLOATING CONTROLS DOCK (Slides up/down on tap)     */}
      {/* ========================================================= */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`fixed bottom-3 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 ${supportsZoomControls ? 'sm:w-[min(94vw,48rem)]' : 'sm:w-[min(92vw,42rem)]'
          } z-40 rounded-2xl hadu-frost text-vellum-900 dark:text-espresso-50 px-4 sm:px-6 py-3 flex flex-col gap-2 select-none transition-all duration-300 ease-in-out ${showControls ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-[calc(100%+1.5rem)] opacity-0 pointer-events-none'
          }`}
      >
        {/* Page counter centered on desktop; shares header row with compact zoom pill on phones */}
        <div
          className={`flex items-center text-xs sm:text-sm font-mono font-semibold tracking-wider text-vellum-800 dark:text-espresso-100 ${supportsZoomControls ? 'justify-between sm:justify-center' : 'justify-center'
            }`}
        >
          <span>
            {book.format === 'epub'
              ? `${percentage}% Â· Ch. ${currentPage} of ${totalPages}`
              : `${currentPage} of ${totalPages}`}
          </span>
          {renderPdfZoomControls('flex sm:hidden')}
        </div>

        {/* Page Slider / Scrubber Row */}
        <div className="flex items-center gap-2 sm:gap-3 w-full">
          <button
            onClick={() => {
              if (book.format === 'epub') {
                setEpubStepAction((prev) => ({ dir: 'prev', id: (prev?.id ?? 0) + 1 }));
              } else {
                handleJumpPage(currentPage - 1);
              }
            }}
            disabled={book.format === 'epub' ? percentage <= 0 : currentPage <= 1}
            className="p-1.5 rounded-xl hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition text-vellum-700 dark:text-espresso-200 shrink-0"
            title="Previous Page"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <input
            type="range"
            min={book.format === 'epub' ? 0 : 1}
            max={book.format === 'epub' ? 100 : Math.max(1, totalPages)}
            step={1}
            value={book.format === 'epub' ? percentage : currentPage}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (book.format === 'epub') {
                setPercentage(val);
                setEpubJumpPct((prev) => ({ pct: val, id: (prev?.id ?? 0) + 1 }));
              } else {
                handleJumpPage(val);
              }
            }}
            className="flex-1 h-2 bg-vellum-900/15 dark:bg-white/15 rounded-lg appearance-none cursor-pointer accent-ribbon-600 hover:accent-ribbon-500 dark:accent-ribbon-400"
            title={book.format === 'epub' ? `Seek book: ${percentage}%` : `Seek page: ${currentPage}`}
          />

          <button
            onClick={() => {
              if (book.format === 'epub') {
                setEpubStepAction((prev) => ({ dir: 'next', id: (prev?.id ?? 0) + 1 }));
              } else {
                handleJumpPage(currentPage + 1);
              }
            }}
            disabled={book.format === 'epub' ? percentage >= 100 : currentPage >= totalPages}
            className="p-1.5 rounded-xl hover:bg-vellum-900/5 dark:hover:bg-white/10 hover:text-ribbon-700 dark:hover:text-ribbon-300 active:scale-95 disabled:opacity-30 disabled:pointer-events-none transition text-vellum-700 dark:text-espresso-200 shrink-0"
            title="Next Page"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {supportsZoomControls && (
            <>
              <div className="hidden sm:block w-px h-5 bg-vellum-400/35 dark:bg-white/15 shrink-0" />
              {renderPdfZoomControls('hidden sm:flex')}
            </>
          )}

          {/* Quick Rotate Button */}
          <button
            onClick={() => setRotation(r => (r + 90) % 360)}
            aria-pressed={rotation !== 0}
            className={`p-1.5 rounded-xl active:scale-95 transition shrink-0 ${rotation !== 0
                ? 'hadu-pill-active'
                : 'hover:bg-vellum-900/5 dark:hover:bg-white/10 text-vellum-700 dark:text-espresso-200 hover:text-ribbon-700 dark:hover:text-ribbon-300'
              }`}
            title="Rotate Page 90Â°"
          >
            <RotateCw className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </div>

      {/* Floating Audio Player if open */}
      {isAudioBarOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <AudioPlayerBar
            currentText={extractedText}
            onClose={() => setIsAudioBarOpen(false)}
          />
        </div>
      )}

      {/* Sidebar Drawer */}
      <ReaderSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        book={book}
        toc={toc}
        bookmarks={bookmarks}
        highlights={highlights}
        onSelectChapter={(target) => {
          if (typeof target === 'number') {
            handleJumpPage(target);
          } else {
            setJumpTarget(target);
          }
          setIsSidebarOpen(false);
        }}
        onSelectBookmark={(loc) => {
          if (/^\d+$/.test(loc)) {
            handleJumpPage(parseInt(loc, 10));
          } else {
            setJumpTarget(loc);
          }
          setIsSidebarOpen(false);
        }}
        onAddBookmark={handleAddBookmark}
        onDeleteBookmark={handleDeleteBookmark}
        onDeleteHighlight={handleDeleteHighlight}
        currentPage={currentPage}
        totalPages={totalPages}
        currentPercentage={percentage}
        activeSectionId={activeSectionId}
        activeEpubHref={activeEpubLoc.href}
        activeEpubLocation={activeEpubLoc.page}
      />

      {/* Settings Modal */}
      <ReaderSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        isPdf={book.format === 'pdf'}
      />
    </div>
  );
};
