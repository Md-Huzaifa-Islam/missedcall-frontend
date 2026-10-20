import { describe, expect, it } from 'vitest';

import { validateStep } from './onboarding';

const base = {
  name: 'Glow',
  staff: [{ name: 'Mia' }],
  services: [{ name: 'Cut', durationMin: 30, price: '40', bufferMin: 0, staffNames: ['Mia'] }],
  openDays: 5,
};

describe('onboarding validation', () => {
  it('passes a complete draft', () => {
    for (const step of [0, 1, 2, 3, 4]) expect(validateStep(step, base)).toBeNull();
  });
  it('explains what is missing', () => {
    expect(validateStep(0, { ...base, name: ' ' })).toMatch(/business name/);
    expect(validateStep(1, { ...base, openDays: 0 })).toMatch(/at least one day/);
    expect(validateStep(2, { ...base, staff: [{ name: 'A' }, { name: 'A' }] })).toMatch(/unique/);
    expect(
      validateStep(3, { ...base, services: [{ ...base.services[0]!, staffNames: [] }] }),
    ).toMatch(/who performs Cut/);
    expect(validateStep(3, { ...base, services: [{ ...base.services[0]!, price: '' }] })).toMatch(
      /price/,
    );
  });
});
