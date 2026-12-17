import React, { useState } from 'react';
import { 
  X, Smartphone, Monitor, Globe, Terminal, Copy, Check, Sparkles, Layers, Cpu 
} from 'lucide-react';

interface CrossPlatformGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CrossPlatformGuideModal: React.FC<CrossPlatformGuideModalProps> = ({
  isOpen,
  onClose
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [activePlatform, setActivePlatform] = useState<'capacitor' | 'tauri' | 'pwa'>('capacitor');

  if (!isOpen) return null;

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const platforms = [
    {
      id: 'capacitor' as const,
      name: 'Mobile (Capacitor)',
      subtitle: 'iOS & Android Native App',
      icon: <Smartphone className="w-4 h-4 text-emerald-500" />
    },
    {
      id: 'tauri' as const,
      name: 'Desktop (Tauri v2)',
      subtitle: 'Windows, macOS, Linux (< 10MB)',
      icon: <Monitor className="w-4 h-4 text-blue-500" />
    },
    {
      id: 'pwa' as const,
      name: 'PWA (Zero Config)',
      subtitle: 'Installable directly from Browser',
      icon: <Globe className="w-4 h-4 text-purple-500" />
    }
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-vellum-900/25 dark:bg-black/45 backdrop-blur-sm animate-fade-in"
    >
      <div 
        className="w-full max-w-2xl hadu-glass rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-vellum-200 dark:border-espresso-700">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-ribbon-600 dark:text-ribbon-400" />
            <div>
              <h3 className="font-bold text-base text-vellum-900 dark:text-espresso-50">
                Cross-Platform Architecture Guide
              </h3>
              <p className="text-xs text-vellum-600 dark:text-espresso-300">
                Why this tech stack is future-proof and ready for any platform.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-vellum-500 hover:text-vellum-800 dark:text-espresso-400 dark:hover:text-espresso-100 hover:bg-vellum-200 dark:hover:bg-espresso-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Why this stack is optimal */}
        <div className="p-6 overflow-y-auto space-y-6">
          <div className="p-4 rounded-2xl bg-ribbon-100/70 dark:bg-ribbon-400/15 border border-ribbon-300 dark:border-ribbon-400/30 text-xs space-y-2 text-vellum-900 dark:text-espresso-50">
            <div className="flex items-center gap-2 font-semibold text-ribbon-800 dark:text-ribbon-300">
              <Sparkles className="w-4 h-4" />
              <span>Future-Proof Architecture Decision</span>
            </div>
            <p>
              By building HADU with <strong>React + TypeScript + Vite + Dexie (IndexedDB)</strong>,
              the entire engine runs 100% on standard web technologies without proprietary server lock-in.
              The exact same code can be packaged into iOS, Android, Windows, Mac, or run offline in browser without rewriting a single line of business logic!
            </p>
          </div>

          {/* Platform Selector Tabs */}
          <div className="grid grid-cols-3 gap-2">
            {platforms.map(p => (
              <button
                key={p.id}
                onClick={() => setActivePlatform(p.id)}
                aria-pressed={activePlatform === p.id}
                className={`relative p-3 rounded-2xl border-2 text-left transition-all active:scale-95 ${
                  activePlatform === p.id
                    ? 'hadu-card-selected'
                    : 'border-vellum-300/80 dark:border-white/10 hover:bg-vellum-900/5 dark:hover:bg-white/10'
                }`}
              >
                {activePlatform === p.id && (
                  <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-ribbon-600 dark:bg-ribbon-400 text-white dark:text-espresso-950 flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
                <div className="flex items-center gap-1.5 mb-1 pr-5">
                  {p.icon}
                  <span className="text-xs font-bold text-vellum-900 dark:text-espresso-50">{p.name}</span>
                </div>
                <p className="text-[10px] text-vellum-600 dark:text-espresso-300 leading-tight">{p.subtitle}</p>
              </button>
            ))}
          </div>

          {/* Platform Detail View */}
          {activePlatform === 'capacitor' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-vellum-900 dark:text-espresso-50 mb-1">
                  Target: Native iOS & Android with Capacitor
                </h4>
                <p className="text-xs text-vellum-600 dark:text-espresso-300">
                  Capacitor embeds this web app into a high-performance native WebView container with full access to native camera, file system, gestures, and app store deployment.
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-vellum-800 dark:text-espresso-100">
                  Terminal Commands to convert to iOS/Android:
                </span>

                <div className="relative group bg-espresso-950 rounded-xl p-3.5 text-espresso-50 font-mono text-xs overflow-x-auto border border-espresso-700">
                  <pre className="text-emerald-400">
{`# 1. Install Capacitor
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios

# 2. Initialize Capacitor project
npx cap init HADU com.hadu.app --web-dir dist

# 3. Build web app and add Android/iOS platform
npm run build
npx cap add android
npx cap add ios

# 4. Open in Android Studio or Xcode
npx cap open android`}
                  </pre>
                  <button
                    onClick={() => copyToClipboard(`npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios\nnpx cap init HADU com.hadu.app --web-dir dist\nnpm run build\nnpx cap add android\nnpx cap open android`, 1)}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-espresso-800 hover:bg-espresso-700 text-espresso-300 hover:text-white"
                  >
                    {copiedIndex === 1 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activePlatform === 'tauri' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-vellum-900 dark:text-espresso-50 mb-1">
                  Target: Ultra-lightweight Desktop (Windows, macOS, Linux) with Tauri v2
                </h4>
                <p className="text-xs text-vellum-600 dark:text-espresso-300">
                  Unlike Electron which bundles a 200MB Chromium instance, Tauri uses the OS's native WebKit/WebView2, producing tiny &lt;10MB installable binaries with near-zero memory footprint.
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-vellum-800 dark:text-espresso-100">
                  Terminal Commands for Tauri:
                </span>

                <div className="relative group bg-espresso-950 rounded-xl p-3.5 text-espresso-50 font-mono text-xs overflow-x-auto border border-espresso-700">
                  <pre className="text-emerald-400">
{`# 1. Install Tauri CLI
npm install -D @tauri-apps/cli

# 2. Initialize Tauri configuration
npx tauri init

# 3. Run in desktop dev mode (hot reload)
npx tauri dev

# 4. Compile native executable (.exe / .dmg / .deb)
npx tauri build`}
                  </pre>
                  <button
                    onClick={() => copyToClipboard(`npm install -D @tauri-apps/cli\nnpx tauri init\nnpx tauri dev\nnpx tauri build`, 2)}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-espresso-800 hover:bg-espresso-700 text-espresso-300 hover:text-white"
                  >
                    {copiedIndex === 2 ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activePlatform === 'pwa' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-vellum-900 dark:text-espresso-50 mb-1">
                  Target: Progressive Web App (PWA)
                </h4>
                <p className="text-xs text-vellum-600 dark:text-espresso-300">
                  Users can click "Install App" in Chrome, Edge, Safari, or on Android/iPhone home screen. The app operates 100% offline using service worker caching and IndexedDB.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-vellum-100 dark:bg-espresso-800 border border-vellum-300 dark:border-espresso-700 text-xs space-y-1.5">
                <div className="font-semibold text-vellum-900 dark:text-espresso-50">
                  Ready to deploy anywhere:
                </div>
                <p className="text-vellum-600 dark:text-espresso-300">
                  Run <code className="px-1 py-0.5 bg-vellum-200 dark:bg-espresso-700 rounded font-mono">npm run build</code> and deploy the <code className="px-1 py-0.5 bg-vellum-200 dark:bg-espresso-700 rounded font-mono">dist/</code> folder directly to Vercel, Netlify, GitHub Pages, Firebase Hosting, or Cloudflare Pages with 1 click!
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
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

