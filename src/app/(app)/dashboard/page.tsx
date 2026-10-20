'use client';

import {
  AlertTriangle,
  CalendarCheck,
  CircleDollarSign,
  MessagesSquare,
  PhoneMissed,
  Reply,
  Timer,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { DailyChart } from '@/components/dashboard/daily-chart';
import { KpiTile } from '@/components/dashboard/kpi-tile';
import { PageHeader } from '@/components/shell/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { delta, duration, money, percent, phone, relativeTime } from '@/lib/format';
import { useConversations, useDashboard, useNotifications } from '@/lib/queries';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
  const [range, setRange] = useState<7 | 30>(7);
  const dash = useDashboard(range);
  const needsYou = useConversations({ status: 'NEEDS_HUMAN', page: 1 });
  const notes = useNotifications();
  const k = dash.data?.kpis;
  const p = dash.data?.previous;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Calls your team couldn't take, and what the assistant recovered."
        actions={
          <div
            role="radiogroup"
            aria-label="Range"
            className="inline-flex rounded-lg border bg-card p-0.5"
          >
            {([7, 30] as const).map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={range === r}
                onClick={() => setRange(r)}
                className={cn(
                  'rounded-md px-3 py-1 text-sm text-muted-foreground',
                  range === r && 'bg-accent font-medium text-accent-foreground',
                )}
              >
                {r} days
              </button>
            ))}
          </div>
        }
      />

      {dash.data && dash.data.needsHuman > 0 && (
        <Link
          href="/conversations?status=NEEDS_HUMAN"
          className="mb-4 flex items-center gap-2 rounded-lg border border-warning/50 bg-warning/10 px-4 py-2.5 text-sm hover:bg-warning/15"
        >
          <AlertTriangle className="size-4" aria-hidden />
          <span>
            <strong>{dash.data.needsHuman}</strong> conversation
            {dash.data.needsHuman === 1 ? ' needs' : 's need'} you
          </span>
          <span className="ml-auto text-muted-foreground">Open inbox →</span>
        </Link>
      )}

      <section
        aria-label="Key numbers"
        className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6"
      >
        {k && p ? (
          <>
            <KpiTile
              label="Missed calls"
              icon={PhoneMissed}
              value={String(k.missedCalls)}
              change={delta(k.missedCalls, p.missedCalls)}
              goodWhenUp={false}
            />
            <KpiTile
              label="Conversations"
              icon={MessagesSquare}
              value={String(k.conversationsStarted)}
              change={delta(k.conversationsStarted, p.conversationsStarted)}
            />
            <KpiTile
              label="Response rate"
              icon={Reply}
              value={percent(k.responseRate)}
              change={delta(k.responseRate, p.responseRate)}
              hint="callers who replied"
            />
            <KpiTile
              label="Bookings recovered"
              icon={CalendarCheck}
              value={String(k.bookingsRecovered)}
              change={delta(k.bookingsRecovered, p.bookingsRecovered)}
            />
            <KpiTile
              label="Recovered revenue"
              icon={CircleDollarSign}
              value={money(k.recoveredRevenueCents)}
              change={delta(k.recoveredRevenueCents, p.recoveredRevenueCents)}
              hint="est. from service prices"
            />
            <KpiTile
              label="First response"
              icon={Timer}
              value={duration(k.avgFirstResponseMs)}
              change={
                k.avgFirstResponseMs && p.avgFirstResponseMs
                  ? delta(k.avgFirstResponseMs, p.avgFirstResponseMs)
                  : 0
              }
              goodWhenUp={false}
              hint="avg, missed call → SMS"
            />
          </>
        ) : (
          Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[106px] rounded-xl" />)
        )}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Missed calls and bookings recovered</CardTitle>
          </CardHeader>
          <CardContent>
            {dash.data ? <DailyChart data={dash.data.series} /> : <Skeleton className="h-64" />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Needs you</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/conversations?status=NEEDS_HUMAN">All</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-1">
            {needsYou.data?.conversations.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nothing waiting. The assistant has it covered.
              </p>
            )}
            {needsYou.data?.conversations.slice(0, 5).map((c) => (
              <Link
                key={c.id}
                href={`/conversations/${c.id}`}
                className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-accent"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">
                    {c.customerName ?? phone(c.customerPhone)}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{c.preview}</div>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {relativeTime(c.lastMessageAt)}
                </span>
              </Link>
            ))}
            <div className="flex gap-3 border-t pt-3 text-sm">
              <div className="flex-1">
                <div className="text-xs text-muted-foreground">Bookings today</div>
                <div className="font-semibold tabular-nums">{dash.data?.bookingsToday ?? '–'}</div>
              </div>
              <div className="flex-1">
                <div className="text-xs text-muted-foreground">Open callbacks</div>
                <Link href="/callbacks" className="font-semibold tabular-nums hover:underline">
                  {dash.data?.openCallbacks ?? '–'}
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {notes.data?.notifications.slice(0, 8).map((n) => (
              <li key={n.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="w-36 shrink-0 font-medium">{n.title}</span>
                {n.link ? (
                  <Link
                    href={n.link}
                    className="min-w-0 flex-1 truncate text-muted-foreground hover:text-foreground hover:underline"
                  >
                    {n.body}
                  </Link>
                ) : (
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">{n.body}</span>
                )}
                <span className="shrink-0 text-xs text-muted-foreground">
                  {relativeTime(n.createdAt)}
                </span>
              </li>
            ))}
            {notes.data?.notifications.length === 0 && (
              <li className="py-2 text-sm text-muted-foreground">No activity yet.</li>
            )}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}
