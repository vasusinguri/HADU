import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Book, ReaderSettings } from '../../types/book';
import { resolveBookFileData } from '../../db/database';
import { assignTocPageRanges, TocItemWithRange } from '../../utils/tocRanges';

interface PdfReaderProps {
  book: Book;
  settings: ReaderSettings;
  onProgressChange: (page: number, total: number, percentage: number) => void;
  onPageTextExtracted?: (text: string) => void;
  onOutlineLoaded?: (outline: any[]) => void;
  jumpToPage?: number | null;
  rotation?: number;
  onRotationChange?: (rotation: number) => void;
  zoomAction?: { type: 'in' | 'out' | 'reset'; id: number } | null;
  onZoomChange?: (scale: number, fitScale: number) => void;
  onPersistZoom?: (zoomScale: number | undefined) => void;
}

interface PdfPageItemProps {
  pdfDoc: any;
  pageNum: number;
  scale: number;
  rotation: number;
  themeFilter: string;
  isDarkTheme: boolean;
  defaultWidth: number;
  defaultHeight: number;
  initialNearViewport: boolean;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  onPageTextExtracted?: (text: string) => void;
  isCurrentPage: boolean;
}

const PdfPageItem: React.FC<PdfPageItemProps> = React.memo(({
  pdfDoc,
  pageNum,
  scale,
  rotation,
  themeFilter,
  isDarkTheme,
  defaultWidth,
  defaultHeight,
  initialNearViewport,
  scrollContainerRef,
  onPageTextExtracted,
  isCurrentPage
}) => {
  const pageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textLayerRef = useRef<HTMLDivElement>(null);
  const textLayerInstanceRef = useRef<any>(null);
  const [isNearViewport, setIsNearViewport] = useState<boolean>(initialNearViewport);
  const [baseSize, setBaseSize] = useState<{ width: number; height: number }>({
    width: defaultWidth,
    height: defaultHeight,
  });
  const renderTaskRef = useRef<any>(null);
  const hasPaintedRef = useRef<boolean>(false);
  const lastRenderKeyRef = useRef<string>('');

  // Keep fallback base size synced until page inspects its own native viewport
  useEffect(() => {
    setBaseSize((prev) =>
      hasPaintedRef.current || (prev.width === defaultWidth && prev.height === defaultHeight)
        ? prev
        : { width: defaultWidth, height: defaultHeight }
    );
  }, [defaultWidth, defaultHeight]);

  // Monitor lazy-render proximity ONLY (±600px around scroll container); active page detection uses geometry
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsNearViewport(entry.isIntersecting);
        });
      },
      {
        root: scrollContainerRef.current || null,
        rootMargin: '600px 0px',
        threshold: 0,
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNum, scrollContainerRef]);

  // Extract current page text separately so page flips never cancel canvas rendering
  useEffect(() => {
    if (!isCurrentPage || !pdfDoc || !onPageTextExtracted) return;
    let isCancelled = false;

    const extractText = async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (isCancelled) return;
        const textContent = await page.getTextContent();
        if (isCancelled) return;
        const text = textContent.items.map((item: any) => item.str).join(' ');
        onPageTextExtracted(text);
      } catch (e) {}
    };

    extractText();
    return () => {
      isCancelled = true;
    };
  }, [isCurrentPage, pdfDoc, pageNum, onPageTextExtracted]);

  // Double-buffered offscreen canvas render (keeps old raster sharp during zoom; zero blank flashes)
  useEffect(() => {
    if (!isNearViewport || !pdfDoc || !canvasRef.current) {
      if (!isNearViewport) {
        hasPaintedRef.current = false;
        lastRenderKeyRef.current = '';
        if (canvasRef.current && canvasRef.current.width > 0) {
          canvasRef.current.width = 0;
          canvasRef.current.height = 0;
        }
      }
      return;
    }

    const renderKey = `${scale}|${rotation}`;
    if (hasPaintedRef.current && lastRenderKeyRef.current === renderKey) {
      return;
    }

    let isCancelled = false;
    let debounceTimer: number | null = null;

    const render = async () => {
      // Cancel previous render task if still active
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
          await renderTaskRef.current.promise;
        } catch (e) {}
        renderTaskRef.current = null;
      }

      try {
        const page = await pdfDoc.getPage(pageNum);
        if (isCancelled) return;

        const pageNativeRotation = typeof page.rotate === 'number' ? page.rotate : 0;
        const effectiveRotation = (pageNativeRotation + rotation) % 360;

        // Track accurate native 1x size (supports mixed portrait/landscape pages cleanly)
        const baseViewport = page.getViewport({ scale: 1, rotation: effectiveRotation });
        const bw = Math.round(baseViewport.width) || defaultWidth;
        const bh = Math.round(baseViewport.height) || defaultHeight;
        setBaseSize((prev) =>
          prev.width === bw && prev.height === bh ? prev : { width: bw, height: bh }
        );

        const outputScale = window.devicePixelRatio || 1;
        const viewport = page.getViewport({ scale: scale * outputScale, rotation: effectiveRotation });

        const offscreen = document.createElement('canvas');
        offscreen.width = Math.max(1, Math.floor(viewport.width));
        offscreen.height = Math.max(1, Math.floor(viewport.height));
        const offCtx = offscreen.getContext('2d');
        if (!offCtx) return;

        const renderTask = page.render({
          canvasContext: offCtx,
          viewport: viewport,
        });
        renderTaskRef.current = renderTask;
        await renderTask.promise;
        renderTaskRef.current = null;
        if (isCancelled) return;

        const liveCanvas = canvasRef.current;
        if (!liveCanvas) return;
        liveCanvas.width = offscreen.width;
        liveCanvas.height = offscreen.height;
        const liveCtx = liveCanvas.getContext('2d');
        if (liveCtx) {
          liveCtx.drawImage(offscreen, 0, 0);
        }

        hasPaintedRef.current = true;
        lastRenderKeyRef.current = renderKey;
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.warn(`Error rendering page ${pageNum}:`, err);
        }
      }
    };

    if (hasPaintedRef.current) {
      // Small debounce on re-rasterization while keeping live scaled pixels visible
      debounceTimer = window.setTimeout(render, 40);
    } else {
      render();
    }

    return () => {
      isCancelled = true;
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch (e) {}
      }
    };
  }, [isNearViewport, pdfDoc, pageNum, scale, rotation, defaultWidth, defaultHeight]);

  // Render PDF.js v4 TextLayer once per page/rotation; CSS --scale-factor tracks smooth zoom at 60fps
  useEffect(() => {
    const container = textLayerRef.current;
    if (!isNearViewport || !pdfDoc || !container) {
      if (textLayerInstanceRef.current) {
        try {
          textLayerInstanceRef.current.cancel();
        } catch (e) {}
        textLayerInstanceRef.current = null;
      }
      if (container) {
        container.replaceChildren();
      }
      return;
    }

    let isCancelled = false;

    const renderTextLayer = async () => {
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (isCancelled || !textLayerRef.current) return;

        const pageNativeRotation = typeof page.rotate === 'number' ? page.rotate : 0;
        const effectiveRotation = (pageNativeRotation + rotation) % 360;
        const baseViewport = page.getViewport({ scale: 1, rotation: effectiveRotation });

        container.replaceChildren();
        const textLayer = new pdfjsLib.TextLayer({
          textContentSource: page.streamTextContent(),
          container,
          viewport: baseViewport,
        });
        textLayerInstanceRef.current = textLayer;
        await textLayer.render();
        if (isCancelled) return;

        // Prevent accidental whole-page selection jump when dragging slightly past line end
        const endDiv = document.createElement('div');
        endDiv.className = 'endOfContent';
        container.appendChild(endDiv);
      } catch (err: any) {
        if (err?.name !== 'AbortException' && err?.name !== 'RenderingCancelledException') {
          console.warn(`Error rendering text layer for page ${pageNum}:`, err);
        }
      }
    };

    renderTextLayer();

    return () => {
      isCancelled = true;
      if (textLayerInstanceRef.current) {
        try {
          textLayerInstanceRef.current.cancel();
        } catch (e) {}
        textLayerInstanceRef.current = null;
      }
    };
  }, [isNearViewport, pdfDoc, pageNum, rotation]);

  const handleTextMouseDown = () => {
    textLayerRef.current?.classList.add('selecting');
    const clearSelecting = () => {
      textLayerRef.current?.classList.remove('selecting');
      window.removeEventListener('mouseup', clearSelecting);
    };
    window.addEventListener('mouseup', clearSelecting);
  };

  return (
    <div
      id={`pdf-page-${pageNum}`}
      ref={pageRef}
      className="relative my-3 sm:my-5 shadow-2xl rounded-sm bg-neutral-900 overflow-hidden flex items-center justify-center shrink-0"
      style={{
        width: `calc(${baseSize.width}px * var(--pdf-zoom, ${scale}))`,
        height: `calc(${baseSize.height}px * var(--pdf-zoom, ${scale}))`,
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          filter: themeFilter,
          transition: 'filter 0.2s ease',
          display: isNearViewport ? 'block' : 'none',
        }}
        className="w-full h-full bg-white rounded-sm"
      />
      <div
        ref={textLayerRef}
        onMouseDown={handleTextMouseDown}
        style={{
          ['--scale-factor' as any]: `var(--pdf-zoom, ${scale})`,
          display: isNearViewport ? 'block' : 'none',
        }}
        className={`textLayer hadu-pdf-text-layer${isDarkTheme ? ' hadu-pdf-text-dark' : ''}`}
      />
      {!isNearViewport && (
        <div className="w-full h-full flex flex-col items-center justify-center text-neutral-500 select-none">
          <span className="text-xs font-mono font-medium">Page {pageNum}</span>
        </div>
      )}
    </div>
  );
});

export const PdfReader: React.FC<PdfReaderProps> = ({
  book,
  settings,
  onProgressChange,
  onPageTextExtracted,
  onOutlineLoaded,
  jumpToPage,
  rotation: externalRotation,
  onRotationChange,
  zoomAction,
  onZoomChange,
  onPersistZoom
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pagesListRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState<number>(book.currentPage || 1);
  const [totalPages, setTotalPages] = useState<number>(book.totalPages || 1);
  const [scale, setScale] = useState<number>(book.zoomScale || 1.25);
  const [internalRotation, setInternalRotation] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [defaultWidth, setDefaultWidth] = useState<number>(612);
  const [defaultHeight, setDefaultHeight] = useState<number>(792);

  const activeRotation = externalRotation !== undefined ? externalRotation : internalRotation;
  const activeRotationRef = useRef<number>(activeRotation);
  activeRotationRef.current = activeRotation;
  const onRotationChangeRef = useRef(onRotationChange);
  onRotationChangeRef.current = onRotationChange;

  // Refs for race-free scroll tracking, smooth CSS-var zoom animation, and jump synchronization
  const currentPageRef = useRef<number>(book.currentPage || 1);
  const totalPagesRef = useRef<number>(book.totalPages || 1);
  const visualScaleRef = useRef<number>(book.zoomScale || 1.25);
  const targetScaleRef = useRef<number>(book.zoomScale || 1.25);
  const committedScaleRef = useRef<number>(book.zoomScale || 1.25);
  const fitScaleRef = useRef<number>(1.25);
  const onProgressChangeRef = useRef(onProgressChange);
  const onPageTextExtractedRef = useRef(onPageTextExtracted);
  const onZoomChangeRef = useRef(onZoomChange);
  const onPersistZoomRef = useRef(onPersistZoom);
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const programmaticTimerRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const zoomRafRef = useRef<number | null>(null);
  const zoomCommitTimerRef = useRef<number | null>(null);
  const zoomAnimRef = useRef<{
    startScale: number;
    targetScale: number;
    startTime: number;
    duration: number;
  } | null>(null);
  const restoredBookIdRef = useRef<string | null>(null);
  const initialStartPageRef = useRef<number>(book.currentPage || 1);
  const zoomAnchorRef = useRef<{ page: number; ratioY: number; centerFracX: number; atTop: boolean } | null>(null);

  useEffect(() => {
    onProgressChangeRef.current = onProgressChange;
  }, [onProgressChange]);

  useEffect(() => {
    onPageTextExtractedRef.current = onPageTextExtracted;
  }, [onPageTextExtracted]);

  useEffect(() => {
    onZoomChangeRef.current = onZoomChange;
  }, [onZoomChange]);

  useEffect(() => {
    onPersistZoomRef.current = onPersistZoom;
  }, [onPersistZoom]);

  const stablePageTextExtracted = useCallback((text: string) => {
    onPageTextExtractedRef.current?.(text);
  }, []);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    totalPagesRef.current = totalPages;
  }, [totalPages]);

  // Compute the optimal fit-width scale from a container width and native PDF width
  const computeOptimalScale = useCallback((pageWidth: number): number => {
    if (!containerRef.current || pageWidth <= 0) return 1.25;
    const containerWidth = containerRef.current.clientWidth;
    const targetWidth = Math.min(containerWidth - 36, 1020);
    if (targetWidth > 200) {
      return Math.max(0.5, Math.min(2.2, +(targetWidth / pageWidth).toFixed(2)));
    }
    return 1.25;
  }, []);

  // Smooth 60fps zoom animation using CSS custom property (--pdf-zoom) + focal anchor lock,
  // followed by a debounced crisp offscreen re-rasterization
  const animateScaleTo = useCallback(
    (nextScale: number, options?: { persist?: boolean; durationMs?: number }) => {
      const clamped = Math.max(0.5, Math.min(3.0, +nextScale.toFixed(2)));
      targetScaleRef.current = clamped;
      onZoomChangeRef.current?.(clamped, fitScaleRef.current);

      if (options?.persist !== undefined) {
        onPersistZoomRef.current?.(options.persist ? clamped : undefined);
      }

      if (zoomCommitTimerRef.current !== null) {
        window.clearTimeout(zoomCommitTimerRef.current);
        zoomCommitTimerRef.current = null;
      }

      if (Math.abs(clamped - visualScaleRef.current) < 0.002) {
        visualScaleRef.current = clamped;
        if (pagesListRef.current) {
          pagesListRef.current.style.setProperty('--pdf-zoom', String(clamped));
        }
        if (committedScaleRef.current !== clamped) {
          committedScaleRef.current = clamped;
          setScale(clamped);
        }
        return;
      }

      // Refresh focal reading anchor if starting from rest (keeps exact reading line & center steady)
      if (!zoomAnchorRef.current) {
        const container = containerRef.current;
        const anchorPage = currentPageRef.current;
        const anchorEl = document.getElementById(`pdf-page-${anchorPage}`);
        if (container && anchorEl) {
          const cRect = container.getBoundingClientRect();
          const eRect = anchorEl.getBoundingClientRect();
          const pageHeight = Math.max(1, eRect.height);
          const focalOffsetInPage = cRect.top + cRect.height * 0.35 - eRect.top;
          const ratioY = Math.max(0, Math.min(1, focalOffsetInPage / pageHeight));
          const centerFracX =
            container.scrollWidth > container.clientWidth
              ? (container.scrollLeft + container.clientWidth / 2) / container.scrollWidth
              : 0.5;
          zoomAnchorRef.current = {
            page: anchorPage,
            ratioY,
            centerFracX,
            atTop: container.scrollTop <= 8,
          };
        }
      }

      isProgrammaticScrollRef.current = true;
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
        programmaticTimerRef.current = null;
      }

      zoomAnimRef.current = {
        startScale: visualScaleRef.current,
        targetScale: clamped,
        startTime: performance.now(),
        duration: options?.durationMs ?? 150,
      };

      if (zoomRafRef.current !== null) return;

      const step = (now: number) => {
        const anim = zoomAnimRef.current;
        if (!anim) {
          zoomRafRef.current = null;
          return;
        }

        const elapsed = now - anim.startTime;
        const progress = anim.duration > 0 ? Math.min(1, elapsed / anim.duration) : 1;
        // Smooth ease-out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        const nextVisual = anim.startScale + (anim.targetScale - anim.startScale) * eased;

        visualScaleRef.current = nextVisual;
        if (pagesListRef.current) {
          pagesListRef.current.style.setProperty('--pdf-zoom', nextVisual.toFixed(4));
        }

        const anchor = zoomAnchorRef.current;
        const container = containerRef.current;
        if (anchor && container) {
          const anchorEl = document.getElementById(`pdf-page-${anchor.page}`);
          if (anchorEl) {
            if (anchor.atTop && anchor.page === 1) {
              container.scrollTop = 0;
            } else {
              const cRect = container.getBoundingClientRect();
              const eRect = anchorEl.getBoundingClientRect();
              const targetTop =
                container.scrollTop +
                (eRect.top - cRect.top) +
                anchor.ratioY * eRect.height -
                cRect.height * 0.35;
              container.scrollTop = Math.max(0, targetTop);
            }

            if (container.scrollWidth > container.clientWidth) {
              container.scrollLeft = Math.max(
                0,
                anchor.centerFracX * container.scrollWidth - container.clientWidth / 2
              );
            } else {
              container.scrollLeft = 0;
            }
          }
        }

        if (progress < 1) {
          zoomRafRef.current = window.requestAnimationFrame(step);
        } else {
          zoomRafRef.current = null;
          const settled = anim.targetScale;
          animEndCommit(settled);
        }
      };

      const animEndCommit = (settled: number) => {
        zoomAnimRef.current = null;
        zoomAnchorRef.current = null;
        visualScaleRef.current = settled;
        if (pagesListRef.current) {
          pagesListRef.current.style.setProperty('--pdf-zoom', String(settled));
        }

        zoomCommitTimerRef.current = window.setTimeout(() => {
          zoomCommitTimerRef.current = null;
          committedScaleRef.current = targetScaleRef.current;
          setScale(targetScaleRef.current);
          programmaticTimerRef.current = window.setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 80);
        }, 50);
      };

      zoomRafRef.current = window.requestAnimationFrame(step);
    },
    []
  );

  // Cleanup pending animation frames & timers on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) window.cancelAnimationFrame(rafIdRef.current);
      if (zoomRafRef.current !== null) window.cancelAnimationFrame(zoomRafRef.current);
      if (zoomCommitTimerRef.current !== null) window.clearTimeout(zoomCommitTimerRef.current);
      if (programmaticTimerRef.current !== null) window.clearTimeout(programmaticTimerRef.current);
    };
  }, []);

  // Load PDF Document
  useEffect(() => {
    let isCancelled = false;
    let loadedDoc: any = null;
    setIsLoading(true);
    restoredBookIdRef.current = null;

    const loadPdf = async () => {
      try {
        const fileData = await resolveBookFileData(book);
        if (isCancelled) return;

        const loadingTask = pdfjsLib.getDocument({
          data: fileData.slice(0),
          cMapUrl: './cmaps/',
          cMapPacked: true,
          standardFontDataUrl: './standard_fonts/',
        });

        const doc = await loadingTask.promise;
        if (isCancelled) {
          doc.destroy?.().catch(() => {});
          return;
        }
        loadedDoc = doc;

        setPdfDoc(doc);
        setTotalPages(doc.numPages);
        totalPagesRef.current = doc.numPages;

        // Compute baseline dimensions and initial scale from page 1 before rendering pages
        try {
          const firstPage = await doc.getPage(1);
          const view = firstPage.view || [0, 0, 612, 792];
          const w = Math.abs(view[2] - view[0]) || 612;
          const h = Math.abs(view[3] - view[1]) || 792;
          if (!isCancelled) {
            const optimal = computeOptimalScale(w);
            const savedBookZoom =
              typeof book.zoomScale === 'number' && book.zoomScale >= 0.5 && book.zoomScale <= 3.0
                ? +book.zoomScale.toFixed(2)
                : null;
            const initialScale = savedBookZoom ?? optimal;

            setDefaultWidth(w);
            setDefaultHeight(h);
            fitScaleRef.current = optimal;
            visualScaleRef.current = initialScale;
            targetScaleRef.current = initialScale;
            committedScaleRef.current = initialScale;
            setScale(initialScale);
            onZoomChangeRef.current?.(initialScale, optimal);
          }
        } catch (e) {}

        const startPage =
          book.currentPage && book.currentPage >= 1 && book.currentPage <= doc.numPages
            ? book.currentPage
            : 1;
        initialStartPageRef.current = startPage;
        currentPageRef.current = startPage;
        setCurrentPage(startPage);

        // Fetch outline/bookmarks and resolve page number ranges
        try {
          const outline = await doc.getOutline();
          if (outline && !isCancelled && onOutlineLoaded) {
            const resolveOutlinePage = async (dest: any): Promise<number | undefined> => {
              try {
                let resolvedDest = dest;
                if (typeof dest === 'string') {
                  resolvedDest = await doc.getDestination(dest);
                }
                if (Array.isArray(resolvedDest) && resolvedDest[0] !== undefined) {
                  if (typeof resolvedDest[0] === 'number') {
                    return resolvedDest[0] + 1;
                  }
                  const pageIndex = await doc.getPageIndex(resolvedDest[0]);
                  return pageIndex + 1;
                }
              } catch {
                // Ignore unresolvable or external URL destinations
              }
              return undefined;
            };

            const enrichOutline = async (nodes: any[]): Promise<TocItemWithRange[]> => {
              return Promise.all(
                nodes.map(async (node) => {
                  const startPage = await resolveOutlinePage(node.dest);
                  // pdfjs-dist getOutline() nests child chapters/topics under `items` (EPUB uses `subitems`)
                  const rawChildren = Array.isArray(node.items)
                    ? node.items
                    : Array.isArray(node.subitems)
                    ? node.subitems
                    : undefined;
                  const subitems =
                    rawChildren && rawChildren.length > 0
                      ? await enrichOutline(rawChildren)
                      : undefined;
                  const { items: _rawItems, ...rest } = node;
                  return {
                    ...rest,
                    startPage,
                    pageNumber: startPage,
                    ...(subitems ? { subitems } : {}),
                  };
                })
              );
            };

            const enriched = await enrichOutline(outline);
            if (!isCancelled) {
              onOutlineLoaded(assignTocPageRanges(enriched, doc.numPages));
            }
          }
        } catch (e) {
          console.warn('No outline found in PDF:', e);
        }

        setIsLoading(false);
      } catch (err) {
        console.error('Failed to load PDF doc:', err);
        setIsLoading(false);
      }
    };

    loadPdf();

    return () => {
      isCancelled = true;
      loadedDoc?.destroy?.().catch?.(() => {});
    };
  }, [book.id]);

  // Binary-search container geometry to find the dominant page visible right now
  const computeVisiblePage = useCallback((): number => {
    const container = containerRef.current;
    const listEl = pagesListRef.current;
    if (!container || !listEl || listEl.children.length === 0) {
      return currentPageRef.current;
    }

    const count = listEl.children.length;
    const scrollTop = container.scrollTop;

    if (scrollTop <= 8) return 1;
    if (scrollTop + container.clientHeight >= container.scrollHeight - 8) {
      return count;
    }

    const cRect = container.getBoundingClientRect();

    // Binary search first page whose bottom enters the viewport
    let lo = 0;
    let hi = count - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const rect = listEl.children[mid].getBoundingClientRect();
      if (rect.bottom <= cRect.top) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }

    // Choose the page with maximum visible height; break exact ties toward upper focal line
    const focalY = cRect.top + cRect.height * 0.4;
    let bestPage = lo + 1;
    let maxOverlap = -1;
    let bestDist = Infinity;

    for (let i = lo; i < count; i++) {
      const rect = listEl.children[i].getBoundingClientRect();
      if (rect.top >= cRect.bottom) break;

      const visibleTop = Math.max(rect.top, cRect.top);
      const visibleBottom = Math.min(rect.bottom, cRect.bottom);
      const overlap = Math.max(0, visibleBottom - visibleTop);
      const dist = Math.abs((rect.top + rect.bottom) / 2 - focalY);

      if (
        overlap > maxOverlap + 1 ||
        (Math.abs(overlap - maxOverlap) <= 1 && dist < bestDist)
      ) {
        maxOverlap = overlap;
        bestDist = dist;
        bestPage = i + 1;
      }
    }

    return bestPage;
  }, []);

  const syncVisiblePage = useCallback(() => {
    const total = totalPagesRef.current;
    if (total <= 0) return;

    const visiblePage = computeVisiblePage();
    if (visiblePage !== currentPageRef.current) {
      currentPageRef.current = visiblePage;
      setCurrentPage(visiblePage);
      const pct = Math.round((visiblePage / total) * 100);
      onProgressChangeRef.current(visiblePage, total, pct);
    }
  }, [computeVisiblePage]);

  // Programmatic instant jump to an exact page number (slider, TOC, arrows, initial restore)
  const scrollToPage = useCallback((pageNum: number) => {
    const container = containerRef.current;
    const total = Math.max(1, totalPagesRef.current);
    const targetPage = Math.max(1, Math.min(total, pageNum));
    const el = document.getElementById(`pdf-page-${targetPage}`);
    if (!container || !el) return;

    isProgrammaticScrollRef.current = true;
    if (programmaticTimerRef.current !== null) {
      window.clearTimeout(programmaticTimerRef.current);
    }

    if (targetPage <= 1) {
      container.scrollTop = 0;
    } else {
      const cRect = container.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      const targetTop = container.scrollTop + (eRect.top - cRect.top) - 88;
      container.scrollTop = Math.max(0, targetTop);
    }

    currentPageRef.current = targetPage;
    setCurrentPage(targetPage);

    programmaticTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 120);
  }, []);

  // Restore initial saved page & CSS zoom variable (once per loaded book after layout settles)
  useEffect(() => {
    if (isLoading || restoredBookIdRef.current === book.id) return;
    restoredBookIdRef.current = book.id;

    if (pagesListRef.current) {
      pagesListRef.current.style.setProperty('--pdf-zoom', String(committedScaleRef.current));
    }

    let innerRaf = 0;
    const outerRaf = window.requestAnimationFrame(() => {
      innerRaf = window.requestAnimationFrame(() => {
        const startPage = initialStartPageRef.current;
        const total = Math.max(1, totalPagesRef.current);
        if (startPage > 1 && startPage <= total) {
          scrollToPage(startPage);
          const pct = Math.round((startPage / total) * 100);
          onProgressChangeRef.current(startPage, total, pct);
        } else {
          if (containerRef.current) containerRef.current.scrollTop = 0;
          currentPageRef.current = 1;
          setCurrentPage(1);
          const pct = Math.round((1 / total) * 100);
          onProgressChangeRef.current(1, total, pct);
        }
      });
    });

    return () => {
      window.cancelAnimationFrame(outerRaf);
      if (innerRaf) window.cancelAnimationFrame(innerRaf);
    };
  }, [isLoading, book.id, scrollToPage]);

  // Handle external jump requests (bottom slider, prev/next buttons, table of contents)
  useEffect(() => {
    if (!isLoading && jumpToPage && jumpToPage >= 1 && jumpToPage <= totalPages) {
      scrollToPage(jumpToPage);
    }
  }, [isLoading, jumpToPage, totalPages, scrollToPage]);

  // Throttled scroll listener for accurate real-time page tracking
  const handleScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current || rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      if (isProgrammaticScrollRef.current) return;
      syncVisiblePage();
    });
  }, [syncVisiblePage]);

  // Handle zoom button triggers from bottom dock
  useEffect(() => {
    if (!zoomAction || isLoading) return;
    if (zoomAction.type === 'in') {
      animateScaleTo(targetScaleRef.current + 0.15, { persist: true });
    } else if (zoomAction.type === 'out') {
      animateScaleTo(targetScaleRef.current - 0.15, { persist: true });
    } else if (zoomAction.type === 'reset') {
      const freshFit = computeOptimalScale(defaultWidth);
      fitScaleRef.current = freshFit;
      animateScaleTo(freshFit, { persist: false });
    }
  }, [zoomAction, isLoading, defaultWidth, animateScaleTo, computeOptimalScale]);

  // Keep page readout & fit-width baseline accurate when viewport resizes
  useEffect(() => {
    const container = containerRef.current;
    if (!container || isLoading) return;

    const resizeObserver = new ResizeObserver(() => {
      const freshFit = computeOptimalScale(defaultWidth);
      if (freshFit !== fitScaleRef.current) {
        fitScaleRef.current = freshFit;
        onZoomChangeRef.current?.(targetScaleRef.current, freshFit);
      }
      if (!isProgrammaticScrollRef.current) {
        syncVisiblePage();
      }
    });
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [isLoading, defaultWidth, computeOptimalScale, syncVisiblePage]);

  // Keyboard navigation & zoom shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) {
        const textLayerEl = document.querySelector(`#pdf-page-${currentPageRef.current} .textLayer`);
        if (textLayerEl) {
          e.preventDefault();
          const range = document.createRange();
          range.selectNodeContents(textLayerEl);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
          document.dispatchEvent(new Event('hadu:selection-updated'));
        }
        return;
      }
      if (e.key === '+' || e.key === '=') {
        animateScaleTo(targetScaleRef.current + 0.15, { persist: true });
      } else if (e.key === '-') {
        animateScaleTo(targetScaleRef.current - 0.15, { persist: true });
      } else if (e.key === '0' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        const freshFit = computeOptimalScale(defaultWidth);
        fitScaleRef.current = freshFit;
        animateScaleTo(freshFit, { persist: false });
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        const prev = Math.max(1, currentPageRef.current - 1);
        scrollToPage(prev);
        const total = Math.max(1, totalPagesRef.current);
        onProgressChangeRef.current(prev, total, Math.round((prev / total) * 100));
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        const total = Math.max(1, totalPagesRef.current);
        const next = Math.min(total, currentPageRef.current + 1);
        scrollToPage(next);
        onProgressChangeRef.current(next, total, Math.round((next / total) * 100));
      } else if (e.key === 'r' || e.key === 'R') {
        const step = e.shiftKey ? 270 : 90;
        const nextRot = (activeRotationRef.current + step) % 360;
        if (onRotationChangeRef.current) {
          onRotationChangeRef.current(nextRot);
        } else {
          setInternalRotation(nextRot);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [defaultWidth, computeOptimalScale, scrollToPage, animateScaleTo]);

  // Pinch / Ctrl + Wheel Zoom (non-passive native listener so browser zoom is prevented)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.12 : -0.12;
        animateScaleTo(targetScaleRef.current + delta, { persist: true, durationMs: 80 });
      }
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, [animateScaleTo]);

  // Theme styling for PDF canvas
  const getCanvasFilter = () => {
    if (settings.theme === 'dark') {
      return 'invert(0.92) hue-rotate(180deg) brightness(0.95) contrast(0.95)';
    }
    if (settings.theme === 'amoled') {
      return 'invert(1) hue-rotate(180deg) contrast(1.1)';
    }
    if (settings.theme === 'sepia') {
      return 'sepia(0.55) contrast(0.95) brightness(0.98)';
    }
    if (settings.theme === 'sage') {
      return 'sepia(0.25) hue-rotate(50deg) brightness(0.97) contrast(0.96)';
    }
    return 'none';
  };

  const isDarkPdfTheme = settings.theme === 'dark' || settings.theme === 'amoled';

  return (
    <div 
      ref={containerRef}
      onScroll={handleScroll}
      style={{ overflowAnchor: 'none' }}
      className="relative w-full h-full bg-black overflow-auto select-text pt-32 pb-32 px-2 sm:px-6"
    >
      {isLoading ? (
        <div className="min-h-full flex flex-col items-center justify-center p-20 text-slate-400">
          <div className="w-9 h-9 border-3 border-ribbon-400 border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs font-medium">Opening PDF document...</p>
        </div>
      ) : (
        <div ref={pagesListRef} className="min-w-full w-max flex flex-col items-center mx-auto">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
            <PdfPageItem
              key={pageNum}
              pdfDoc={pdfDoc}
              pageNum={pageNum}
              scale={scale}
              rotation={activeRotation}
              themeFilter={getCanvasFilter()}
              isDarkTheme={isDarkPdfTheme}
              defaultWidth={defaultWidth}
              defaultHeight={defaultHeight}
              initialNearViewport={Math.abs(pageNum - initialStartPageRef.current) <= 2}
              scrollContainerRef={containerRef}
              onPageTextExtracted={stablePageTextExtracted}
              isCurrentPage={currentPage === pageNum}
            />
          ))}
        </div>
      )}
    </div>
  );
};
