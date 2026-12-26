import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  optimizeDeps: {
    include: ['pdfjs-dist', 'epubjs', 'jszip', 'dexie', 'canvas-confetti']
  },
  server: {
    port: 3000,
    host: true
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-pdf': ['pdfjs-dist'],
          'vendor-epub': ['epubjs', 'jszip'],
          'vendor-db': ['dexie'],
          'vendor-ui': ['lucide-react', 'canvas-confetti']
        }
      }
    },
    chunkSizeWarningLimit: 1000
  }
});
