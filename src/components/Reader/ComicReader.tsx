import React, { useEffect, useState, useRef, useCallback } from 'react';
import JSZip from 'jszip';
import { Book, ReaderSettings } from '../../types/book';
import { resolveBookFileData } from '../../db/database';
import { Loader2 } from 'lucide-react';

interface ComicReaderProps {
  book: Book;
  settings: ReaderSettings;
  rotation?: number;
  onRotationChange?: (rotation: number) => void;
  jumpToPage?: number | null;
  zoomAction?: { type: 'in' | 'out' | 'reset'; id: number } | null;
  onZoomChange?: (scale: number, fitScale: number) => void;
  onPersistZoom?: (zoomScale: number | undefined) => void;
  onProgressChange: (page: number, total: number, percentage: number) => void;
}

const MIN_COMIC_ZOOM = 0.5;
const MAX_COMIC_ZOOM = 3.0;
const clampZoom = (z: number) => +Math.max(MIN_COMIC_ZOOM, Math.min(MAX_COMIC_ZOOM, z)).toFixed(2);

export const ComicReader: React.FC<ComicReaderProps> = ({
  book,
  settings,
  rotation = 0,
  onRotationChange,
  jumpToPage,
  zoomAction,
  onZoomChange,
  onPersistZoom,
  onProgressChange
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [images, setImages] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(Math.max(1, book.currentPage || 1));
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [scale, setScale] = useState<number>(() =>
    typeof book.zoomScale === 'number' && book.zoomScale >= MIN_COMIC_ZOOM && book.zoomScale <= MAX_COMIC_ZOOM
      ? clampZoom(book.zoomScale)
      : 1.0
  );

  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const currentPageRef = useRef(currentPage);
  currentPageRef.current = currentPage;
  const totalPagesRef = useRef(images.length);
  totalPagesRef.current = images.length;
  const rotationRef = useRef(rotation);
  rotationRef.current = rotation;
  const onProgressChangeRef = useRef(onProgressChange);
  onProgressChangeRef.current = onProgressChange;
  const onZoomChangeRef = useRef(onZoomChange);
  onZoomChangeRef.current = onZoomChange;
  const onPersistZoomRef = useRef(onPersistZoom);
  onPersistZoomRef.current = onPersistZoom;
  const onRotationChangeRef = useRef(onRotationChange);
  onRotationChangeRef.current = onRotationChange;

  const updateScale = useCallback((next: number, persist: boolean) => {
    const clamped = clampZoom(next);
    scaleRef.current = clamped;
    setScale(clamped);
    onZoomChangeRef.current?.(clamped, 1.0);
    if (persist) {
      onPersistZoomRef.current?.(Math.abs(clamped - 1.0) < 0.02 ? undefined : clamped);
    } else {
      onPersistZoomRef.current?.(undefined);
    }
  }, []);

  useEffect(() => {
    let isCancelled = false;
    const blobUrls: string[] = [];

    const initialZoom =
      typeof book.zoomScale === 'number' && book.zoomScale >= MIN_COMIC_ZOOM && book.zoomScale <= MAX_COMIC_ZOOM
        ? clampZoom(book.zoomScale)
        : 1.0;
    scaleRef.current = initialZoom;
    setScale(initialZoom);
    onZoomChangeRef.current?.(initialZoom, 1.0);

    const loadCbz = async () => {
      try {
        setIsLoading(true);
        const fileData = await resolveBookFileData(book);
        if (isCancelled) return;
        const zip = new JSZip();
        const loadedZip = await zip.loadAsync(fileData);

        const imageFiles: { name: string; file: JSZip.JSZipObject }[] = [];
        loadedZip.forEach((relativePath, file) => {
          if (!file.dir && /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(relativePath)) {
            imageFiles.push({ name: relativePath, file });
          }
        });

        // Sort naturally
        imageFiles.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

        const loadedUrls: string[] = [];
        for (const item of imageFiles) {
          const blob = await item.file.async('blob');
          const url = URL.createObjectURL(blob);
          blobUrls.push(url);
          loadedUrls.push(url);
        }

        if (!isCancelled) {
          setImages(loadedUrls);
          const clampedStart =
            loadedUrls.length > 0
              ? Math.max(1, Math.min(loadedUrls.length, book.currentPage || 1))
              : 1;
          currentPageRef.current = clampedStart;
          setCurrentPage(clampedStart);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Failed to parse CBZ comic:', err);
        setIsLoading(false);
      }
    };

    loadCbz();

    return () => {
      isCancelled = true;
      blobUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [book.id]);

  // Report clamped progress whenever page or image count updates
  useEffect(() => {
    if (images.length > 0) {
      const clamped = Math.max(1, Math.min(images.length, currentPage));
      if (clamped !== currentPage) {
        setCurrentPage(clamped);
        return;
      }
      const pct = Math.round((clamped / images.length) * 100);
      onProgressChangeRef.current(clamped, images.length, pct);
    }
  }, [currentPage, images.length]);

  // Handle jumpToPage from ReaderContainer's floating dock slider/buttons
  useEffect(() => {
    if (!isLoading && jumpToPage && images.length > 0) {
      const clamped = Math.max(1, Math.min(images.length, jumpToPage));
      setCurrentPage(clamped);
      if (containerRef.current) {
        containerRef.current.scrollTop = 0;
      }
    }
  }, [isLoading, jumpToPage, images.length]);

  // Handle zoom button actions from ReaderContainer's floating dock
  useEffect(() => {
    if (!zoomAction || isLoading) return;
    if (zoomAction.type === 'in') {
      updateScale(scaleRef.current + 0.15, true);
    } else if (zoomAction.type === 'out') {
      updateScale(scaleRef.current - 0.15, true);
    } else if (zoomAction.type === 'reset') {
      updateScale(1.0, false);
    }
  }, [zoomAction, isLoading, updateScale]);

  // Keyboard navigation, zoom & rotation synced with ReaderContainer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const total = totalPagesRef.current;
      if (total <= 0) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        setCurrentPage((p) => Math.min(total, p + 1));
        if (containerRef.current) containerRef.current.scrollTop = 0;
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentPage((p) => Math.max(1, p - 1));
        if (containerRef.current) containerRef.current.scrollTop = 0;
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        updateScale(scaleRef.current + 0.15, true);
      } else if (e.key === '-') {
        e.preventDefault();
        updateScale(scaleRef.current - 0.15, true);
      } else if (e.key === '0' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        updateScale(1.0, false);
      } else if (e.key === 'r' || e.key === 'R') {
        const nextRot = (rotationRef.current + (e.shiftKey ? 270 : 90)) % 360;
        onRotationChangeRef.current?.(nextRot);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [updateScale]);

  // Non-passive Ctrl+Wheel zoom so Chromium doesn't also zoom the app shell
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.12 : -0.12;
        updateScale(scaleRef.current + delta, true);
      }
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, [updateScale]);

  const getBackdropClass = () => {
    switch (settings.theme) {
      case 'sepia': return 'bg-[#fbf0d9]';
      case 'sage': return 'bg-[#f0f4f1]';
      case 'dark': return 'bg-espresso-950';
      case 'amoled': return 'bg-black';
      default: return 'bg-vellum-100';
    }
  };

  const getImageFilter = () => {
    if (settings.theme === 'sepia') return 'sepia(0.18) brightness(0.98)';
    if (settings.theme === 'sage') return 'sepia(0.08) brightness(0.98)';
    return undefined;
  };

  const safeIndex = images.length > 0 ? Math.max(0, Math.min(images.length - 1, currentPage - 1)) : 0;
  const isRotatedQuarter = rotation % 180 !== 0;

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-auto select-none pt-24 pb-28 px-3 sm:px-6 ${getBackdropClass()}`}
    >
      {isLoading ? (
        <div className="min-h-full flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-ribbon-600 dark:text-ribbon-400 animate-spin mb-3" />
          <p className="text-sm text-vellum-600 dark:text-espresso-300">Unpacking comic images...</p>
        </div>
      ) : images.length > 0 ? (
        <div className="min-w-full w-max min-h-full flex items-center justify-center mx-auto">
          <img
            src={images[safeIndex]}
            alt={`Page ${safeIndex + 1}`}
            draggable={false}
            style={{
              height: `${Math.round(82 * scale)}vh`,
              width: 'auto',
              maxWidth: 'none',
              maxHeight: 'none',
              transform: rotation !== 0 ? `rotate(${rotation}deg)` : undefined,
              filter: getImageFilter(),
              margin: isRotatedQuarter ? '6rem 0' : undefined,
            }}
            className="rounded shadow-2xl object-contain transition-[height,transform,filter] duration-150 block"
          />
        </div>
      ) : (
        <div className="min-h-full flex items-center justify-center">
          <p className="text-sm text-vellum-500 dark:text-espresso-400">No images found in comic archive.</p>
        </div>
      )}
    </div>
  );
};

