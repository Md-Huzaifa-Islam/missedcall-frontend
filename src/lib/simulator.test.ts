import { describe, expect, it } from 'vitest';

import { isWaiting, randomCaller, suggestions } from './simulator';

describe('simulator helpers', () => {
  it('generates valid fake +1555 numbers', () => {
    for (let i = 0; i < 50; i++) expect(randomCaller()).toMatch(/^\+1555\d{7}$/);
  });
  it('suggests business-appropriate openers', () => {
    expect(suggestions('CLINIC')[0]).toContain('checkup');
    expect(suggestions('SALON')[0]).toContain('haircut');
    expect(suggestions('SALON')).toContain('STOP');
  });
  it('knows when the caller is waiting for a reply', () => {
    expect(isWaiting([])).toBe(false);
    expect(isWaiting([{ direction: 'OUT' }, { direction: 'IN' }])).toBe(true);
    expect(isWaiting([{ direction: 'IN' }, { direction: 'OUT' }])).toBe(false);
  });
});
