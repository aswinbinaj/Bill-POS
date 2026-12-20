import type { VoiceLanguage } from '../../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
  readonly message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export interface SpeechCallbacks {
  onStart?: () => void;
  onInterim?: (transcript: string) => void;
  onFinal?: (transcript: string) => void;
  onError?: (code: 'permission_denied' | 'no_speech' | 'network' | 'unsupported' | 'unknown', message: string) => void;
  onEnd?: () => void;
}

/**
 * Wrapper around the browser Web Speech API (en-IN / ml-IN).
 * Emits final segments only once using an internal resultIndex guard
 * to avoid duplicate cart additions from interim results.
 */
export class BrowserSpeechService {
  private recognition: SpeechRecognitionInstance | null = null;
  private isListening = false;
  private shouldKeepListening = false;
  private currentLanguage: VoiceLanguage = 'en-IN';
  private currentCallbacks: SpeechCallbacks | null = null;
  private restartTimer: number | null = null;
  private processedFinalIndices = new Set<number>();

  private clearRestartTimer(): void {
    if (this.restartTimer !== null) {
      window.clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
  }

  private launchSession(): boolean {
    const Ctor = getSpeechRecognitionConstructor();
    const callbacks = this.currentCallbacks;
    if (!Ctor || !callbacks) {
      callbacks?.onError?.(
        'unsupported',
        'Web Speech API is not supported in this browser. Please use Chrome/Edge or type a command below.'
      );
      return false;
    }

    this.processedFinalIndices.clear();
    const recognition = new Ctor();
    recognition.lang = this.currentLanguage;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      this.isListening = true;
      callbacks.onStart?.();
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript?.trim() ?? '';
        if (!text) continue;

        if (result.isFinal) {
          if (!this.processedFinalIndices.has(i)) {
            this.processedFinalIndices.add(i);
            callbacks.onFinal?.(text);
          }
        } else {
          interimText += (interimText ? ' ' : '') + text;
        }
      }
      if (interimText) {
        callbacks.onInterim?.(interimText);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      this.isListening = false;
      const err = event.error;
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        this.shouldKeepListening = false;
        callbacks.onError?.(
          'permission_denied',
          'Microphone access was denied. Please allow microphone permission in your browser settings.'
        );
      } else if (err === 'no-speech') {
        // In hands-free mode, silently continue listening on brief silence
        if (!this.shouldKeepListening) {
          callbacks.onError?.('no_speech', 'No speech detected. Please speak closer to the microphone.');
        }
      } else if (err === 'network') {
        this.shouldKeepListening = false;
        callbacks.onError?.(
          'network',
          'Browser speech service is unreachable. Use Google Chrome or Microsoft Edge with internet access (Brave, Arc, Vivaldi, and embedded preview browsers block Web Speech API). You can still type or tap commands below.'
        );
      } else if (err === 'aborted') {
        // Stopped manually
      } else {
        this.shouldKeepListening = false;
        callbacks.onError?.('unknown', event.message || `Speech recognition error: ${err}`);
      }
    };

    recognition.onend = () => {
      this.isListening = false;
      this.recognition = null;
      if (this.shouldKeepListening) {
        this.clearRestartTimer();
        this.restartTimer = window.setTimeout(() => {
          if (this.shouldKeepListening) {
            this.launchSession();
          }
        }, 250);
      } else {
        callbacks.onEnd?.();
      }
    };

    this.recognition = recognition;

    try {
      recognition.start();
      return true;
    } catch {
      this.isListening = false;
      this.shouldKeepListening = false;
      callbacks.onError?.('unknown', 'Unable to start microphone right now. Please try again.');
      return false;
    }
  }

  start(language: VoiceLanguage, callbacks: SpeechCallbacks, options?: { continuous?: boolean }): boolean {
    const Ctor = getSpeechRecognitionConstructor();
    if (!Ctor) {
      callbacks.onError?.(
        'unsupported',
        'Web Speech API is not supported in this browser. Please use Chrome/Edge or type a command below.'
      );
      return false;
    }

    this.stop();
    this.currentLanguage = language;
    this.currentCallbacks = callbacks;
    this.shouldKeepListening = Boolean(options?.continuous);
    return this.launchSession();
  }

  setLanguage(language: VoiceLanguage): void {
    this.currentLanguage = language;
    if (this.shouldKeepListening && this.currentCallbacks) {
      this.clearRestartTimer();
      if (this.recognition) {
        try {
          this.recognition.onstart = null;
          this.recognition.onresult = null;
          this.recognition.onerror = null;
          this.recognition.onend = null;
          this.recognition.abort();
        } catch {
          // ignore
        }
        this.recognition = null;
      }
      this.isListening = false;
      this.restartTimer = window.setTimeout(() => {
        if (this.shouldKeepListening) this.launchSession();
      }, 200);
    }
  }

  stop(): void {
    this.shouldKeepListening = false;
    this.clearRestartTimer();
    if (this.recognition) {
      try {
        this.recognition.onstart = null;
        this.recognition.onresult = null;
        this.recognition.onerror = null;
        this.recognition.onend = null;
        this.recognition.abort();
      } catch {
        // Safe cleanup
      }
      this.recognition = null;
    }
    this.isListening = false;
  }

  get active(): boolean {
    return this.isListening || this.shouldKeepListening;
  }
}

export const speechService = new BrowserSpeechService();
