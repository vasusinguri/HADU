import React, { useEffect } from 'react';
import { X, Keyboard, ArrowLeft, ArrowRight, ZoomIn, Maximize } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  isOpen,
  onClose
}) => {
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

  if (!isOpen) return null;

  const shortcuts = [
    {
      keys: ['→', 'Space', 'PgDn'],
      description: 'Turn to next page / scroll down',
      icon: <ArrowRight className="w-4 h-4 text-ribbon-600 dark:text-ribbon-400" />
    },
    {
      keys: ['←', 'PgUp'],
      description: 'Turn to previous page / scroll up',
      icon: <ArrowLeft className="w-4 h-4 text-ribbon-600 dark:text-ribbon-400" />
    },
    {
      keys: ['+ / -', 'Ctrl+0'],
      description: 'Zoom in, out, or reset zoom (PDF & CBZ)',
      icon: <ZoomIn className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
    },
    {
      keys: ['R'],
      description: 'Rotate page 90° clockwise (Shift+R reverse)',
      icon: <Keyboard className="w-4 h-4 text-amber-600 dark:text-amber-400" />
    },
    {
      keys: ['F11'],
      description: 'Toggle distraction-free fullscreen',
      icon: <Maximize className="w-4 h-4 text-amber-600 dark:text-amber-400" />
    },
    {
      keys: ['Touch Left/Right'],
      description: 'Tap screen edges on phone or tablet to flip',
      icon: <Keyboard className="w-4 h-4 text-ribbon-500 dark:text-ribbon-300" />
    },
    {
      keys: ['Esc'],
      description: 'Exit reader, close modals or close drawer',
      icon: <X className="w-4 h-4 text-rose-600 dark:text-rose-400" />
    }
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-vellum-900/25 dark:bg-black/45 backdrop-blur-sm animate-fade-in"
    >
      <div 
        className="w-full max-w-md hadu-glass rounded-3xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-vellum-200 dark:border-espresso-700">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-ribbon-600 dark:text-ribbon-400" />
            <h3 className="font-bold text-base text-vellum-900 dark:text-espresso-50">
              Keyboard & Gesture Shortcuts
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-vellum-500 hover:text-vellum-800 dark:text-espresso-400 dark:hover:text-espresso-100 hover:bg-vellum-200 dark:hover:bg-espresso-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          {shortcuts.map((sc, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-3 rounded-xl bg-vellum-100 dark:bg-espresso-800/60 border border-vellum-200 dark:border-espresso-700"
            >
              <div className="flex items-center gap-3">
                <div className="p-1.5 rounded-lg bg-vellum-50 dark:bg-espresso-800 shadow-sm border border-vellum-300 dark:border-espresso-700">
                  {sc.icon}
                </div>
                <span className="text-xs text-vellum-800 dark:text-espresso-100 font-medium">
                  {sc.description}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {sc.keys.map((k, j) => (
                  <kbd
                    key={j}
                    className="px-2 py-1 text-[11px] font-mono font-bold bg-vellum-50 dark:bg-espresso-800 border border-vellum-300 dark:border-espresso-700 rounded-md shadow-sm text-vellum-800 dark:text-espresso-100"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 bg-vellum-100/60 dark:bg-white/5 border-t border-vellum-200/80 dark:border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 hadu-pill-active hover:opacity-95 rounded-xl text-xs transition-all active:scale-95"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};

