import React, { useEffect } from 'react';
import { ReaderSettings, ReaderTheme, FontFamily } from '../../types/book';
import { X, Sun, Moon, Coffee, Sparkles, Type, BookOpen, Scroll, Leaf, Check } from 'lucide-react';

interface ReaderSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ReaderSettings;
  onUpdateSettings: (newSettings: Partial<ReaderSettings>) => void;
  isPdf?: boolean;
}

export const ReaderSettingsModal: React.FC<ReaderSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  isPdf = false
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

  const themes: { id: ReaderTheme; label: string; icon: React.ReactNode; bg: string; text: string; border: string }[] = [
    { id: 'light', label: 'Light', icon: <Sun className="w-4 h-4" />, bg: 'bg-[#FFFDF9]', text: 'text-[#1C1917]', border: 'border-[#E2DACB]' },
    { id: 'sepia', label: 'Sepia', icon: <Coffee className="w-4 h-4" />, bg: 'bg-[#fbf0d9]', text: 'text-[#5f4b32]', border: 'border-[#ede0d0]' },
    { id: 'sage', label: 'Sage', icon: <Leaf className="w-4 h-4" />, bg: 'bg-[#f0f4f1]', text: 'text-[#1c2826]', border: 'border-[#dde5e0]' },
    { id: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" />, bg: 'bg-[#161518]', text: 'text-[#EAE5DC]', border: 'border-white/15' },
    { id: 'amoled', label: 'OLED', icon: <Sparkles className="w-4 h-4" />, bg: 'bg-black', text: 'text-white', border: 'border-white/15' },
  ];

  const fonts: { id: FontFamily; label: string; fontClass: string; title?: string }[] = [
    { id: 'serif', label: 'Serif (Merriweather)', fontClass: 'font-serif' },
    { id: 'sans', label: 'Sans (Inter)', fontClass: 'font-sans' },
    { id: 'mono', label: 'Mono (Code)', fontClass: 'font-mono' },
    {
      id: 'dyslexic',
      label: 'OpenDyslexic (System)',
      fontClass: 'font-dyslexic',
      title: 'Uses OpenDyslexic if installed on your device, otherwise sans-serif fallback.'
    },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-vellum-900/25 dark:bg-black/45 backdrop-blur-sm animate-fade-in"
    >
      <div 
        className="w-full max-w-md hadu-glass rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-vellum-200/80 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Type className="w-5 h-5 text-ribbon-600 dark:text-ribbon-400" />
            <h3 className="font-bold text-vellum-900 dark:text-espresso-50">Reading Preferences</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-vellum-500 hover:text-vellum-800 dark:text-espresso-400 dark:hover:text-espresso-100 hover:bg-vellum-200 dark:hover:bg-espresso-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Theme selection */}
          <div>
            <label className="block text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider mb-2.5">
              Theme & Background
            </label>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`relative flex flex-col items-center justify-center p-2 sm:p-2.5 rounded-xl border-2 transition-all ${t.bg} ${t.text} ${
                    settings.theme === t.id
                      ? 'border-ribbon-600 dark:border-ribbon-400 ring-2 ring-ribbon-600 dark:ring-ribbon-400 ring-offset-2 ring-offset-vellum-50 dark:ring-offset-espresso-850 shadow-[0_0_14px_rgba(245,158,11,0.45)] scale-102'
                      : `${t.border} opacity-80 hover:opacity-100 hover:scale-101`
                  }`}
                >
                  {settings.theme === t.id && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-ribbon-600 dark:bg-ribbon-400 text-white dark:text-espresso-950 flex items-center justify-center shadow">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                  {t.icon}
                  <span className="text-xs font-medium mt-1.5">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {!isPdf && (
            <>
              {/* Font Family */}
              <div>
                <label className="block text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider mb-2.5">
                  Typeface
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {fonts.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => onUpdateSettings({ fontFamily: f.id })}
                      aria-pressed={settings.fontFamily === f.id}
                      title={f.title}
                      className={`px-3 py-2.5 rounded-xl border-2 text-left text-sm transition-all active:scale-95 flex items-center justify-between gap-2 ${f.fontClass} ${
                        settings.fontFamily === f.id
                          ? 'hadu-card-selected'
                          : 'border-vellum-300/80 dark:border-white/10 hover:bg-vellum-900/5 dark:hover:bg-white/10 text-vellum-900 dark:text-espresso-100'
                      }`}
                    >
                      <span className="truncate">{f.label}</span>
                      {settings.fontFamily === f.id && (
                        <span className="w-4 h-4 rounded-full bg-ribbon-600 dark:bg-ribbon-400 text-white dark:text-espresso-950 flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Size */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider">
                    Font Size
                  </label>
                  <span className="font-mono text-xs font-medium text-ribbon-600 dark:text-ribbon-400">
                    {settings.fontSize}px
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onUpdateSettings({ fontSize: Math.max(12, settings.fontSize - 1) })}
                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-vellum-300 dark:border-espresso-700 text-sm font-semibold text-vellum-800 dark:text-espresso-100 hover:bg-vellum-200 dark:hover:bg-espresso-800"
                  >
                    A-
                  </button>
                  <input
                    type="range"
                    min={12}
                    max={36}
                    value={settings.fontSize}
                    onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
                    className="flex-1 h-2 bg-vellum-300 dark:bg-espresso-700 rounded-lg appearance-none cursor-pointer accent-ribbon-600 dark:accent-ribbon-400"
                  />
                  <button
                    onClick={() => onUpdateSettings({ fontSize: Math.min(36, settings.fontSize + 1) })}
                    className="w-8 h-8 flex items-center justify-center rounded-lg border border-vellum-300 dark:border-espresso-700 text-sm font-semibold text-vellum-800 dark:text-espresso-100 hover:bg-vellum-200 dark:hover:bg-espresso-800"
                  >
                    A+
                  </button>
                </div>
              </div>

              {/* Line Height & Margins */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider">
                      Line Spacing
                    </label>
                    <span className="font-mono text-xs text-ribbon-600 dark:text-ribbon-400">
                      {settings.lineHeight}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.2}
                    max={2.4}
                    step={0.1}
                    value={settings.lineHeight}
                    onChange={(e) => onUpdateSettings({ lineHeight: Number(e.target.value) })}
                    className="w-full h-2 bg-vellum-300 dark:bg-espresso-700 rounded-lg appearance-none cursor-pointer accent-ribbon-600 dark:accent-ribbon-400"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider">
                      Page Margin
                    </label>
                    <span className="font-mono text-xs text-ribbon-600 dark:text-ribbon-400">
                      {settings.marginHorizontal}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={16}
                    max={80}
                    step={8}
                    value={settings.marginHorizontal}
                    onChange={(e) => onUpdateSettings({ marginHorizontal: Number(e.target.value) })}
                    className="w-full h-2 bg-vellum-300 dark:bg-espresso-700 rounded-lg appearance-none cursor-pointer accent-ribbon-600 dark:accent-ribbon-400"
                  />
                </div>
              </div>
            </>
          )}

          {/* View Mode (Paginated vs Continuous Scroll) */}
          {!isPdf && (
            <div>
              <label className="block text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider mb-2.5">
                Reading Flow
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onUpdateSettings({ viewMode: 'paginated' })}
                  aria-pressed={settings.viewMode === 'paginated'}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 text-xs transition-all active:scale-95 ${
                    settings.viewMode === 'paginated'
                      ? 'hadu-card-selected'
                      : 'border-vellum-300/80 dark:border-white/10 text-vellum-900 dark:text-espresso-100 font-medium hover:bg-vellum-900/5 dark:hover:bg-white/10'
                  }`}
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Paginated</span>
                  {settings.viewMode === 'paginated' && (
                    <span className="w-4 h-4 rounded-full bg-ribbon-600 dark:bg-ribbon-400 text-white dark:text-espresso-950 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
                <button
                  onClick={() => onUpdateSettings({ viewMode: 'continuous' })}
                  aria-pressed={settings.viewMode === 'continuous'}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border-2 text-xs transition-all active:scale-95 ${
                    settings.viewMode === 'continuous'
                      ? 'hadu-card-selected'
                      : 'border-vellum-300/80 dark:border-white/10 text-vellum-900 dark:text-espresso-100 font-medium hover:bg-vellum-900/5 dark:hover:bg-white/10'
                  }`}
                >
                  <Scroll className="w-4 h-4" />
                  <span>Continuous</span>
                  {settings.viewMode === 'continuous' && (
                    <span className="w-4 h-4 rounded-full bg-ribbon-600 dark:bg-ribbon-400 text-white dark:text-espresso-950 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Brightness Dimmer */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-vellum-600 dark:text-espresso-300 uppercase tracking-wider">
                Screen Dimmer
              </label>
              <span className="font-mono text-xs text-ribbon-600 dark:text-ribbon-400">
                {Math.round(settings.brightness * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.3}
              max={1.0}
              step={0.05}
              value={settings.brightness}
              onChange={(e) => onUpdateSettings({ brightness: Number(e.target.value) })}
              className="w-full h-2 bg-vellum-300 dark:bg-espresso-700 rounded-lg appearance-none cursor-pointer accent-ribbon-600 dark:accent-ribbon-400"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-vellum-100/60 dark:bg-white/5 border-t border-vellum-200/80 dark:border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 hadu-pill-active hover:opacity-95 rounded-xl text-sm transition-all active:scale-95"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

