'use client';

import {
  ArrowLeft,
  Bot,
  CalendarCheck,
  Hand,
  Phone,
  PhoneMissed,
  Send,
  UserRound,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { use, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { AgentSteps } from '@/components/conversations/agent-steps';
import {
  ChannelBadge,
  IntentBadge,
  ModeBadge,
  StatusBadge,
} from '@/components/conversations/badges';
import { StatePanel } from '@/components/conversations/state-panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/api';
import { dateTimeLabel, duration, money, phone, timeLabel } from '@/lib/format';
import { useBusiness, useConversation, useConversationAction } from '@/lib/queries';
import type { Message } from '@/lib/types';
import { cn } from '@/lib/utils';

const SENDER_LABEL: Record<Message['sender'], string> = {
  CUSTOMER: 'Caller',
  AI: 'Assistant',
  HUMAN: 'Staff',
  SYSTEM: 'System',
};

export default function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const convo = useConversation(id);
  const business = useBusiness();
  const action = useConversationAction(id);
  const router = useRouter();
  const [reply, setReply] = useState('');
  const bottom = useRef<HTMLDivElement>(null);
  const tz = business.data?.timezone ?? 'UTC';
  const count = convo.data?.messages.length ?? 0;

  useEffect(() => {
    const el = bottom.current?.parentElement;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  if (convo.isError) {
    return (
      <div className="p-8 text-sm">
        Conversation not found.{' '}
        <Link href="/conversations" className="text-primary underline">
          Back to inbox
        </Link>
      </div>
    );
  }
  if (!convo.data) return <Skeleton className="m-6 h-96" />;
  const { conversation: c, customer, messages, steps, bookings, calls } = convo.data;
  const human = c.mode === 'HUMAN';
  const voice = c.channel === 'VOICE';
  const webCaller = !customer.phone.startsWith('+');

  const run = (input: Parameters<typeof action.mutate>[0], ok: string) =>
    action.mutate(input, {
      onSuccess: (res) => {
        toast.success(ok);
        if (input.action === 'reply') setReply('');
        // A reply to a call transcript is texted from the caller's SMS conversation.
        const next = (res as { conversationId?: string } | undefined)?.conversationId;
        if (next && next !== id) router.push(`/conversations/${next}`);
      },
      onError: (e) => toast.error(errorMessage(e)),
    });

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <section className="flex min-h-[70dvh] min-w-0 flex-1 flex-col lg:h-dvh" aria-label="Thread">
        <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <Button asChild variant="ghost" size="icon" aria-label="Back to conversations">
            <Link href="/conversations">
              <ArrowLeft />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate font-semibold">{customer.name ?? phone(customer.phone)}</h1>
            <div className="text-xs text-muted-foreground">
              {phone(customer.phone)}
              {customer.optedOut && ' · opted out (STOP)'}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <ChannelBadge channel={c.channel} />
            <StatusBadge status={c.status} />
            <ModeBadge mode={c.mode} />
            <IntentBadge intent={c.intent} />
          </div>
          <div className="ml-auto flex gap-2">
            {human ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => run({ action: 'handback' }, 'The assistant is answering again')}
                loading={action.isPending}
              >
                <Bot /> Hand back to AI
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() =>
                  run({ action: 'takeover' }, 'You have taken over; the assistant is paused')
                }
                loading={action.isPending}
              >
                <Hand /> Take over
              </Button>
            )}
            {c.status !== 'CLOSED' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => run({ action: 'close' }, 'Conversation closed')}
                aria-label="Close conversation"
              >
                <X />
              </Button>
            )}
          </div>
        </header>
        {c.needsHumanReason && c.status === 'NEEDS_HUMAN' && (
          <div className="border-b bg-warning/10 px-4 py-2 text-sm">
            <strong>Needs you:</strong> {c.needsHumanReason}
          </div>
        )}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
          {calls.map((call) =>
            call.kind === 'VOICE_AGENT' ? (
              <div
                key={call.id}
                className="mx-auto max-w-lg rounded-xl border bg-card px-4 py-3 text-sm"
                data-testid="voice-call-card"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Phone className="size-4 text-primary" aria-hidden />
                  <span className="font-medium">Answered by the AI receptionist</span>
                  <span className="text-xs text-muted-foreground">
                    {dateTimeLabel(call.createdAt, tz)}
                    {call.durationSec != null &&
                      ` · ${Math.floor(call.durationSec / 60)}:${String(call.durationSec % 60).padStart(2, '0')}`}
                    {call.endedAt ? '' : ' · in progress'}
                  </span>
                </div>
                {call.summary && <p className="mt-1.5 text-muted-foreground">{call.summary}</p>}
                <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {call.endedReason && <span>Ended: {call.endedReason.replaceAll('-', ' ')}</span>}
                  {call.recordingUrl && (
                    <a
                      href={call.recordingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary underline"
                    >
                      Recording
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div key={call.id} className="flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                  <PhoneMissed className="size-3" aria-hidden /> Missed call ({call.status}) ·{' '}
                  {dateTimeLabel(call.createdAt, tz)}
                  {call.firstResponseMs !== null &&
                    ` · texted back in ${duration(call.firstResponseMs)}`}
                </span>
              </div>
            ),
          )}
          {messages.map((m) => {
            const out = m.direction === 'OUT';
            return (
              <div
                key={m.id}
                className={cn('flex', out ? 'justify-end' : 'justify-start')}
                data-testid="message"
              >
                <div className="max-w-[80%]">
                  <div
                    className={cn(
                      'whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm',
                      out ? 'rounded-br-sm' : 'rounded-bl-sm',
                      m.sender === 'CUSTOMER' && 'bubble-in',
                      m.sender === 'AI' && 'bubble-out',
                      m.sender === 'HUMAN' && 'bg-foreground text-background',
                      m.sender === 'SYSTEM' && 'border bg-card text-muted-foreground',
                    )}
                  >
                    {m.body}
                  </div>
                  <div
                    className={cn(
                      'mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground',
                      out && 'justify-end',
                    )}
                  >
                    {m.sender === 'HUMAN' ? (
                      <UserRound className="size-3" aria-hidden />
                    ) : m.sender === 'AI' ? (
                      <Bot className="size-3" aria-hidden />
                    ) : null}
                    {SENDER_LABEL[m.sender]} · {timeLabel(m.createdAt, tz)}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottom} />
        </div>
        <form
          className="border-t p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (reply.trim()) run({ action: 'reply', body: reply.trim() }, 'Sent');
          }}
        >
          {voice ? (
            <p className="mb-2 text-xs text-muted-foreground">
              {webCaller
                ? 'This was a web call, so there is no number to text.'
                : 'This is a call transcript. A reply is texted to the caller and continues in their SMS conversation.'}
            </p>
          ) : (
            !human && (
              <p className="mb-2 text-xs text-muted-foreground">
                Sending a message takes over the conversation and pauses the assistant.
              </p>
            )
          )}
          <div className="flex gap-2">
            <Textarea
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder={
                customer.optedOut ? 'This customer opted out of texts' : 'Reply as staff…'
              }
              disabled={customer.optedOut || (voice && webCaller)}
              className="min-h-10 resize-none"
              rows={2}
              aria-label="Reply"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <Button
              type="submit"
              disabled={!reply.trim() || customer.optedOut}
              loading={action.isPending && action.variables?.action === 'reply'}
              aria-label="Send"
            >
              <Send />
            </Button>
          </div>
        </form>
      </section>

      <aside
        className="w-full shrink-0 space-y-5 overflow-y-auto border-t p-4 lg:h-dvh lg:w-96 lg:border-l lg:border-t-0"
        aria-label="Agent internals"
      >
        <div>
          <h2 className="mb-2 text-sm font-semibold">Collected details</h2>
          <StatePanel state={c.state} intent={c.intent} />
          <p className="mt-2 text-xs text-muted-foreground">
            {c.agentTurns} of 12 assistant turns used
          </p>
        </div>
        {bookings.length > 0 && (
          <div>
            <h2 className="mb-2 text-sm font-semibold">Bookings</h2>
            <ul className="space-y-1.5">
              {bookings.map((b) => (
                <li key={b.id} className="flex items-start gap-2 rounded-md border p-2 text-sm">
                  <CalendarCheck
                    className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">
                      {b.service} · {b.staff}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {b.label} · {money(b.priceCents)}
                    </div>
                  </div>
                  <Badge variant={b.status === 'CONFIRMED' ? 'success' : 'secondary'}>
                    {b.status.toLowerCase()}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <h2 className="mb-2 text-sm font-semibold">Agent tool calls</h2>
          <AgentSteps steps={steps} compact />
        </div>
      </aside>
    </div>
  );
}
