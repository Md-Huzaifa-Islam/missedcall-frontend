'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MessagesSquare, PhoneCall } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/shell/app-shell';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import { phone, relativeTime } from '@/lib/format';
import { useCallbacks } from '@/lib/queries';
import { cn } from '@/lib/utils';

export default function CallbacksPage() {
  const list = useCallbacks();
  const qc = useQueryClient();
  const [show, setShow] = useState<'open' | 'all'>('open');
  const toggle = useMutation({
    mutationFn: (v: { id: string; done: boolean }) =>
      api(`/callbacks/${v.id}`, { method: 'PATCH', body: { done: v.done } }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['callbacks'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const rows = (list.data ?? []).filter((c) => show === 'all' || !c.done);

  return (
    <>
      <PageHeader
        title="Callbacks"
        description="Callers who asked for a phone call. Tick them off once you've called."
        actions={
          <div
            role="radiogroup"
            aria-label="Filter"
            className="inline-flex rounded-lg border bg-card p-0.5"
          >
            {(['open', 'all'] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={show === v}
                onClick={() => setShow(v)}
                className={cn(
                  'rounded-md px-3 py-1 text-sm capitalize text-muted-foreground',
                  show === v && 'bg-accent font-medium text-accent-foreground',
                )}
              >
                {v}
              </button>
            ))}
          </div>
        }
      />
      {list.isLoading ? (
        <Skeleton className="h-48" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={PhoneCall}
          title={show === 'open' ? 'No callbacks waiting' : 'No callbacks yet'}
          description="When a caller texts “call me back”, it shows up here."
        />
      ) : (
        <Card className="divide-y">
          {rows.map((c) => (
            <div
              key={c.id}
              className={cn('flex items-start gap-3 px-4 py-3', c.done && 'opacity-60')}
            >
              <input
                type="checkbox"
                className="mt-1 size-4 accent-[var(--primary)]"
                checked={c.done}
                onChange={(e) => toggle.mutate({ id: c.id, done: e.target.checked })}
                aria-label={`Mark callback for ${c.customerName ?? c.customerPhone} as ${c.done ? 'not done' : 'done'}`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className={cn('font-medium', c.done && 'line-through')}>
                    {c.customerName ?? phone(c.customerPhone ?? '')}
                  </span>
                  <a
                    href={`tel:${c.customerPhone}`}
                    className="text-sm text-primary hover:underline"
                  >
                    {phone(c.customerPhone ?? '')}
                  </a>
                </div>
                <p className="text-sm text-muted-foreground">{c.reason}</p>
                <p className="text-xs text-muted-foreground">
                  Preferred: <span className="font-medium text-foreground">{c.preferredTime}</span>{' '}
                  · requested {relativeTime(c.createdAt)}
                </p>
              </div>
              {c.conversationId && (
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/conversations/${c.conversationId}`}>
                    <MessagesSquare /> Thread
                  </Link>
                </Button>
              )}
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
