/** Helpers for the simulator's voice call (browser speech APIs, with a typing fallback). */

export interface VoiceLine {
  id: number;
  who: 'agent' | 'caller';
  text: string;
}

/** Minimal shape of the Web Speech API recogniser (not in TypeScript's DOM lib everywhere). */
export interface Recogniser {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type RecogniserCtor = new () => Recogniser;

export function recogniserClass(w: unknown = globalThis): RecogniserCtor | null {
  const g = w as { SpeechRecognition?: RecogniserCtor; webkitSpeechRecognition?: RecogniserCtor };
  return g.SpeechRecognition ?? g.webkitSpeechRecognition ?? null;
}

export const canSpeak = (w: unknown = globalThis) =>
  typeof (w as { speechSynthesis?: unknown }).speechSynthesis !== 'undefined';

/** First alternative of every result, joined: what the caller said. */
export function transcriptOf(results: ArrayLike<ArrayLike<{ transcript: string }>>): string {
  return Array.from(results)
    .map((r) => r[0]?.transcript ?? '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Readable reasons for speech-recognition errors. */
export function micError(code: string): string {
  if (code === 'not-allowed' || code === 'service-not-allowed')
    return 'Microphone blocked. Allow it in the browser, or type instead.';
  if (code === 'no-speech') return "Didn't hear anything. Try again, or type instead.";
  if (code === 'audio-capture') return 'No microphone found. Type instead.';
  if (code === 'network') return 'Speech recognition needs a network connection. Type instead.';
  return 'Speech recognition stopped. Type instead.';
}

/** Phrases to try on a call (a voice caller doesn't text STOP). */
export function voiceSuggestions(base: string[]): string[] {
  return [...base.filter((s) => s !== 'STOP'), 'Yes, that works', 'Goodbye'];
}

export const OUTCOME_LABEL: Record<string, string> = {
  BOOKED: 'Call ended: booked, confirmation texted.',
  NEEDS_HUMAN: 'Call ended: handed to staff.',
  ANSWERED: 'Call ended.',
  TEXTED_BACK: 'You hung up before speaking, so the missed-call text was sent.',
  SILENT: 'Call ended.',
};

export function callLength(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
