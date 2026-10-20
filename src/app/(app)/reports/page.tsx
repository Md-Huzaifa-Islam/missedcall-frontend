'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/shell/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import { duration, INTENT_LABEL, money, percent, STATUS_LABEL } from '@/lib/format';
import { useDailySummaries, useReportSummary } from '@/lib/queries';
import type { Intent, SummaryPayload } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Single-series magnitude bars: one hue, sorted, value labels in text ink. */
function Bars({ rows }: { rows: { label: string; n: number; extra?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[8rem_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-muted-foreground">{r.label}</span>
          <div
            className="h-3.5 rounded-r-[4px] bg-[var(--series-1)]"
            style={{ width: `${Math.max(2, (r.n / max) * 100)}%` }}
            aria-hidden
          />
          <span className="tabular-nums">
            {r.n}
            {r.extra && <span className="ml-1.5 text-xs text-muted-foreground">{r.extra}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

function SummaryCard({ s, title }: { s: SummaryPayload; title: string }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="mb-2 text-sm font-semibold">{title}</div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-muted-foreground">Missed calls</dt>
          <dd className="font-semibold tabular-nums">{s.missedCalls}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Bookings</dt>
          <dd className="font-semibold tabular-nums">
            {s.bookingsMade}{' '}
            <span className="text-xs font-normal text-muted-foreground">
              {money(s.bookedRevenueCents)}
            </span>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Callbacks</dt>
          <dd className="font-semibold tabular-nums">{s.callbacksRequested}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Unresolved</dt>
          <dd className="font-semibold tabular-nums">{s.unresolved.length}</dd>
        </div>
      </dl>
      {s.unresolved.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {s.unresolved.slice(0, 8).map((u) => (
            <li key={u.conversationId}>
              <Link
                href={`/conversations/${u.conversationId}`}
                className="rounded-full border px-2 py-0.5 hover:bg-accent"
              >
                {u.customer}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ReportsPage() {
  const [range, setRange] = useState<7 | 30>(30);
  const report = useReportSummary(range);
  const daily = useDailySummaries();
  const qc = useQueryClient();
  const sendNow = useMutation({
    mutationFn: () => api('/dev/daily-summary', { method: 'POST' }),
    onSuccess: () => {
      toast.success("Today's summary sent. Open the dev inbox to read the email.");
      void qc.invalidateQueries({ queryKey: ['daily-summaries'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const k = report.data?.kpis;

  return (
    <>
      <PageHeader
        title="Reports"
        description="What the assistant handled, and the daily summary emailed at 7 PM."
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
      {!report.data || !k ? (
        <Skeleton className="h-64" />
      ) : (
        <>
          <Card className="mb-4">
            <CardContent className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ['Missed calls', String(k.missedCalls)],
                ['Conversations', String(k.conversationsStarted)],
                ['Response rate', percent(k.responseRate)],
                ['Bookings recovered', String(k.bookingsRecovered)],
                ['Recovered revenue', money(k.recoveredRevenueCents)],
                ['Avg first response', duration(k.avgFirstResponseMs)],
              ].map(([label, value]) => (
                <div key={label}>
                  <div className="text-xs text-muted-foreground">{label}</div>
                  <div className="text-xl font-semibold tabular-nums">{value}</div>
                </div>
              ))}
            </CardContent>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>What callers wanted</CardTitle>
                <CardDescription>Detected intent per conversation</CardDescription>
              </CardHeader>
              <CardContent>
                <Bars
                  rows={[...report.data.intents]
                    .sort((a, b) => b.n - a.n)
                    .map((i) => ({
                      label: INTENT_LABEL[i.intent as Intent] ?? 'No reply',
                      n: i.n,
                    }))}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Top services booked by the assistant</CardTitle>
                <CardDescription>Bookings and their value</CardDescription>
              </CardHeader>
              <CardContent>
                {report.data.topServices.length ? (
                  <Bars
                    rows={report.data.topServices.map((t) => ({
                      label: t.service,
                      n: t.n,
                      extra: money(t.revenueCents),
                    }))}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">No bookings in this range.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Conversation outcomes</CardTitle>
              </CardHeader>
              <CardContent>
                <Bars
                  rows={[...report.data.statuses]
                    .sort((a, b) => b.n - a.n)
                    .map((s) => ({ label: STATUS_LABEL[s.status], n: s.n }))}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Agent</CardTitle>
                <CardDescription>Every tool call is validated on the server</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-muted-foreground">Tool calls</div>
                  <div className="text-xl font-semibold tabular-nums">
                    {report.data.agent.toolCalls}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Replies blocked by guardrails</div>
                  <div className="text-xl font-semibold tabular-nums">
                    {report.data.agent.guardrailBlocks}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}

      <Card className="mt-4">
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Daily summaries</CardTitle>
            <CardDescription>Emailed to the owner at 7 PM business time.</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/dev/inbox">
                <Mail /> Dev inbox
              </Link>
            </Button>
            <Button size="sm" onClick={() => sendNow.mutate()} loading={sendNow.isPending}>
              Send today&apos;s now
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {daily.data && (
            <SummaryCard
              s={daily.data.today}
              title={`Today so far (${daily.data.today.localDate})`}
            />
          )}
          {daily.data?.summaries.map((s) => (
            <SummaryCard key={s.id} s={s.payload} title={s.localDate} />
          ))}
        </CardContent>
      </Card>
    </>
  );
}
