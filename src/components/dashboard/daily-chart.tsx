'use client';

import { DateTime } from 'luxon';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { cn } from '@/lib/utils';

export interface DayPoint {
  date: string;
  missedCalls: number;
  bookings: number;
}

const SERIES = [
  { key: 'missedCalls', label: 'Missed calls', color: 'var(--series-1)' },
  { key: 'bookings', label: 'Bookings recovered', color: 'var(--series-2)' },
] as const;

const dayLabel = (d: string, long = false) =>
  DateTime.fromISO(d).toFormat(long ? 'ccc d LLL' : 'd LLL');

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { dataKey: string; value: number }[];
  label?: string;
}) {
  if (!active || !payload?.length || !label) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-medium">{dayLabel(label, true)}</div>
      {SERIES.map((s) => (
        <div key={s.key} className="flex items-center gap-2">
          <span className="size-2 rounded-sm" style={{ background: s.color }} aria-hidden />
          <span className="text-muted-foreground">{s.label}</span>
          <span className="ml-auto pl-3 font-medium tabular-nums">
            {payload.find((p) => p.dataKey === s.key)?.value ?? 0}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Missed calls vs bookings per day: same unit, one axis, grouped bars with a 2px gap. */
export function DailyChart({ data }: { data: DayPoint[] }) {
  const [table, setTable] = useState(false);
  const thick = data.length <= 7 ? 22 : 8;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        {SERIES.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
            {s.label}
          </span>
        ))}
        <button
          type="button"
          onClick={() => setTable((t) => !t)}
          className="ml-auto underline-offset-2 hover:underline"
          aria-pressed={table}
        >
          {table ? 'Show chart' : 'Show table'}
        </button>
      </div>
      {table ? (
        <div className="max-h-64 overflow-auto rounded-md border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-1.5 font-medium">Day</th>
                <th className="px-3 py-1.5 text-right font-medium">Missed calls</th>
                <th className="px-3 py-1.5 text-right font-medium">Bookings recovered</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.date} className="border-t">
                  <td className="px-3 py-1.5">{dayLabel(d.date, true)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{d.missedCalls}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{d.bookings}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className={cn('h-64 w-full')}
          role="img"
          aria-label={`Missed calls and bookings recovered per day, last ${data.length} days`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              barGap={2}
              barCategoryGap={data.length <= 7 ? '30%' : '18%'}
              margin={{ top: 4, right: 4, bottom: 0, left: -18 }}
            >
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
              <XAxis
                dataKey="date"
                tickFormatter={(d: string) => dayLabel(d)}
                tickLine={false}
                axisLine={{ stroke: 'var(--border)' }}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                interval={data.length > 10 ? 'preserveStartEnd' : 0}
                minTickGap={16}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                width={40}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ fill: 'var(--accent)', opacity: 0.5 }}
              />
              {SERIES.map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.label}
                  fill={s.color}
                  maxBarSize={thick}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
