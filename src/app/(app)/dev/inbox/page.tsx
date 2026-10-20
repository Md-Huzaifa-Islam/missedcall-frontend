'use client';

import { useQuery } from '@tanstack/react-query';
import { Mail } from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/shell/app-shell';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/api';
import { relativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';

interface EmailRow {
  id: string;
  toAddress: string;
  subject: string;
  tag: string | null;
  createdAt: string;
}

/** Mock email provider's outbox: owner notifications and daily summaries. */
export default function DevInboxPage() {
  const list = useQuery({
    queryKey: ['dev-inbox'],
    queryFn: () => api<{ emails: EmailRow[] }>('/dev/inbox'),
    refetchInterval: 5_000,
    retry: false,
  });
  const [openId, setOpenId] = useState<string | null>(null);
  const selected = openId ?? list.data?.emails[0]?.id ?? null;
  const email = useQuery({
    queryKey: ['dev-inbox', selected],
    enabled: Boolean(selected),
    queryFn: () =>
      api<{ email: EmailRow & { html: string; text: string } }>(`/dev/inbox/${selected}`).then(
        (r) => r.email,
      ),
  });

  if (list.error instanceof ApiError && list.error.status === 404) {
    return (
      <>
        <PageHeader title="Dev inbox" />
        <EmptyState
          icon={Mail}
          title="Real email is on"
          description="The dev inbox only exists with the mock email provider. Emails are going out through Resend."
        />
      </>
    );
  }
  return (
    <>
      <PageHeader
        title="Dev inbox"
        description="Emails the mock provider would have sent to you (booking alerts, hand-offs, daily summaries)."
      />
      {list.isLoading ? (
        <Skeleton className="h-96" />
      ) : !list.data?.emails.length ? (
        <EmptyState
          icon={Mail}
          title="No emails yet"
          description="Book something in the simulator or send today's summary from Reports."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
          <Card className="max-h-[75dvh] divide-y overflow-y-auto">
            {list.data.emails.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setOpenId(e.id)}
                aria-current={selected === e.id}
                className={cn(
                  'block w-full px-3 py-2.5 text-left hover:bg-accent/60',
                  selected === e.id && 'bg-accent',
                )}
              >
                <div className="flex items-center gap-2">
                  {e.tag && (
                    <Badge variant={e.tag === 'daily-summary' ? 'default' : 'secondary'}>
                      {e.tag}
                    </Badge>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {relativeTime(e.createdAt)}
                  </span>
                </div>
                <div className="mt-1 line-clamp-2 text-sm font-medium">{e.subject}</div>
                <div className="truncate text-xs text-muted-foreground">to {e.toAddress}</div>
              </button>
            ))}
          </Card>
          <Card className="overflow-hidden">
            {email.data ? (
              // Sandboxed: the email HTML is rendered with no scripts and no access to this page.
              <iframe
                title={email.data.subject}
                srcDoc={email.data.html}
                sandbox=""
                className="h-[75dvh] w-full bg-white"
              />
            ) : (
              <Skeleton className="h-[75dvh]" />
            )}
          </Card>
        </div>
      )}
    </>
  );
}
