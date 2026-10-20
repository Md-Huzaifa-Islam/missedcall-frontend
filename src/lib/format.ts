import { DateTime } from 'luxon';

import type { ConversationStatus, Intent } from './types';

export const money = (cents: number, opts: { cents?: boolean } = {}) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: opts.cents && cents % 100 !== 0 ? 2 : 0,
    maximumFractionDigits: opts.cents ? 2 : 0,
  }).format(cents / 100);

/** "+15551234567" → "(555) 123-4567"; other countries stay E.164. */
export function phone(e164: string): string {
  const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164;
}

export const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;

export function duration(ms: number | null): string {
  if (ms === null) return '—';
  if (ms < 1000) return `${ms} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)} s`;
  return `${Math.round(ms / 60_000)} min`;
}

/** Relative change vs the previous period, or null when there is no baseline. */
export function delta(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return (current - previous) / previous;
}

export function relativeTime(iso: string, now = new Date()): string {
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 45) return 'just now';
  if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
  if (diff < 86_400) return `${Math.round(diff / 3600)}h ago`;
  if (diff < 7 * 86_400) return `${Math.round(diff / 86_400)}d ago`;
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(new Date(iso));
}

/** Times are shown in the business's timezone, whatever the viewer's browser uses. */
export const inZone = (iso: string, tz: string) => DateTime.fromISO(iso, { zone: tz });
export const timeLabel = (iso: string, tz: string) => inZone(iso, tz).toFormat('h:mm a');
export const dateTimeLabel = (iso: string, tz: string) =>
  inZone(iso, tz).toFormat('ccc d LLL, h:mm a');

export const STATUS_LABEL: Record<ConversationStatus, string> = {
  ACTIVE: 'Active',
  BOOKED: 'Booked',
  NEEDS_HUMAN: 'Needs you',
  CLOSED: 'Closed',
};
export const STATUS_VARIANT: Record<
  ConversationStatus,
  'default' | 'success' | 'warning' | 'secondary'
> = {
  ACTIVE: 'default',
  BOOKED: 'success',
  NEEDS_HUMAN: 'warning',
  CLOSED: 'secondary',
};

export const INTENT_LABEL: Record<Intent, string> = {
  BOOK: 'Book',
  RESCHEDULE: 'Reschedule',
  CANCEL: 'Cancel',
  FAQ: 'Question',
  CALLBACK_REQUEST: 'Callback',
  HUMAN: 'Human',
  OTHER: 'Other',
};

export const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

/** "45 min" / "1 h 30 min". */
export function minutes(n: number): string {
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** Monthly revenue a business recovers: missed calls/week × booking rate × average value × 4.33. */
export function roi(input: { missedPerWeek: number; avgValue: number; bookingRate: number }) {
  const bookingsPerMonth = input.missedPerWeek * input.bookingRate * (52 / 12);
  return { bookingsPerMonth, revenuePerMonth: bookingsPerMonth * input.avgValue };
}
