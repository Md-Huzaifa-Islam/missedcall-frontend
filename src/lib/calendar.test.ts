import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';

import { hourRange, place, weekDays } from './calendar';

const NY = 'America/New_York';
const b = (start: string, end: string) => ({
  startsAt: DateTime.fromISO(start, { zone: NY }).toUTC().toISO()!,
  endsAt: DateTime.fromISO(end, { zone: NY }).toUTC().toISO()!,
});

describe('calendar layout', () => {
  it('week starts on Monday in the business timezone', () => {
    const days = weekDays(DateTime.fromISO('2026-11-12T10:00', { zone: NY }));
    expect(days[0]!.toISODate()).toBe('2026-11-09');
    expect(days[6]!.toISODate()).toBe('2026-11-15');
  });

  it('hour range spans opening hours', () => {
    expect(
      hourRange([
        { open: '09:00', close: '19:00' },
        { open: '08:30', close: '17:15' },
      ]),
    ).toEqual([8, 19]);
    expect(hourRange([])).toEqual([8, 19]);
  });

  it('places bookings by local time and splits overlaps into lanes', () => {
    const placed = place(
      [
        b('2026-11-10T09:00', '2026-11-10T09:45'),
        b('2026-11-10T09:30', '2026-11-10T10:00'),
        b('2026-11-10T11:00', '2026-11-10T12:00'),
      ],
      NY,
      8,
      19,
    );
    expect(placed.map((p) => [p.top, p.height, p.lane, p.lanes])).toEqual([
      [60, 45, 0, 2],
      [90, 30, 1, 2],
      [180, 60, 0, 1],
    ]);
  });
});
