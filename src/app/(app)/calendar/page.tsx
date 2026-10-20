'use client';

import { Bot, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { DateTime } from 'luxon';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';

import { BookingDialog } from '@/components/calendar/booking-dialog';
import { NewBooking } from '@/components/calendar/new-booking';
import { PageHeader } from '@/components/shell/app-shell';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/input';
import { hourRange, place, sameLocalDay, weekDays } from '@/lib/calendar';
import { timeLabel } from '@/lib/format';
import { useBookings, useBusiness, useHours, useStaff } from '@/lib/queries';
import type { Booking } from '@/lib/types';
import { cn } from '@/lib/utils';

const PX_PER_MIN = 1.1;

function Column({
  items,
  tz,
  first,
  last,
  onPick,
}: {
  items: Booking[];
  tz: string;
  first: number;
  last: number;
  onPick: (b: Booking) => void;
}) {
  return (
    <div className="relative border-l" style={{ height: (last - first) * 60 * PX_PER_MIN }}>
      {Array.from({ length: last - first }, (_, i) => (
        <div
          key={i}
          className="absolute inset-x-0 border-t border-dashed border-border/70"
          style={{ top: i * 60 * PX_PER_MIN }}
        />
      ))}
      {place(items, tz, first, last).map(({ item: b, top, height, lane, lanes }) => (
        <button
          key={b.id}
          type="button"
          onClick={() => onPick(b)}
          data-testid="calendar-booking"
          className={cn(
            'absolute overflow-hidden rounded-md border px-1.5 py-1 text-left text-[11px] leading-tight shadow-xs transition hover:z-10 hover:shadow-md',
            b.source === 'AI' ? 'border-primary/40 bg-primary/12' : 'border-border bg-secondary',
            b.status === 'COMPLETED' && 'opacity-60',
          )}
          style={{
            top: top * PX_PER_MIN + 1,
            height: height * PX_PER_MIN - 2,
            left: `calc(${(lane / lanes) * 100}% + 2px)`,
            width: `calc(${100 / lanes}% - 4px)`,
          }}
          title={`${b.serviceName} · ${b.customerName} · ${b.staffName}`}
        >
          <div className="flex items-center gap-1 font-semibold">
            {b.source === 'AI' && <Bot className="size-3 shrink-0" aria-label="Booked by AI" />}
            <span className="truncate">{b.serviceName}</span>
          </div>
          <div className="truncate text-muted-foreground">
            {timeLabel(b.startsAt, tz)} · {b.customerName}
          </div>
          <div className="truncate text-muted-foreground">{b.staffName}</div>
        </button>
      ))}
    </div>
  );
}

function CalendarView() {
  const params = useSearchParams();
  const business = useBusiness();
  const staff = useStaff();
  const hours = useHours();
  const tz = business.data?.timezone ?? 'UTC';
  const [view, setView] = useState<'week' | 'day'>('week');
  const [anchor, setAnchor] = useState(() => DateTime.now().setZone(tz));
  const [staffId, setStaffId] = useState('');
  const [picked, setPicked] = useState<Booking | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => setAnchor((a) => a.setZone(tz)), [tz]);
  const days = view === 'week' ? weekDays(anchor) : [anchor.startOf('day')];
  const from = days[0]!.startOf('day');
  const to = days.at(-1)!.plus({ days: 1 }).startOf('day');
  const bookings = useBookings(from.toISO()!, to.toISO()!, staffId || undefined);
  const [first, last] = hourRange(hours.data ?? []);

  const focusId = params.get('booking');
  useEffect(() => {
    const b = bookings.data?.bookings.find((x) => x.id === focusId);
    if (b) setPicked(b);
  }, [focusId, bookings.data]);

  const activeStaff = useMemo(
    () => (staff.data ?? []).filter((s) => s.active && (!staffId || s.id === staffId)),
    [staff.data, staffId],
  );
  const title =
    view === 'week'
      ? `${days[0]!.toFormat('d LLL')} – ${days[6]!.toFormat('d LLL yyyy')}`
      : anchor.toFormat('cccc d LLLL yyyy');
  const step = (n: number) =>
    setAnchor((a) => a.plus(view === 'week' ? { weeks: n } : { days: n }));
  const total = bookings.data?.bookings.length ?? 0;
  const byAi = bookings.data?.bookings.filter((b) => b.source === 'AI').length ?? 0;

  return (
    <>
      <PageHeader
        title="Calendar"
        description={`${total} bookings ${view === 'week' ? 'this week' : 'today'} · ${byAi} by the assistant · times in ${tz}`}
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus /> New booking
          </Button>
        }
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" onClick={() => step(-1)} aria-label="Previous">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setAnchor(DateTime.now().setZone(tz))}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={() => step(1)} aria-label="Next">
            <ChevronRight />
          </Button>
        </div>
        <h2 className="text-sm font-semibold" aria-live="polite">
          {title}
        </h2>
        <div className="ml-auto flex items-center gap-2">
          <NativeSelect
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            aria-label="Staff"
            className="h-8 w-40"
          >
            <option value="">All staff</option>
            {staff.data?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </NativeSelect>
          <div
            role="radiogroup"
            aria-label="View"
            className="inline-flex rounded-lg border bg-card p-0.5"
          >
            {(['week', 'day'] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={view === v}
                onClick={() => setView(v)}
                className={cn(
                  'rounded-md px-3 py-1 text-sm capitalize text-muted-foreground',
                  view === v && 'bg-accent font-medium text-accent-foreground',
                )}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      <Card className="overflow-x-auto">
        <div className="min-w-[760px]">
          {/* Week: one column per day. Day: one column per staff member. */}
          <div
            className="sticky top-0 z-10 grid border-b bg-card text-xs"
            style={{
              gridTemplateColumns: `3.5rem repeat(${view === 'week' ? 7 : Math.max(activeStaff.length, 1)}, minmax(0, 1fr))`,
            }}
          >
            <div />
            {view === 'week'
              ? days.map((d) => (
                  <div
                    key={d.toISODate()}
                    className={cn(
                      'border-l px-2 py-2',
                      d.hasSame(DateTime.now().setZone(tz), 'day') && 'bg-accent/60 font-semibold',
                    )}
                  >
                    {d.toFormat('ccc d')}
                  </div>
                ))
              : activeStaff.map((s) => (
                  <div key={s.id} className="border-l px-2 py-2 font-medium">
                    {s.name}
                  </div>
                ))}
          </div>
          <div
            className="grid"
            style={{
              gridTemplateColumns: `3.5rem repeat(${view === 'week' ? 7 : Math.max(activeStaff.length, 1)}, minmax(0, 1fr))`,
            }}
          >
            <div
              className="relative text-[11px] text-muted-foreground"
              style={{ height: (last - first) * 60 * PX_PER_MIN }}
            >
              {Array.from({ length: last - first }, (_, i) => (
                <div
                  key={i}
                  className="absolute right-2 -translate-y-1/2"
                  style={{ top: i * 60 * PX_PER_MIN }}
                >
                  {i === 0 ? '' : DateTime.fromObject({ hour: first + i }).toFormat('h a')}
                </div>
              ))}
            </div>
            {view === 'week'
              ? days.map((d) => (
                  <Column
                    key={d.toISODate()}
                    items={(bookings.data?.bookings ?? []).filter((b) =>
                      sameLocalDay(b.startsAt, d),
                    )}
                    tz={tz}
                    first={first}
                    last={last}
                    onPick={setPicked}
                  />
                ))
              : activeStaff.map((s) => (
                  <Column
                    key={s.id}
                    items={(bookings.data?.bookings ?? []).filter((b) => b.staffId === s.id)}
                    tz={tz}
                    first={first}
                    last={last}
                    onPick={setPicked}
                  />
                ))}
          </div>
        </div>
      </Card>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Bot className="size-3" aria-hidden /> marks bookings made by the AI assistant.
      </p>
      <BookingDialog booking={picked} tz={tz} onClose={() => setPicked(null)} />
      <NewBooking open={creating} onOpenChange={setCreating} tz={tz} />
    </>
  );
}

export default function CalendarPage() {
  return (
    <Suspense>
      <CalendarView />
    </Suspense>
  );
}
