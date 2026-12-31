import { describe, expect, it } from 'vitest';

import {
  callLength,
  canSpeak,
  micError,
  recogniserClass,
  transcriptOf,
  voiceSuggestions,
} from './voice';

describe('voice helpers', () => {
  it('finds the speech recogniser, prefixed or not', () => {
    class R {}
    expect(recogniserClass({ webkitSpeechRecognition: R })).toBe(R);
    expect(recogniserClass({ SpeechRecognition: R })).toBe(R);
    expect(recogniserClass({})).toBeNull();
    expect(canSpeak({ speechSynthesis: {} })).toBe(true);
    expect(canSpeak({})).toBe(false);
  });

  it('joins recognition results', () => {
    expect(transcriptOf([[{ transcript: 'book a haircut ' }], [{ transcript: ' tomorrow' }]])).toBe(
      'book a haircut tomorrow',
    );
  });

  it('explains mic errors and formats call length', () => {
    expect(micError('not-allowed')).toMatch(/blocked/);
    expect(micError('weird')).toMatch(/Type instead/);
    expect(callLength(95)).toBe('1:35');
    expect(callLength(5)).toBe('0:05');
  });

  it('drops STOP from voice suggestions', () => {
    expect(voiceSuggestions(['Hi', 'STOP'])).toEqual(['Hi', 'Yes, that works', 'Goodbye']);
  });
});
