import React, { useState, useRef, useEffect } from 'react';
import { X, UploadCloud, AlertCircle } from 'lucide-react';
import { parseUploadedFile } from '../utils/fileParser';
import { saveBook, getStorageBackendKind } from '../db/database';

interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBooksAdded: () => void;
}

export const AddBookModal: React.FC<AddBookModalProps> = ({
  isOpen,
  onClose,
  onBooksAdded
}) => {
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressMsg, setProgressMsg] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isProcessing, onClose]);

  if (!isOpen) return null;

  const handleFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    setErrorMessage(null);

    const fileList = Array.from(files);
    let addedCount = 0;

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      setProgressMsg(`Importing "${file.name}" (${i + 1}/${fileList.length})...`);

      try {
        const book = await parseUploadedFile(file);
        await saveBook(book);
        addedCount++;
      } catch (err: any) {
        console.error('Failed to import file:', file.name, err);
        setErrorMessage(`Error importing ${file.name}: ${err?.message || 'Unsupported format'}`);
      }
    }

    setIsProcessing(false);
    setProgressMsg('');
    if (addedCount > 0) {
      onBooksAdded();
      onClose();
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      onClick={() => !isProcessing && onClose()}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-vellum-900/25 dark:bg-black/45 backdrop-blur-sm animate-fade-in"
    >
      <div 
        className="w-full max-w-lg hadu-glass rounded-3xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-vellum-200 dark:border-espresso-700">
          <div>
            <h3 className="font-bold text-base text-vellum-900 dark:text-espresso-50">
              Add Books to Library
            </h3>
            <p className="text-xs text-vellum-600 dark:text-espresso-300">
              {getStorageBackendKind() === 'desktop-fs'
                ? 'Files are stored privately on your device inside your HADU library folder.'
                : 'Files are stored privately on this device in your browser (IndexedDB).'}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isProcessing}
            className="p-1 rounded-full text-vellum-500 hover:text-vellum-800 dark:text-espresso-400 dark:hover:text-espresso-100 hover:bg-vellum-200 dark:hover:bg-espresso-800 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {errorMessage && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Drag & Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-ribbon-600 dark:border-ribbon-400 bg-ribbon-100/70 dark:bg-ribbon-400/15 scale-101'
                : 'border-vellum-300 dark:border-espresso-700 hover:border-ribbon-600 dark:hover:border-ribbon-400 hover:bg-vellum-100 dark:hover:bg-espresso-800/60'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".pdf,.epub,.txt,.md,.cbz"
              className="hidden"
              onChange={(e) => e.target.files && handleFiles(e.target.files)}
            />

            <div className="w-14 h-14 rounded-2xl bg-ribbon-100 dark:bg-ribbon-400/15 text-ribbon-700 dark:text-ribbon-400 border border-ribbon-200 dark:border-ribbon-400/30 flex items-center justify-center mb-3 shadow-inner">
              <UploadCloud className="w-7 h-7" />
            </div>

            <p className="text-sm font-semibold text-vellum-900 dark:text-espresso-100 mb-1">
              Drag & Drop your books here
            </p>
            <p className="text-xs text-vellum-600 dark:text-espresso-300 mb-4">
              or click to browse your computer
            </p>

            {/* Supported Formats Badges */}
            <div className="flex flex-wrap justify-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400">
                EPUB
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-400">
                PDF
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-400">
                TXT
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-400">
                MARKDOWN (.md)
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400">
                CBZ COMIC
              </span>
            </div>
          </div>

          {/* Processing status */}
          {isProcessing && (
            <div className="flex items-center gap-3 p-3.5 bg-ribbon-100 dark:bg-ribbon-400/15 rounded-xl border border-ribbon-300 dark:border-ribbon-400/30">
              <div className="w-5 h-5 border-2 border-ribbon-600 dark:border-ribbon-400 border-t-transparent rounded-full animate-spin shrink-0" />
              <p className="text-xs text-ribbon-800 dark:text-ribbon-300 font-medium">
                {progressMsg}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

