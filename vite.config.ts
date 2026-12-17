import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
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
