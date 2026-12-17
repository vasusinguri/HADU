import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Book, ReaderSettings } from '../../types/book';
import { resolveBookFileData } from '../../db/database';
import { assignTocPageRanges } from '../../utils/tocRanges';

interface TextReaderProps {
  book: Book;
  settings: ReaderSettings;
  onProgressChange: (page: number, total: number, percentage: number, loc?: string) => void;
  onTextExtracted?: (text: string) => void;
  onTocLoaded?: (toc: any[]) => void;
  onActiveSectionChange?: (sectionId: string) => void;
  jumpToSectionId?: string | null;
}

interface ChapterSection {
  id: string;
  title: string;
  content: string;
}

export const TextReader: React.FC<TextReaderProps> = ({
  book,
  settings,
  onProgressChange,
  onTextExtracted,
  onTocLoaded,
  onActiveSectionChange,
  jumpToSectionId
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rawText, setRawText] = useState<string>('');
  const [sections, setSections] = useState<ChapterSection[]>([]);
  const [activeSectionIndex, setActiveSectionIndex] = useState<number>(0);

  // Decode file data to string
  useEffect(() => {
    let isCancelled = false;

    const loadText = async () => {
      try {
        const fileData = await resolveBookFileData(book);
        if (isCancelled) return;

        const decoder = new TextDecoder('utf-8');
        const text = decoder.decode(fileData);
        setRawText(text);

        // Parse into sections / chapters
        const parsedSections: ChapterSection[] = [];
        const lines = text.split('\n');
        let currentTitle = 'Introduction';
        let currentContent: string[] = [];

        lines.forEach((line) => {
          const trimmed = line.trim();
          const isMarkdownHeading = /^#{1,3}\s+(.+)$/.test(trimmed);
          const isChapterHeading = /^(Chapter|Book|Part|Section)\s+[0-9IVXLCDM]+/i.test(trimmed);

          if ((isMarkdownHeading || isChapterHeading) && currentContent.length > 5) {
            parsedSections.push({
              id: `sec_${parsedSections.length}`,
              title: currentTitle,
              content: currentContent.join('\n')
            });
            currentTitle = trimmed.replace(/^#{1,3}\s+/, '');
            currentContent = [];
          } else {
            currentContent.push(line);
          }
        });

        // Push final section
        if (currentContent.length > 0) {
          parsedSections.push({
            id: `sec_${parsedSections.length}`,
            title: currentTitle,
            content: currentContent.join('\n')
          });
        }

        if (isCancelled) return;
        setSections(parsedSections);

        // Send TOC with estimated page ranges
        if (onTocLoaded && parsedSections.length > 1) {
          const CHARS_PER_PAGE = 1800;
          let runningPage = 1;
          const tocWithStarts = parsedSections.map((sec) => {
            const startPage = runningPage;
            const pageSpan = Math.max(1, Math.ceil(sec.content.length / CHARS_PER_PAGE));
            runningPage += pageSpan;
            return {
              id: sec.id,
              label: sec.title,
              href: sec.id,
              startPage,
              subitems: []
            };
          });
          const totalEstimatedPages = Math.max(1, runningPage - 1);
          onTocLoaded(assignTocPageRanges(tocWithStarts, totalEstimatedPages));
        }
      } catch (err) {
        console.error('Error decoding text:', err);
      }
    };

    loadText();
    return () => {
      isCancelled = true;
    };
  }, [book.id]);

  // Jump to section if requested
  useEffect(() => {
    if (jumpToSectionId) {
      const idx = sections.findIndex(s => s.id === jumpToSectionId || s.title === jumpToSectionId);
      if (idx !== -1) {
        setActiveSectionIndex(idx);
        if (containerRef.current) {
          containerRef.current.scrollTop = 0;
        }
      }
    }
  }, [jumpToSectionId, sections]);

  // Handle scroll progress
  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const maxScroll = scrollHeight - clientHeight;
    const pct = maxScroll > 0 ? Math.round((scrollTop / maxScroll) * 100) : 0;
    
    // Estimate page
    const totalEstPages = Math.max(1, Math.ceil(scrollHeight / 800));
    const currentEstPage = Math.min(totalEstPages, Math.max(1, Math.ceil(scrollTop / 800) + 1));

    onProgressChange(currentEstPage, totalEstPages, pct, `${activeSectionIndex}`);
  };

  // Extract text for TTS, report active section, and sync section page totals on switch
  useEffect(() => {
    if (sections.length > 0) {
      const activeSec = sections[activeSectionIndex];
      if (onTextExtracted) {
        onTextExtracted(activeSec?.content || rawText);
      }
      if (onActiveSectionChange && activeSec?.id) {
        onActiveSectionChange(activeSec.id);
      }
    }

    const rafId = window.requestAnimationFrame(() => {
      if (!containerRef.current) return;
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      const maxScroll = scrollHeight - clientHeight;
      const pct = maxScroll > 0 ? Math.round((scrollTop / maxScroll) * 100) : 0;
      const totalEstPages = Math.max(1, Math.ceil(scrollHeight / 800));
      const currentEstPage = Math.min(totalEstPages, Math.max(1, Math.ceil(scrollTop / 800) + 1));
      onProgressChange(currentEstPage, totalEstPages, pct, `${activeSectionIndex}`);
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [activeSectionIndex, sections, rawText, onTextExtracted, onActiveSectionChange]);

  // Render text with simple markdown-like formatting
  const formattedContent = useMemo(() => {
    const currentSection = sections[activeSectionIndex] || { content: rawText, title: book.title };
    const paragraphs = currentSection.content.split(/\n\s*\n/);

    return paragraphs.map((para, i) => {
      const trimmed = para.trim();
      if (!trimmed) return null;

      // Header 1
      if (trimmed.startsWith('# ')) {
        return (
          <h1 key={i} className="text-3xl font-bold mt-8 mb-4 text-ribbon-700 dark:text-ribbon-300">
            {trimmed.replace('# ', '')}
          </h1>
        );
      }
      // Header 2
      if (trimmed.startsWith('## ')) {
        return (
          <h2 key={i} className="text-2xl font-bold mt-6 mb-3 text-ribbon-600 dark:text-ribbon-400 border-b border-ribbon-200 dark:border-ribbon-900 pb-2">
            {trimmed.replace('## ', '')}
          </h2>
        );
      }
      // Header 3
      if (trimmed.startsWith('### ')) {
        return (
          <h3 key={i} className="text-xl font-semibold mt-5 mb-2 text-ribbon-500 dark:text-ribbon-300">
            {trimmed.replace('### ', '')}
          </h3>
        );
      }
      // Blockquote
      if (trimmed.startsWith('> ')) {
        return (
          <blockquote key={i} className="my-4 pl-4 border-l-4 border-ribbon-500 italic opacity-90">
            {trimmed.replace(/^>\s*/gm, '')}
          </blockquote>
        );
      }
      // Divider
      if (trimmed === '---' || trimmed === '***') {
        return <hr key={i} className="my-8 border-vellum-300 dark:border-espresso-700" />;
      }

      return (
        <p key={i} className="mb-4 leading-relaxed text-justify">
          {trimmed}
        </p>
      );
    });
  }, [sections, activeSectionIndex, rawText, book.title]);

  const getFontFamily = () => {
    switch (settings.fontFamily) {
      case 'sans': return 'font-sans';
      case 'mono': return 'font-mono';
      case 'dyslexic': return 'font-dyslexic';
      default: return 'font-serif';
    }
  };

  return (
    <div
      ref={containerRef}
      onScroll={handleScroll}
      className={`w-full h-full overflow-y-auto px-4 py-8 flex flex-col items-center select-text ${getFontFamily()}`}
      style={{
        fontSize: `${settings.fontSize}px`,
        lineHeight: settings.lineHeight,
      }}
    >
      <div 
        className="w-full max-w-3xl mx-auto"
        style={{
          paddingLeft: `${settings.marginHorizontal}px`,
          paddingRight: `${settings.marginHorizontal}px`,
        }}
      >
        {/* Section Title if multiple */}
        {sections.length > 1 && (
          <div className="mb-6 pb-4 border-b border-vellum-300 dark:border-espresso-700 flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-vellum-500 dark:text-espresso-400 font-sans">
              Section {activeSectionIndex + 1} of {sections.length}
            </span>
            <div className="flex gap-2">
              <button
                disabled={activeSectionIndex === 0}
                onClick={() => {
                  setActiveSectionIndex(prev => Math.max(0, prev - 1));
                  containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-2 py-1 text-xs rounded bg-vellum-200 dark:bg-espresso-800 hover:bg-ribbon-100 dark:hover:bg-ribbon-950/60 disabled:opacity-40"
              >
                Prev Section
              </button>
              <button
                disabled={activeSectionIndex >= sections.length - 1}
                onClick={() => {
                  setActiveSectionIndex(prev => Math.min(sections.length - 1, prev + 1));
                  containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-2 py-1 text-xs rounded bg-vellum-200 dark:bg-espresso-800 hover:bg-ribbon-100 dark:hover:bg-ribbon-950/60 disabled:opacity-40"
              >
                Next Section
              </button>
            </div>
          </div>
        )}

        {/* Formatted Reading Content */}
        <div className="reading-content transition-all duration-150">
          {formattedContent}
        </div>
      </div>
    </div>
  );
};

