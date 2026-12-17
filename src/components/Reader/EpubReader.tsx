import React, { useEffect, useRef, useState, useCallback } from 'react';
import ePub from 'epubjs';
import { Book, ReaderSettings } from '../../types/book';
import { resolveBookFileData } from '../../db/database';
import { assignTocPageRanges, TocItemWithRange } from '../../utils/tocRanges';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';

interface EpubReaderProps {
  book: Book;
  settings: ReaderSettings;
  onProgressChange: (page: number, total: number, percentage: number, cfi?: string) => void;
  onChapterTextExtracted?: (text: string) => void;
  onTocLoaded?: (toc: any[]) => void;
  onActiveLocationChange?: (info: { href?: string; page?: number }) => void;
  jumpToCfiOrHref?: string | null;
}

export const EpubReader: React.FC<EpubReaderProps> = ({
  book,
  settings,
  onProgressChange,
  onChapterTextExtracted,
  onTocLoaded,
  onActiveLocationChange,
  jumpToCfiOrHref
}) => {
  const viewerRef = useRef<HTMLDivElement>(null);
  const epubBookRef = useRef<any>(null);
  const renditionRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentCfi, setCurrentCfi] = useState<string>(book.currentLocation || '');
  const [currentPercentage, setCurrentPercentage] = useState<number>(book.progress || 0);
  const [currentChapterTitle, setCurrentChapterTitle] = useState<string>('');
  const tocRef = useRef<any[]>([]);

  // Initialize EPUB Book & Rendition
  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);

    if (!viewerRef.current) return;
    viewerRef.current.innerHTML = '';

    resolveBookFileData(book)
      .then((fileData) => {
        if (isCancelled || !viewerRef.current) return;
        const epubInstance = ePub(fileData.slice(0));
        epubBookRef.current = epubInstance;

        return epubInstance.ready.then(() => {
      if (isCancelled || !viewerRef.current) return;

      // Extract TOC immediately so chapter titles appear without delay
      const navPromise = epubInstance.loaded.navigation.then((nav: any) => {
        if (isCancelled) return null;
        if (nav?.toc) {
          tocRef.current = nav.toc;
          if (onTocLoaded) {
            onTocLoaded(nav.toc);
          }
          return nav.toc;
        }
        return null;
      });

      // Generate locations for percentage calculation and TOC page ranges
      const locationsPromise = epubInstance.locations.generate(1000);

      Promise.all([navPromise, locationsPromise]).then(async ([tocItems]) => {
        if (isCancelled || !tocItems || !onTocLoaded) return;
        const totalLocations = epubInstance.locations?.length?.() || 0;
        if (totalLocations <= 0) return;

        const sectionDocCache = new Map<string, Document | null>();

        const findSpineSection = (rawHref?: string) => {
          if (!rawHref) return null;
          const [hrefPart] = rawHref.split('#');
          const clean = hrefPart.replace(/^\.\//, '').replace(/^\//, '');
          const direct = epubInstance.spine?.get?.(hrefPart) || epubInstance.spine?.get?.(clean);
          if (direct) return direct;

          const spineItems: any[] = epubInstance.spine?.spineItems || [];
          return (
            spineItems.find((s: any) => {
              const sHref = (s.href || '').replace(/^\.\//, '').replace(/^\//, '');
              const sCanon = (s.canonical || '').replace(/^\.\//, '').replace(/^\//, '');
              return (
                sHref === clean ||
                sCanon === clean ||
                sHref.endsWith('/' + clean) ||
                clean.endsWith('/' + sHref)
              );
            }) || null
          );
        };

        const resolveItemStartPage = async (rawHref?: string): Promise<number | undefined> => {
          if (!rawHref) return undefined;
          const [, fragment] = rawHref.split('#');
          const section = findSpineSection(rawHref);
          if (!section || !section.cfiBase) return undefined;

          try {
            let cfi = `epubcfi(${section.cfiBase}!/4/1:0)`;

            if (fragment && typeof section.load === 'function') {
              const cacheKey = section.href || section.cfiBase;
              let doc = sectionDocCache.get(cacheKey);
              if (doc === undefined) {
                const wasLoaded = Boolean(section.document);
                const contents = await section.load(epubInstance.load.bind(epubInstance));
                const resolvedDoc: Document | null =
                  section.document ?? contents?.ownerDocument ?? null;
                doc = resolvedDoc;
                sectionDocCache.set(cacheKey, resolvedDoc);
                if (!wasLoaded && typeof section.unload === 'function') {
                  section.unload();
                }
              }
              const targetEl = doc?.getElementById?.(fragment);
              if (targetEl && typeof section.cfiFromElement === 'function') {
                cfi = section.cfiFromElement(targetEl);
              }
            }

            const loc = epubInstance.locations.locationFromCfi(cfi);
            if (typeof loc === 'number' && loc >= 0) {
              return Math.min(totalLocations, loc + 1);
            }
          } catch {
            // Fall back to no range if CFI resolution fails
          }
          return undefined;
        };

        const enrichToc = async (items: any[]): Promise<TocItemWithRange[]> => {
          return Promise.all(
            items.map(async (item) => {
              const startPage = await resolveItemStartPage(item.href);
              const subitems = Array.isArray(item.subitems)
                ? await enrichToc(item.subitems)
                : undefined;
              return {
                ...item,
                startPage,
                ...(subitems ? { subitems } : {}),
              };
            })
          );
        };

        const enriched = await enrichToc(tocItems);
        if (!isCancelled) {
          const withRanges = assignTocPageRanges(enriched, totalLocations);
          tocRef.current = withRanges;
          onTocLoaded(withRanges);

          // Sync current active location once locations are generated
          try {
            const loc = renditionRef.current?.currentLocation?.();
            const cfi = loc?.start?.cfi;
            if (cfi && onActiveLocationChange) {
              const locIdx = epubInstance.locations.locationFromCfi(cfi);
              const bookPage = typeof locIdx === 'number' && locIdx >= 0 ? Math.min(totalLocations, locIdx + 1) : undefined;
              onActiveLocationChange({ href: loc?.start?.href, page: bookPage });
            }
          } catch {}
        }
      }).catch(() => {});

      // Render To with auto dual-page spread on wide desktop screens
      const rendition = epubInstance.renderTo(viewerRef.current, {
        width: '100%',
        height: '100%',
        flow: settings.viewMode === 'continuous' ? 'scrolled-doc' : 'paginated',
        spread: 'auto', // Auto two-page spread on desktop, single page on mobile
        minSpreadWidth: 900,
        allowScriptedContent: true
      });
      renditionRef.current = rendition;

      // Apply initial theme styles
      applyThemeStyles(rendition, settings);

      // Restore position if available
      const initialLocation = book.currentLocation || undefined;
      rendition.display(initialLocation).then(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

      // Relocated listener
      rendition.on('relocated', (location: any) => {
        if (!location?.start) return;
        const cfi = location.start.cfi;
        setCurrentCfi(cfi);

        let pct = 0;
        let bookPage: number | undefined;
        if (epubInstance.locations?.length()) {
          pct = Math.round(epubInstance.locations.percentageFromCfi(cfi) * 100) || 0;
          setCurrentPercentage(pct);
          const locIdx = epubInstance.locations.locationFromCfi(cfi);
          if (typeof locIdx === 'number' && locIdx >= 0) {
            bookPage = Math.min(epubInstance.locations.length(), locIdx + 1);
          }
        }

        if (onActiveLocationChange) {
          onActiveLocationChange({ href: location.start.href, page: bookPage });
        }

        const displayedPage = location.start.displayed?.page || 1;
        const totalPages = location.start.displayed?.total || 100;

        // Try to identify current chapter label
        if (location.start.href && tocRef.current.length > 0) {
          const match = tocRef.current.find(item => item.href && location.start.href.includes(item.href.split('#')[0]));
          if (match && match.label) {
            setCurrentChapterTitle(match.label.trim());
          }
        }

        onProgressChange(displayedPage, totalPages, pct, cfi);

        // Extract text for TTS
        try {
          const iframe = viewerRef.current?.querySelector('iframe');
          if (iframe && iframe.contentDocument) {
            const bodyText = iframe.contentDocument.body?.innerText || '';
            if (onChapterTextExtracted) {
              onChapterTextExtracted(bodyText);
            }
          }
        } catch (e) {
          console.warn('Could not extract chapter text:', e);
        }
      });
        });
      })
      .catch((err: any) => {
      console.error('Error loading EPUB:', err);
      setIsLoading(false);
    });

    return () => {
      isCancelled = true;
      if (renditionRef.current) {
        try {
          renditionRef.current.destroy();
        } catch (e) {}
      }
      if (epubBookRef.current) {
        try {
          epubBookRef.current.destroy();
        } catch (e) {}
      }
    };
  }, [book.id]);

  // Keep layout stable across window resizes / fullscreen toggles
  useEffect(() => {
    if (!viewerRef.current) return;
    let timeoutId: any;
    const observer = new ResizeObserver(() => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        if (renditionRef.current && viewerRef.current) {
          try {
            renditionRef.current.resize();
          } catch (e) {}
        }
      }, 150);
    });
    observer.observe(viewerRef.current);
    return () => {
      observer.disconnect();
      clearTimeout(timeoutId);
    };
  }, []);

  // Apply theme & font settings dynamically to rendition
  const applyThemeStyles = (rendition: any, s: ReaderSettings) => {
    if (!rendition) return;

    let bg = '#FFFDF9';
    let text = '#1C1917';

    if (s.theme === 'sepia') {
      bg = '#fbf0d9';
      text = '#453523';
    } else if (s.theme === 'dark') {
      bg = '#151311';
      text = '#F5F2EB';
    } else if (s.theme === 'amoled') {
      bg = '#000000';
      text = '#f8fafc';
    } else if (s.theme === 'sage') {
      bg = '#f0f4f1';
      text = '#1c2826';
    }

    let font = 'Merriweather, Georgia, serif';
    if (s.fontFamily === 'sans') {
      font = 'Inter, system-ui, sans-serif';
    } else if (s.fontFamily === 'mono') {
      font = 'JetBrains Mono, monospace';
    } else if (s.fontFamily === 'dyslexic') {
      font = 'OpenDyslexic, sans-serif';
    }

    rendition.themes.default({
      body: {
        background: `${bg} !important`,
        color: `${text} !important`,
        'font-family': `${font} !important`,
        'font-size': `${s.fontSize}px !important`,
        'line-height': `${s.lineHeight} !important`,
        'padding-left': `${s.marginHorizontal}px !important`,
        'padding-right': `${s.marginHorizontal}px !important`,
        'text-align': 'justify !important'
      },
      p: {
        'line-height': `${s.lineHeight} !important`,
        'margin-bottom': '0.85em !important'
      },
      'h1, h2, h3, h4': {
        color: `${s.theme === 'dark' || s.theme === 'amoled' ? '#FCD34D' : '#92400E'} !important`
      },
      a: {
        color: `${s.theme === 'dark' || s.theme === 'amoled' ? '#F59E0B' : '#B45309'} !important`,
        'text-decoration': 'underline'
      }
    });

    rendition.themes.fontSize(`${s.fontSize}px`);
  };

  // Re-apply when settings change
  useEffect(() => {
    if (renditionRef.current) {
      applyThemeStyles(renditionRef.current, settings);
    }
  }, [settings.theme, settings.fontFamily, settings.fontSize, settings.lineHeight, settings.marginHorizontal]);

  // Jump to specific location when requested
  useEffect(() => {
    if (jumpToCfiOrHref && renditionRef.current) {
      renditionRef.current.display(jumpToCfiOrHref);
    }
  }, [jumpToCfiOrHref]);

  // Next / Prev navigation
  const prevPage = useCallback(() => {
    if (renditionRef.current) {
      renditionRef.current.prev();
    }
  }, []);

  const nextPage = useCallback(() => {
    if (renditionRef.current) {
      renditionRef.current.next();
    }
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        nextPage();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        prevPage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextPage, prevPage]);

  // Tap zones for mobile / tablet
  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;

    // Left 20% -> Prev page
    if (x < width * 0.2) {
      prevPage();
    } 
    // Right 20% -> Next page
    else if (x > width * 0.8) {
      nextPage();
    }
  };

  // Slider scrub handler
  const handleScrubChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const pct = Number(e.target.value);
    setCurrentPercentage(pct);
    if (epubBookRef.current?.locations?.length() && renditionRef.current) {
      const cfi = epubBookRef.current.locations.cfiFromPercentage(pct / 100);
      if (cfi) {
        renditionRef.current.display(cfi);
      }
    }
  };

  return (
    <div 
      className="relative w-full h-full flex flex-col items-center justify-center select-text"
      onClick={handleContainerClick}
    >
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-inherit z-10">
          <Loader2 className="w-9 h-9 text-ribbon-600 dark:text-ribbon-400 animate-spin mb-3" />
          <p className="text-sm font-medium text-vellum-500 dark:text-espresso-300">Loading EPUB book...</p>
        </div>
      )}

      {/* Floating Prev Button */}
      <button
        onClick={(e) => { e.stopPropagation(); prevPage(); }}
        className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-black/10 hover:bg-black/20 dark:bg-white/10 dark:hover:bg-white/20 backdrop-blur text-vellum-800 dark:text-espresso-100 transition-all opacity-40 hover:opacity-100 hover:scale-105 hidden sm:flex items-center justify-center"
        title="Previous Page (Left Arrow)"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {/* EPUB Render Container */}
      <div 
        ref={viewerRef}
        className="w-full h-full max-w-5xl mx-auto overflow-hidden px-2 sm:px-6"
      />

      {/* Floating Next Button */}
      <button
        onClick={(e) => { e.stopPropagation(); nextPage(); }}
        className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2.5 rounded-full bg-black/10 hover:bg-black/20 dark:bg-white/10 dark:hover:bg-white/20 backdrop-blur text-vellum-800 dark:text-espresso-100 transition-all opacity-40 hover:opacity-100 hover:scale-105 hidden sm:flex items-center justify-center"
        title="Next Page (Right Arrow / Space)"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Interactive Bottom Scrub & Chapter Timeline Bar */}
      <div 
        className="absolute bottom-2 z-20 w-full max-w-md px-4 py-2 rounded-full backdrop-blur-md bg-vellum-50/85 dark:bg-espresso-850/85 shadow-md border border-vellum-300 dark:border-espresso-700 flex items-center gap-3 transition-opacity"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={prevPage}
          className="p-1 rounded-full hover:bg-vellum-200 dark:hover:bg-espresso-800 text-vellum-700 dark:text-espresso-200 transition-colors"
          title="Previous Page"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div className="flex-1 flex flex-col justify-center">
          {currentChapterTitle && (
            <span className="text-[10px] text-vellum-600 dark:text-espresso-300 font-medium truncate text-center mb-0.5">
              {currentChapterTitle}
            </span>
          )}
          <input
            type="range"
            min={0}
            max={100}
            value={currentPercentage}
            onChange={handleScrubChange}
            className="w-full h-1.5 bg-vellum-300 dark:bg-espresso-700 rounded-lg appearance-none cursor-pointer accent-ribbon-600 dark:accent-ribbon-400"
          />
        </div>

        <span className="text-[11px] font-mono font-medium text-vellum-700 dark:text-espresso-200 min-w-[36px] text-right">
          {currentPercentage}%
        </span>

        <button
          onClick={nextPage}
          className="p-1 rounded-full hover:bg-vellum-200 dark:hover:bg-espresso-800 text-vellum-700 dark:text-espresso-200 transition-colors"
          title="Next Page"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
