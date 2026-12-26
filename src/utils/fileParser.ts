import * as pdfjsLib from 'pdfjs-dist';
import ePub from 'epubjs';
import JSZip from 'jszip';
import { Book, BookFormat } from '../types/book';

// Set worker path
pdfjsLib.GlobalWorkerOptions.workerSrc = './pdf.worker.min.mjs';

export function detectFormat(fileName: string, mimeType?: string): BookFormat {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (ext === 'pdf' || mimeType === 'application/pdf') return 'pdf';
  if (ext === 'epub' || mimeType === 'application/epub+zip') return 'epub';
  if (ext === 'txt' || mimeType === 'text/plain') return 'txt';
  if (ext === 'md' || ext === 'markdown') return 'md';
  if (ext === 'cbz') return 'cbz';
  return 'epub'; // default fallback
}

export function cleanTitleAndAuthor(filename: string): { title: string; author: string } {
  // Strip file extension
  const baseName = filename.replace(/\.[^/.]+$/, '');

  // Patterns like "Author - Title" or "Title by Author"
  if (baseName.includes(' - ')) {
    const parts = baseName.split(' - ');
    return {
      author: parts[0].trim(),
      title: parts.slice(1).join(' - ').trim()
    };
  } else if (baseName.toLowerCase().includes(' by ')) {
    const parts = baseName.split(/ by /i);
    return {
      title: parts[0].trim(),
      author: parts[1].trim()
    };
  }

  return {
    title: baseName.replace(/[_]/g, ' ').trim(),
    author: 'Unknown Author'
  };
}

export function generateArtisticCover(title: string, author: string, format: BookFormat): string {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 450;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Gradient palettes based on format / title hash
  const hash = title.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const palettes = [
    ['#312e81', '#4f46e5', '#818cf8'], // Indigo
    ['#1e1b4b', '#2563eb', '#60a5fa'], // Blue
    ['#064e3b', '#059669', '#34d399'], // Emerald
    ['#4a044e', '#c026d3', '#f472b6'], // Fuchsia
    ['#7c2d12', '#ea580c', '#fb923c'], // Orange
    ['#1f2937', '#374151', '#4b5563'], // Charcoal
    ['#451a03', '#92400e', '#d97706'], // Amber / Leather
  ];
  const palette = palettes[hash % palettes.length];

  // Background
  const gradient = ctx.createLinearGradient(0, 0, 300, 450);
  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(0.5, palette[1]);
  gradient.addColorStop(1, palette[2]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 300, 450);

  // Subtle spine shadow
  const spineGradient = ctx.createLinearGradient(0, 0, 30, 0);
  spineGradient.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
  spineGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = spineGradient;
  ctx.fillRect(0, 0, 30, 450);

  // Decorative border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, 260, 410);
  ctx.strokeRect(25, 25, 250, 400);

  // Format badge
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.beginPath();
  ctx.roundRect(110, 45, 80, 26, 13);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(format.toUpperCase(), 150, 62);

  // Book Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Merriweather, Georgia, serif';
  ctx.textAlign = 'center';
  
  // Word wrap title
  const words = title.split(' ');
  let line = '';
  let y = 180;
  const maxLines = 4;
  let lineCount = 0;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    if (metrics.width > 220 && n > 0) {
      ctx.fillText(line.trim(), 150, y);
      line = words[n] + ' ';
      y += 28;
      lineCount++;
      if (lineCount >= maxLines - 1 && n < words.length - 1) {
        line += '...';
        break;
      }
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), 150, y);

  // Divider
  ctx.beginPath();
  ctx.moveTo(110, y + 25);
  ctx.lineTo(190, y + 25);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Author
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.font = 'italic 15px Inter, sans-serif';
  ctx.fillText(author, 150, y + 55);

  return canvas.toDataURL('image/jpeg', 0.85);
}

async function renderPdfCoverFromDoc(pdf: any): Promise<string | null> {
  try {
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 0.6 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    await page.render({ canvasContext: ctx, viewport }).promise;
    page.cleanup?.();
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch (err) {
    console.warn('Could not extract PDF cover:', err);
    return null;
  }
}

export async function extractPdfCover(data: ArrayBuffer): Promise<string | null> {
  let loadingTask: any = null;
  let pdf: any = null;
  try {
    loadingTask = pdfjsLib.getDocument({ data: data.slice(0) });
    pdf = await loadingTask.promise;
    return await renderPdfCoverFromDoc(pdf);
  } catch (err) {
    console.warn('Could not extract PDF cover:', err);
    return null;
  } finally {
    try { await pdf?.destroy?.(); } catch {}
    try { await loadingTask?.destroy?.(); } catch {}
  }
}

async function readEpubCoverFromBook(book: any): Promise<string | null> {
  try {
    const coverUrl = await book.coverUrl();
    if (!coverUrl) return null;
    const resp = await fetch(coverUrl);
    const blob = await resp.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    console.warn('Could not extract EPUB cover:', err);
    return null;
  }
}

export async function extractEpubCover(data: ArrayBuffer): Promise<string | null> {
  let book: any = null;
  try {
    book = ePub(data.slice(0));
    await book.ready;
    return await readEpubCoverFromBook(book);
  } catch (err) {
    console.warn('Could not extract EPUB cover:', err);
    return null;
  } finally {
    try { book?.destroy?.(); } catch {}
  }
}

async function extractCbzMetadataAndCover(
  data: ArrayBuffer
): Promise<{ coverUrl: string | null; totalPages: number }> {
  const zip = await JSZip.loadAsync(data.slice(0));
  const imageFiles: { name: string; file: JSZip.JSZipObject }[] = [];
  zip.forEach((relativePath, file) => {
    if (!file.dir && /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(relativePath)) {
      imageFiles.push({ name: relativePath, file });
    }
  });
  imageFiles.sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  );

  let coverUrl: string | null = null;
  if (imageFiles.length > 0) {
    const blob = await imageFiles[0].file.async('blob');
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Failed to decode CBZ cover image'));
        el.src = objectUrl;
      });
      const maxWidth = 360;
      const ratio = img.naturalWidth > 0 ? Math.min(1, maxWidth / img.naturalWidth) : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        coverUrl = canvas.toDataURL('image/jpeg', 0.82);
      }
    } catch (err) {
      console.warn('Could not render CBZ cover:', err);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  return { coverUrl, totalPages: imageFiles.length };
}

export async function parseUploadedFile(file: File): Promise<Book> {
  const format = detectFormat(file.name, file.type);
  const arrayBuffer = await file.arrayBuffer();
  let { title, author } = cleanTitleAndAuthor(file.name);
  let coverUrl: string | undefined = undefined;
  let totalPages: number | undefined = undefined;
  let description: string | undefined = undefined;

  if (format === 'pdf') {
    let loadingTask: any = null;
    let pdf: any = null;
    try {
      loadingTask = pdfjsLib.getDocument({ data: arrayBuffer.slice(0) });
      pdf = await loadingTask.promise;
      totalPages = pdf.numPages;
      const meta = await pdf.getMetadata();
      const info = meta?.info as any;
      if (info?.Title && info.Title.trim().length > 1) {
        title = info.Title.trim();
      }
      if (info?.Author && info.Author.trim().length > 1) {
        author = info.Author.trim();
      }
      const extractedCover = await renderPdfCoverFromDoc(pdf);
      if (extractedCover) coverUrl = extractedCover;
    } catch (e) {
      console.warn('Error reading PDF metadata:', e);
    } finally {
      try { await pdf?.destroy?.(); } catch {}
      try { await loadingTask?.destroy?.(); } catch {}
    }
  } else if (format === 'epub') {
    let book: any = null;
    try {
      book = ePub(arrayBuffer.slice(0));
      await book.ready;
      const meta = await book.loaded.metadata;
      if (meta?.title && meta.title.trim().length > 1) {
        title = meta.title.trim();
      }
      if (meta?.creator && meta.creator.trim().length > 1) {
        author = meta.creator.trim();
      }
      if (meta?.description) {
        description = meta.description;
      }
      const extractedCover = await readEpubCoverFromBook(book);
      if (extractedCover) coverUrl = extractedCover;
    } catch (e) {
      console.warn('Error reading EPUB metadata:', e);
    } finally {
      try { book?.destroy?.(); } catch {}
    }
  } else if (format === 'cbz') {
    try {
      const cbzInfo = await extractCbzMetadataAndCover(arrayBuffer);
      if (cbzInfo.totalPages > 0) totalPages = cbzInfo.totalPages;
      if (cbzInfo.coverUrl) coverUrl = cbzInfo.coverUrl;
    } catch (e) {
      console.warn('Error reading CBZ comic archive:', e);
    }
  }

  // Fallback cover if none extracted
  if (!coverUrl) {
    coverUrl = generateArtisticCover(title, author, format);
  }

  const bookId = 'book_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);

  const newBook: Book = {
    id: bookId,
    title,
    author,
    format,
    fileData: arrayBuffer,
    fileSize: file.size,
    fileName: file.name,
    coverUrl,
    addedAt: Date.now(),
    lastReadAt: Date.now(),
    progress: 0,
    currentPage: 1,
    totalPages,
    shelf: 'reading',
    tags: [format.toUpperCase()],
    readingTimeMinutes: 0,
    description,
    isFavorite: false
  };

  return newBook;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function formatReadingTime(minutes: number): string {
  if (!minutes || minutes < 1) return '< 1 min';
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  return remainingMins > 0 ? `${hrs}h ${remainingMins}m` : `${hrs}h`;
}

