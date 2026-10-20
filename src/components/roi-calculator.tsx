'use client';

import { useState } from 'react';

import { money, roi } from '@/lib/format';

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format: (v: number) => string;
}) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <output htmlFor={id} className="tabular-nums text-muted-foreground">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="accent-[var(--primary)]"
      />
    </div>
  );
}

/** Missed calls/week × average booking value × share recovered. */
export function RoiCalculator() {
  const [missed, setMissed] = useState(15);
  const [value, setValue] = useState(60);
  const [rate, setRate] = useState(0.4);
  const r = roi({ missedPerWeek: missed, avgValue: value, bookingRate: rate });
  return (
    <div className="grid gap-6 rounded-2xl border bg-card p-6 shadow-sm md:grid-cols-2">
      <div className="grid gap-5">
        <Slider
          id="roi-missed"
          label="Missed calls per week"
          value={missed}
          min={1}
          max={100}
          step={1}
          onChange={setMissed}
          format={String}
        />
        <Slider
          id="roi-value"
          label="Average booking value"
          value={value}
          min={10}
          max={500}
          step={5}
          onChange={setValue}
          format={(v) => money(v * 100)}
        />
        <Slider
          id="roi-rate"
          label="Callers who book after a text"
          value={rate}
          min={0.1}
          max={0.8}
          step={0.05}
          onChange={setRate}
          format={(v) => `${Math.round(v * 100)}%`}
        />
      </div>
      <div
        className="flex flex-col justify-center rounded-xl bg-accent p-6 text-accent-foreground"
        aria-live="polite"
      >
        <div className="text-sm">Revenue recovered per month</div>
        <div
          className="text-4xl font-semibold tabular-nums tracking-tight"
          data-testid="roi-result"
        >
          {money(Math.round(r.revenuePerMonth) * 100)}
        </div>
        <div className="mt-1 text-sm opacity-80">
          ≈ {Math.round(r.bookingsPerMonth)} extra bookings a month,{' '}
          {money(Math.round(r.revenuePerMonth * 12) * 100)} a year
        </div>
        <p className="mt-4 text-xs opacity-70">
          Your own numbers: missed calls per week × average booking value × share of callers who
          book after a text.
        </p>
      </div>
    </div>
  );
}
