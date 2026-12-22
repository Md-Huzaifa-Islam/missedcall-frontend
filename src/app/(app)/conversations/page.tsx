'use client';

import { Inbox, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import {
  ChannelBadge,
  IntentBadge,
  ModeBadge,
  StatusBadge,
} from '@/components/conversations/badges';
import { PageHeader } from '@/components/shell/app-shell';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { phone, relativeTime, STATUS_LABEL } from '@/lib/format';
import { useConversations } from '@/lib/queries';
import type { ConversationStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

const TABS: (ConversationStatus | 'ALL')[] = ['ALL', 'NEEDS_HUMAN', 'ACTIVE', 'BOOKED', 'CLOSED'];

function Inbox_() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const status = (params.get('status') as ConversationStatus | null) ?? undefined;
  const page = Number(params.get('page') ?? 1);
  const [q, setQ] = useState(params.get('q') ?? '');
  const [debounced, setDebounced] = useState(q);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  const list = useConversations({ status, q: debounced || undefined, page });
  const total = list.data?.total ?? 0;
  const counts = list.data?.counts;

  const go = (next: Record<string, string | undefined>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    router.replace(`${pathname}?${sp}`);
  };

  return (
    <>
      <PageHeader
        title="Conversations"
        description="Every missed caller the assistant texted. Updates live."
      />
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1">
          {TABS.map((t) => {
            const active = (t === 'ALL' && !status) || t === status;
            const n = counts
              ? t === 'ALL'
                ? Object.values(counts).reduce((a, b) => a + b, 0)
                : counts[t]
              : undefined;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => go({ status: t === 'ALL' ? undefined : t, page: undefined })}
                className={cn(
                  'rounded-md px-2.5 py-1 text-sm text-muted-foreground hover:bg-accent',
                  active && 'bg-accent font-medium text-accent-foreground',
                )}
              >
                {t === 'ALL' ? 'All' : STATUS_LABEL[t]}
                {n !== undefined && (
                  <span className="ml-1.5 tabular-nums text-xs opacity-70">{n}</span>
                )}
              </button>
            );
          })}
        </div>
        <div className="relative sm:ml-auto sm:w-64">
          <Search
            className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or number"
            className="pl-8"
            aria-label="Search conversations"
          />
        </div>
      </div>

      {list.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : total === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No conversations"
          description="Missed callers appear here as soon as the assistant texts them. Try the phone simulator."
        />
      ) : (
        <Card className="divide-y overflow-hidden">
          {list.data?.conversations.map((c) => (
            <Link
              key={c.id}
              href={`/conversations/${c.id}`}
              className="flex items-center gap-3 px-4 py-3 hover:bg-accent/60"
              data-testid="conversation-row"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-medium">
                    {c.customerName ?? phone(c.customerPhone)}
                  </span>
                  {c.customerName && (
                    <span className="hidden text-xs text-muted-foreground sm:inline">
                      {phone(c.customerPhone)}
                    </span>
                  )}
                  {c.optedOut && <span className="text-xs text-muted-foreground">· opted out</span>}
                </div>
                <div className="truncate text-sm text-muted-foreground">{c.preview}</div>
              </div>
              <div className="hidden shrink-0 items-center gap-1.5 md:flex">
                <ChannelBadge channel={c.channel} />
                <IntentBadge intent={c.intent} />
                <ModeBadge mode={c.mode} />
              </div>
              <StatusBadge status={c.status} />
              <span className="w-16 shrink-0 text-right text-xs text-muted-foreground">
                {relativeTime(c.lastMessageAt)}
              </span>
            </Link>
          ))}
        </Card>
      )}
      {total > 30 && (
        <div className="mt-3 flex items-center justify-end gap-2 text-sm text-muted-foreground">
          <span>
            {(page - 1) * 30 + 1}–{Math.min(page * 30, total)} of {total}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => go({ page: String(page - 1) })}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page * 30 >= total}
            onClick={() => go({ page: String(page + 1) })}
          >
            Next
          </Button>
        </div>
      )}
    </>
  );
}

export default function ConversationsPage() {
  return (
    <Suspense>
      <Inbox_ />
    </Suspense>
  );
}
