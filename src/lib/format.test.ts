import { describe, expect, it } from 'vitest';

import { dateTimeLabel, delta, duration, minutes, money, phone, relativeTime, roi } from './format';

describe('format', () => {
  it('money', () => {
    expect(money(4500)).toBe('$45');
    expect(money(4550, { cents: true })).toBe('$45.50');
    expect(money(532000)).toBe('$5,320');
  });
  it('phone numbers', () => {
    expect(phone('+15551234567')).toBe('(555) 123-4567');
    expect(phone('+442079460958')).toBe('+442079460958');
  });
  it('durations', () => {
    expect(duration(null)).toBe('—');
    expect(duration(86)).toBe('86 ms');
    expect(duration(4200)).toBe('4.2 s');
    expect(duration(125_000)).toBe('2 min');
    expect(minutes(45)).toBe('45 min');
    expect(minutes(90)).toBe('1 h 30 min');
  });
  it('deltas', () => {
    expect(delta(12, 10)).toBeCloseTo(0.2);
    expect(delta(0, 0)).toBe(0);
    expect(delta(5, 0)).toBeNull();
  });
  it('relative time', () => {
    const now = new Date('2026-10-21T12:00:00Z');
    expect(relativeTime('2026-10-21T11:59:30Z', now)).toBe('just now');
    expect(relativeTime('2026-10-21T11:00:00Z', now)).toBe('1h ago');
    expect(relativeTime('2026-10-19T12:00:00Z', now)).toBe('2d ago');
  });
  it('labels use the business timezone, not the browser', () => {
    expect(dateTimeLabel('2026-11-14T20:30:00Z', 'America/New_York')).toBe('Sat 14 Nov, 3:30 PM');
    expect(dateTimeLabel('2026-11-14T20:30:00Z', 'Asia/Tokyo')).toBe('Sun 15 Nov, 5:30 AM');
  });
  it('ROI calculator', () => {
    const r = roi({ missedPerWeek: 10, avgValue: 60, bookingRate: 0.5 });
    expect(r.bookingsPerMonth).toBeCloseTo(21.67, 1);
    expect(r.revenuePerMonth).toBeCloseTo(1300, 0);
  });
});
