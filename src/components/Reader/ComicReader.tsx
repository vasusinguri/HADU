import React, { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Book, ReaderSettings } from '../../types/book';
import { resolveBookFileData } from '../../db/database';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2, Loader2 } from 'lucide-react';

interface ComicReaderProps {
  book: Book;
  settings: ReaderSettings;
  onProgressChange: (page: number, total: number, percentage: number) => void;
}

export const ComicReader: React.FC<ComicReaderProps> = ({
  book,
  onProgressChange
}) => {
  const [images, setImages] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(book.currentPage || 1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [scale, setScale] = useState<number>(1.0);

  useEffect(() => {
    let isCancelled = false;
    const blobUrls: string[] = [];

    const loadCbz = async () => {
      try {
        setIsLoading(true);
        const fileData = await resolveBookFileData(book);
        if (isCancelled) return;
        const zip = new JSZip();
        const loadedZip = await zip.loadAsync(fileData);

        const imageFiles: { name: string; file: JSZip.JSZipObject }[] = [];
        loadedZip.forEach((relativePath, file) => {
          if (!file.dir && /\.(jpe?g|png|webp|gif)$/i.test(relativePath)) {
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

  useEffect(() => {
    if (images.length > 0) {
      const pct = Math.round((currentPage / images.length) * 100);
      onProgressChange(currentPage, images.length, pct);
    }
  }, [currentPage, images.length, onProgressChange]);

  const nextPage = () => {
    if (currentPage < images.length) setCurrentPage(p => p + 1);
  };

  const prevPage = () => {
    if (currentPage > 1) setCurrentPage(p => p - 1);
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-auto p-4 select-none">
      {isLoading ? (
        <div className="flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-ribbon-600 dark:text-ribbon-400 animate-spin mb-3" />
          <p className="text-sm text-vellum-600 dark:text-espresso-300">Unpacking comic images...</p>
        </div>
      ) : images.length > 0 ? (
        <div className="flex flex-col items-center max-w-full">
          {/* Controls Bar */}
          <div className="sticky top-2 z-10 flex items-center gap-2 px-3 py-1.5 rounded-full bg-vellum-50/90 dark:bg-espresso-850/90 backdrop-blur shadow border border-vellum-300 dark:border-espresso-700 text-xs mb-4">
            <button onClick={prevPage} disabled={currentPage <= 1} className="p-1 disabled:opacity-30">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono">{currentPage} / {images.length}</span>
            <button onClick={nextPage} disabled={currentPage >= images.length} className="p-1 disabled:opacity-30">
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="w-px h-3 bg-vellum-300 dark:bg-espresso-700 mx-1" />
            <button onClick={() => setScale(s => Math.max(0.6, s - 0.2))} className="p-1">
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono">{Math.round(scale * 100)}%</span>
            <button onClick={() => setScale(s => Math.min(2.5, s + 0.2))} className="p-1">
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => setScale(1.0)} className="p-1">
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <img
            src={images[currentPage - 1]}
            alt={`Page ${currentPage}`}
            style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
            className="rounded shadow-2xl max-h-[82vh] object-contain transition-transform duration-150"
          />
        </div>
      ) : (
        <p className="text-slate-400">No images found in comic archive.</p>
      )}
    </div>
  );
};

