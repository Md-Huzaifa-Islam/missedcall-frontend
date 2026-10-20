'use client';

import { Input } from '@/components/ui/input';
import { WEEKDAYS } from '@/lib/format';

export interface WeekRow {
  weekday: number;
  open: boolean;
  start: string;
  end: string;
}

export const toRows = (hours: { weekday: number; start: string; end: string }[]): WeekRow[] =>
  [1, 2, 3, 4, 5, 6, 7].map((weekday) => {
    const h = hours.find((x) => x.weekday === weekday);
    return h
      ? { weekday, open: true, start: h.start, end: h.end }
      : { weekday, open: false, start: '09:00', end: '17:00' };
  });

export const fromRows = (rows: WeekRow[]) =>
  rows.filter((r) => r.open).map(({ weekday, start, end }) => ({ weekday, start, end }));

/** Seven rows of open/closed + from/to. */
export function HoursEditor({
  rows,
  onChange,
  idPrefix,
}: {
  rows: WeekRow[];
  onChange: (rows: WeekRow[]) => void;
  idPrefix: string;
}) {
  const set = (i: number, patch: Partial<WeekRow>) =>
    onChange(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="divide-y rounded-md border">
      {rows.map((r, i) => {
        const bad = r.open && r.end <= r.start;
        return (
          <div key={r.weekday} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
            <label className="flex w-32 items-center gap-2" htmlFor={`${idPrefix}-${r.weekday}`}>
              <input
                id={`${idPrefix}-${r.weekday}`}
                type="checkbox"
                className="size-4 accent-[var(--primary)]"
                checked={r.open}
                onChange={(e) => set(i, { open: e.target.checked })}
              />
              {WEEKDAYS[r.weekday - 1]}
            </label>
            {r.open ? (
              <div className="flex items-center gap-2">
                <Input
                  type="time"
                  step={900}
                  value={r.start}
                  onChange={(e) => set(i, { start: e.target.value })}
                  className="h-8 w-28"
                  aria-label={`${WEEKDAYS[r.weekday - 1]} from`}
                  aria-invalid={bad}
                />
                <span className="text-muted-foreground">to</span>
                <Input
                  type="time"
                  step={900}
                  value={r.end}
                  onChange={(e) => set(i, { end: e.target.value })}
                  className="h-8 w-28"
                  aria-label={`${WEEKDAYS[r.weekday - 1]} to`}
                  aria-invalid={bad}
                />
                {bad && <span className="text-xs text-destructive">End must be after start</span>}
              </div>
            ) : (
              <span className="text-muted-foreground">Closed</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
