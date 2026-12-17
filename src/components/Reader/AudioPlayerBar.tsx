import React, { useState, useEffect } from 'react';
import { Play, Pause, Square, Volume2, X, Timer, Sliders } from 'lucide-react';
import { ttsService } from '../../utils/tts';

interface AudioPlayerBarProps {
  currentText: string;
  onClose: () => void;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  currentText,
  onClose
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [rate, setRate] = useState<number>(1.0);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [showVoiceMenu, setShowVoiceMenu] = useState<boolean>(false);

  useEffect(() => {
    ttsService.onStateChange((playing, paused) => {
      setIsPlaying(playing);
      setIsPaused(paused);
    });

    // Populate voices
    const loadVoices = () => {
      const v = ttsService.getVoices();
      if (v.length > 0) {
        setVoices(v);
        // Default to first English or first voice
        const defaultVoice = v.find(voice => voice.lang.startsWith('en')) || v[0];
        if (defaultVoice) setSelectedVoiceUri(defaultVoice.voiceURI);
      }
    };

    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      ttsService.stop();
    };
  }, []);

  // Sleep Timer Countdown
  useEffect(() => {
    if (remainingSeconds === null || remainingSeconds <= 0) return;

    const timer = setInterval(() => {
      setRemainingSeconds(prev => {
        if (prev !== null && prev <= 1) {
          ttsService.stop();
          setSleepTimerMinutes(null);
          return null;
        }
        return prev !== null ? prev - 1 : null;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [remainingSeconds]);

  const handlePlayPause = () => {
    if (isPlaying && !isPaused) {
      ttsService.pause();
    } else if (isPlaying && isPaused) {
      ttsService.resume();
    } else {
      if (currentText && currentText.trim()) {
        ttsService.speak(currentText, { rate, voiceUri: selectedVoiceUri });
      }
    }
  };

  const handleStop = () => {
    ttsService.stop();
  };

  const cycleRate = () => {
    const rates = [0.75, 1.0, 1.25, 1.5, 2.0];
    const nextIdx = (rates.indexOf(rate) + 1) % rates.length;
    const newRate = rates[nextIdx];
    setRate(newRate);
    if (isPlaying) {
      ttsService.speak(currentText, { rate: newRate, voiceUri: selectedVoiceUri });
    }
  };

  const cycleSleepTimer = () => {
    const timers = [null, 15, 30, 45, 60];
    const nextIdx = (timers.indexOf(sleepTimerMinutes) + 1) % timers.length;
    const nextTimer = timers[nextIdx];
    setSleepTimerMinutes(nextTimer);
    setRemainingSeconds(nextTimer ? nextTimer * 60 : null);
  };

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-espresso-900/55 text-espresso-50 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_20px_48px_-12px_rgba(0,0,0,0.65)] border border-white/15 animate-slide-up text-xs select-none">
      <div className="flex items-center gap-2 pr-2 border-r border-white/15">
        <Volume2 className={`w-4 h-4 text-ribbon-400 ${isPlaying && !isPaused ? 'animate-pulse' : ''}`} />
        <span className="font-semibold text-espresso-100 hidden sm:inline">Narration</span>
      </div>

      {/* Play / Pause */}
      <button
        onClick={handlePlayPause}
        className="w-8 h-8 rounded-full bg-ribbon-600 hover:bg-ribbon-500 dark:bg-ribbon-400 dark:hover:bg-ribbon-300 dark:text-espresso-950 text-white flex items-center justify-center transition-transform hover:scale-105 active:scale-95 shadow-md"
        title={isPlaying && !isPaused ? 'Pause' : 'Play'}
      >
        {isPlaying && !isPaused ? (
          <Pause className="w-4 h-4" />
        ) : (
          <Play className="w-4 h-4 fill-current ml-0.5" />
        )}
      </button>

      {/* Stop */}
      <button
        onClick={handleStop}
        disabled={!isPlaying}
        className="p-1.5 rounded-full hover:bg-white/15 disabled:opacity-30 transition-colors"
        title="Stop"
      >
        <Square className="w-3.5 h-3.5" />
      </button>

      {/* Speed Rate Button */}
      <button
        onClick={cycleRate}
        className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-mono font-semibold text-[11px] text-ribbon-300 transition-colors"
        title="Playback Speed"
      >
        {rate}x
      </button>

      {/* Sleep Timer */}
      <button
        onClick={cycleSleepTimer}
        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
          remainingSeconds !== null
            ? 'bg-ribbon-400/20 text-ribbon-300 border border-ribbon-400/50'
            : 'bg-white/10 hover:bg-white/20 text-espresso-200'
        }`}
        title="Sleep Timer"
      >
        <Timer className="w-3.5 h-3.5" />
        <span>{remainingSeconds !== null ? formatTimer(remainingSeconds) : 'Timer'}</span>
      </button>

      {/* Voice Selector Popover */}
      {voices.length > 0 && (
        <div className="relative">
          <button
            onClick={() => setShowVoiceMenu(!showVoiceMenu)}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-espresso-200 hover:text-white transition-colors"
            title="Choose Voice"
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>

          {showVoiceMenu && (
            <div className="absolute bottom-full mb-2 right-0 w-52 bg-espresso-900/75 backdrop-blur-2xl backdrop-saturate-150 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_48px_-12px_rgba(0,0,0,0.65)] border border-white/15 p-2 text-xs z-50">
              <span className="block text-[10px] font-semibold text-espresso-300 uppercase tracking-wider mb-1.5 px-1">
                Select Narrator Voice
              </span>
              <div className="max-h-44 overflow-y-auto space-y-1">
                {voices.slice(0, 10).map((v) => (
                  <button
                    key={v.voiceURI}
                    onClick={() => {
                      setSelectedVoiceUri(v.voiceURI);
                      setShowVoiceMenu(false);
                      if (isPlaying) {
                        ttsService.speak(currentText, { rate, voiceUri: v.voiceURI });
                      }
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded-lg text-xs truncate transition-colors ${
                      selectedVoiceUri === v.voiceURI
                        ? 'bg-ribbon-400 text-espresso-950 font-semibold'
                        : 'text-espresso-200 hover:bg-espresso-700'
                    }`}
                  >
                    {v.name} ({v.lang})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Close Player */}
      <button
        onClick={() => {
          handleStop();
          onClose();
        }}
        className="p-1 text-espresso-300 hover:text-white rounded-full hover:bg-espresso-800 ml-1 transition-colors"
        title="Close Player"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
