import { DateTime } from 'luxon';

/** Pure layout math for the calendar grid, in the business timezone. */

export interface Placed<T> {
  item: T;
  /** Minutes from the top of the visible grid. */
  top: number;
  height: number;
  /** Side-by-side lanes for overlapping items in the same column. */
  lane: number;
  lanes: number;
}

export function weekDays(anchor: DateTime): DateTime[] {
  const monday = anchor.startOf('week');
  return Array.from({ length: 7 }, (_, i) => monday.plus({ days: i }));
}

/** Visible hour range: the earliest opening to the latest closing (default 8–19). */
export function hourRange(hours: { open: string; close: string }[]): [number, number] {
  if (!hours.length) return [8, 19];
  const toH = (s: string, up: boolean) => {
    const [h, m] = s.split(':').map(Number);
    return up && m ? h! + 1 : h!;
  };
  return [
    Math.min(...hours.map((h) => toH(h.open, false))),
    Math.max(...hours.map((h) => toH(h.close, true))),
  ];
}

export function place<T extends { startsAt: string; endsAt: string }>(
  items: T[],
  tz: string,
  firstHour: number,
  lastHour: number,
): Placed<T>[] {
  const sorted = [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const placed = sorted.map((item) => {
    const s = DateTime.fromISO(item.startsAt, { zone: tz });
    const e = DateTime.fromISO(item.endsAt, { zone: tz });
    const startMin = s.hour * 60 + s.minute;
    const top = Math.max(0, startMin - firstHour * 60);
    const bottom = Math.min(
      (lastHour - firstHour) * 60,
      startMin + e.diff(s, 'minutes').minutes - firstHour * 60,
    );
    return {
      item,
      top,
      height: Math.max(15, bottom - top),
      lane: 0,
      lanes: 1,
      end: startMin + e.diff(s, 'minutes').minutes,
    };
  });
  // Greedy lanes within clusters of overlapping items.
  let cluster: typeof placed = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...cluster.map((p) => p.lane + 1));
    for (const p of cluster) p.lanes = lanes;
    cluster = [];
  };
  for (const p of placed) {
    if (p.top >= clusterEnd) flush();
    const used = new Set(cluster.filter((c) => c.top + c.height > p.top).map((c) => c.lane));
    let lane = 0;
    while (used.has(lane)) lane++;
    p.lane = lane;
    cluster.push(p);
    clusterEnd = Math.max(clusterEnd, p.top + p.height);
  }
  flush();
  return placed.map(({ end: _end, ...rest }) => rest);
}

export const sameLocalDay = (iso: string, day: DateTime) =>
  DateTime.fromISO(iso, { zone: day.zone }).hasSame(day, 'day');
