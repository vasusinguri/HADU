export class TextToSpeechService {
  private synth: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private isPaused: boolean = false;
  private onStateChangeCallback: ((playing: boolean, paused: boolean) => void) | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.synth = window.speechSynthesis;
    }
  }

  public isAvailable(): boolean {
    return !!this.synth;
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (!this.synth) return [];
    return this.synth.getVoices();
  }

  public onStateChange(cb: (playing: boolean, paused: boolean) => void) {
    this.onStateChangeCallback = cb;
  }

  public speak(
    text: string,
    options?: {
      rate?: number;
      voiceUri?: string;
      onEnd?: () => void;
      onError?: (err: any) => void;
    }
  ): void {
    if (!this.synth) return;

    this.stop();

    if (!text || text.trim().length === 0) return;

    // Clean text: strip HTML tags and excessive whitespace
    const cleanText = text
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = options?.rate || 1.0;

    if (options?.voiceUri) {
      const voices = this.synth.getVoices();
      const match = voices.find(v => v.voiceURI === options.voiceUri);
      if (match) utterance.voice = match;
    }

    utterance.onstart = () => {
      this.isPaused = false;
      this.onStateChangeCallback?.(true, false);
    };

    utterance.onpause = () => {
      this.isPaused = true;
      this.onStateChangeCallback?.(true, true);
    };

    utterance.onresume = () => {
      this.isPaused = false;
      this.onStateChangeCallback?.(true, false);
    };

    utterance.onend = () => {
      this.currentUtterance = null;
      this.isPaused = false;
      this.onStateChangeCallback?.(false, false);
      options?.onEnd?.();
    };

    utterance.onerror = (e) => {
      this.currentUtterance = null;
      this.isPaused = false;
      this.onStateChangeCallback?.(false, false);
      options?.onError?.(e);
    };

    this.currentUtterance = utterance;
    this.synth.speak(utterance);
  }

  public pause(): void {
    if (this.synth && this.synth.speaking && !this.isPaused) {
      this.synth.pause();
      this.isPaused = true;
      this.onStateChangeCallback?.(true, true);
    }
  }

  public resume(): void {
    if (this.synth && this.synth.paused) {
      this.synth.resume();
      this.isPaused = false;
      this.onStateChangeCallback?.(true, false);
    }
  }

  public stop(): void {
    if (this.synth) {
      this.synth.cancel();
      this.currentUtterance = null;
      this.isPaused = false;
      this.onStateChangeCallback?.(false, false);
    }
  }

  public isSpeaking(): boolean {
    return !!this.synth && (this.synth.speaking || this.isPaused);
  }
}

export const ttsService = new TextToSpeechService();

