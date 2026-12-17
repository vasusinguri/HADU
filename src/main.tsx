import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Automatically purge legacy caches to ensure latest updates reflect immediately
if (typeof window !== 'undefined' && 'caches' in window) {
  caches.keys().then((keys) => {
    keys.forEach((key) => {
      if (key !== 'hadu-cache-v11') {
        console.log('[App] Purged obsolete cache:', key);
        caches.delete(key);
      }
    });
  });
}

// Register Service Worker only on web/PWA origins (not inside native desktop wrapper)
const isDesktopWrapper = Boolean((window as unknown as { __HADU_STORAGE__?: unknown }).__HADU_STORAGE__);
if (
  !isDesktopWrapper &&
  window.location.protocol.startsWith('http') &&
  'serviceWorker' in navigator
) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const reg of registrations) {
      reg.update();
    }
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      reg.update();
      console.log('HADU Service Worker active');
    }).catch((err) => {
      console.warn('ServiceWorker registration failed: ', err);
    });
  });
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
