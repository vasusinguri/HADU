import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Copy, Check, MessageSquarePlus, X } from 'lucide-react';
import { ttsService } from '../../utils/tts';
import { useToast } from '../../context/ToastContext';

interface SelectionEventDetail {
  text: string;
  rect: { left: number; top: number; width: number; height: number } | null;
  doc?: Document;
}

interface TextSelectionPopoverProps {
  onAddHighlight: (text: string, color: string, note?: string) => void;
}

export const TextSelectionPopover: React.FC<TextSelectionPopoverProps> = ({
  onAddHighlight
}) => {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectedText, setSelectedText] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('#fef08a');
  const [isNoteInputOpen, setIsNoteInputOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [copied, setCopied] = useState(false);
  const activeDocRef = useRef<Document | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    const positionPopover = (rect: { left: number; top: number; width: number; height: number }, text: string, doc: Document) => {
      const popoverWidth = 280;
      activeDocRef.current = doc;
      setSelectedText(text);
      setPosition({
        x: Math.max(16, Math.min(window.innerWidth - popoverWidth - 16, rect.left + rect.width / 2 - popoverWidth / 2)),
        y: Math.max(76, Math.min(window.innerHeight - 120, rect.top - 52)),
      });
    };

    const updatePopoverFromSelection = (e?: Event) => {
      const detail = (e as CustomEvent<SelectionEventDetail> | undefined)?.detail;
      if (detail) {
        if (!detail.text || !detail.rect) {
          if (!isNoteInputOpen) {
            setPosition(null);
            setSelectedText('');
          }
          return;
        }
        positionPopover(detail.rect, detail.text, detail.doc ?? document);
        return;
      }

      setTimeout(() => {
        const selection = window.getSelection();
        if (!selection || selection.isCollapsed) {
          if (!isNoteInputOpen) {
            setPosition(null);
            setSelectedText('');
          }
          return;
        }

        const text = selection.toString().trim();
        if (text.length > 0 && selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          positionPopover(range.getBoundingClientRect(), text, document);
        }
      }, 50);
    };

    const handleSelectionChange = () => {
      const selection = window.getSelection();
      if (activeDocRef.current && activeDocRef.current !== document) return;
      if ((!selection || selection.isCollapsed) && !isNoteInputOpen) {
        setPosition(null);
        setSelectedText('');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.shiftKey || ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A'))) {
        updatePopoverFromSelection();
      }
    };

    document.addEventListener('mouseup', updatePopoverFromSelection);
    document.addEventListener('keyup', handleKeyUp);
    document.addEventListener('selectionchange', handleSelectionChange);
    document.addEventListener('hadu:selection-updated', updatePopoverFromSelection);

    return () => {
      document.removeEventListener('mouseup', updatePopoverFromSelection);
      document.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('selectionchange', handleSelectionChange);
      document.removeEventListener('hadu:selection-updated', updatePopoverFromSelection);
    };
  }, [isNoteInputOpen]);

  if (!position || !selectedText) return null;

  const handleHighlight = (color: string) => {
    setSelectedColor(color);
    onAddHighlight(selectedText, color, noteText.trim() ? noteText : undefined);
    showToast('Highlight saved to notes! ✨', 'success');
    setIsNoteInputOpen(false);
    setNoteText('');
    setPosition(null);
    (activeDocRef.current ?? document).getSelection?.()?.removeAllRanges();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedText);
    } catch {
      (activeDocRef.current ?? document).execCommand?.('copy');
    }
    setCopied(true);
    showToast('Text copied to clipboard', 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = () => {
    ttsService.speak(selectedText);
    showToast('Reading aloud...', 'info');
  };

  const colors = [
    { id: '#fef08a', bg: 'bg-yellow-300', ring: 'ring-yellow-400' },
    { id: '#bbf7d0', bg: 'bg-emerald-300', ring: 'ring-emerald-400' },
    { id: '#bfdbfe', bg: 'bg-blue-300', ring: 'ring-blue-400' },
    { id: '#fbcfe8', bg: 'bg-pink-300', ring: 'ring-pink-400' },
  ];

  return (
    <div
      style={{ top: `${position.y}px`, left: `${position.x}px` }}
      className="fixed z-50 flex flex-col gap-2 p-1.5 rounded-2xl bg-espresso-900/60 text-espresso-50 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_40px_-10px_rgba(0,0,0,0.65)] border border-white/15 animate-slide-up text-xs select-none"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1.5 px-1">
        {/* Colors */}
        <div className="flex items-center gap-1 pr-1.5 border-r border-white/15">
          {colors.map((c) => (
            <button
              key={c.id}
              onClick={() => handleHighlight(c.id)}
              className={`w-5 h-5 rounded-full ${c.bg} hover:scale-110 active:scale-95 transition-transform shadow-sm`}
              title="Highlight"
            />
          ))}
        </div>

        {/* Note input button */}
        <button
          onClick={() => setIsNoteInputOpen(!isNoteInputOpen)}
          className={`p-1.5 rounded-lg hover:bg-white/15 transition-colors ${
            isNoteInputOpen ? 'bg-ribbon-400 text-espresso-950' : 'text-espresso-200'
          }`}
          title="Add Note with Highlight"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
        </button>

        {/* Speak Selection */}
        <button
          onClick={handleSpeak}
          className="p-1.5 rounded-lg hover:bg-white/15 text-espresso-200 hover:text-white transition-colors"
          title="Speak Aloud"
        >
          <Volume2 className="w-3.5 h-3.5" />
        </button>

        {/* Copy Text */}
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/15 text-espresso-100 hover:text-white font-medium transition-colors"
          title="Copy (Ctrl+C)"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[11px] text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span className="text-[11px]">Copy</span>
            </>
          )}
        </button>

        {/* Close */}
        <button
          onClick={() => { setPosition(null); setSelectedText(''); }}
          className="p-1 rounded-lg text-espresso-400 hover:text-espresso-100 hover:bg-white/15"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Note input expandable field */}
      {isNoteInputOpen && (
        <div className="px-1 pb-1 pt-1 border-t border-white/15 flex flex-col gap-1.5">
          <input
            type="text"
            placeholder="Add a thought or note..."
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleHighlight(selectedColor)}
            className="w-56 px-2.5 py-1.5 text-xs bg-white/10 rounded-lg text-espresso-50 border border-white/15 outline-none focus:ring-1 focus:ring-ribbon-500"
            autoFocus
          />
          <div className="flex justify-end gap-1">
            <button
              onClick={() => handleHighlight(selectedColor)}
              className="px-2.5 py-1 bg-ribbon-400 hover:bg-ribbon-300 text-espresso-950 rounded-md text-[10px] font-semibold"
            >
              Save Note
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
