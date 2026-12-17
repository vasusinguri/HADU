import React, { useState, useEffect } from 'react';
import { UploadCloud, BookOpen, Sparkles } from 'lucide-react';
import { parseUploadedFile } from '../utils/fileParser';
import { saveBook } from '../db/database';
import { useToast } from '../context/ToastContext';

interface GlobalDropzoneProps {
  onBooksImported: () => void;
}

export const GlobalDropzone: React.FC<GlobalDropzoneProps> = ({ onBooksImported }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);
  const { showToast } = useToast();

  useEffect(() => {
    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      setDragCounter(prev => prev + 1);
      if (e.dataTransfer && e.dataTransfer.types.includes('Files')) {
        setIsDragging(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      setDragCounter(prev => {
        const next = prev - 1;
        if (next <= 0) {
          setIsDragging(false);
          return 0;
        }
        return next;
      });
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      setDragCounter(0);

      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const files = Array.from(e.dataTransfer.files);
        setIsProcessing(true);
        let imported = 0;

        for (const file of files) {
          try {
            const book = await parseUploadedFile(file);
            await saveBook(book);
            imported++;
          } catch (err: any) {
            console.error('Drop import error:', err);
            showToast(`Could not import "${file.name}"`, 'error');
          }
        }

        setIsProcessing(false);
        if (imported > 0) {
          showToast(`Imported ${imported} book${imported > 1 ? 's' : ''} to your library! 📚`, 'success');
          onBooksImported();
        }
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, [onBooksImported, showToast]);

  if (!isDragging && !isProcessing) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/75 backdrop-blur-md animate-fade-in pointer-events-none">
      <div className="w-full max-w-lg p-10 rounded-3xl border-3 border-dashed border-ribbon-400 bg-espresso-850/90 text-espresso-50 flex flex-col items-center justify-center text-center shadow-2xl">
        <div className="w-20 h-20 rounded-3xl bg-ribbon-400/20 flex items-center justify-center mb-5 border border-ribbon-400/50 animate-pulse">
          {isProcessing ? (
            <div className="w-10 h-10 border-3 border-ribbon-300 border-t-transparent rounded-full animate-spin" />
          ) : (
            <UploadCloud className="w-10 h-10 text-ribbon-300" />
          )}
        </div>

        <h3 className="text-xl font-bold tracking-tight mb-1">
          {isProcessing ? 'Importing your books...' : 'Drop books to add to HADU'}
        </h3>
        <p className="text-xs text-espresso-200 max-w-sm mb-4 leading-relaxed">
          Supports EPUB, PDF, Text, Markdown, and Comic archives (CBZ). Automatically saved locally to your device.
        </p>

        <div className="flex gap-2">
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/20 uppercase tracking-wider">
            EPUB
          </span>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/20 uppercase tracking-wider">
            PDF
          </span>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/20 uppercase tracking-wider">
            TXT / MD
          </span>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/20 uppercase tracking-wider">
            CBZ
          </span>
        </div>
      </div>
    </div>
  );
};

