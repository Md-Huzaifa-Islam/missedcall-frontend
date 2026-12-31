'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ExternalLink,
  MessageSquare,
  Phone,
  PhoneMissed,
  RefreshCw,
  Send,
  Smartphone,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Suspense, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Logo } from '@/components/brand';
import { AgentSteps } from '@/components/conversations/agent-steps';
import { IntentBadge, ModeBadge, StatusBadge } from '@/components/conversations/badges';
import { StatePanel } from '@/components/conversations/state-panel';
import { VoiceCall } from '@/components/simulator/voice-call';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, NativeSelect } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import { phone, timeLabel } from '@/lib/format';
import { isWaiting, randomCaller, suggestions } from '@/lib/simulator';
import type { SimThread } from '@/lib/types';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 'mc-sim-caller';

function Simulator() {
  const params = useSearchParams();
  const session = useSession();
  const businesses = useQuery({
    queryKey: ['sim-businesses'],
    queryFn: () =>
      api<{
        businesses: {
          id: string;
          name: string;
          type: string;
          phoneNumber: string;
          timezone: string;
        }[];
      }>('/simulator/businesses'),
  });
  const [businessId, setBusinessId] = useState('');
  const [caller, setCaller] = useState('');
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'sms' | 'voice'>(
    params.get('mode') === 'voice' ? 'voice' : 'sms',
  );
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      // storage unavailable (private mode): use a fresh number
    }
    setCaller(stored ?? randomCaller());
  }, []);
  useEffect(() => {
    try {
      if (caller) localStorage.setItem(STORAGE_KEY, caller);
    } catch {
      // ignore
    }
  }, [caller]);
  useEffect(() => {
    const list = businesses.data?.businesses;
    if (!list?.length || businessId) return;
    setBusinessId(list.find((b) => b.id === params.get('business'))?.id ?? list[0]!.id);
  }, [businesses.data, businessId, params]);

  const biz = businesses.data?.businesses.find((b) => b.id === businessId);
  const thread = useQuery({
    queryKey: ['sim-thread', businessId, caller],
    enabled: Boolean(businessId && caller),
    queryFn: () =>
      api<SimThread>(
        `/simulator/thread?businessId=${businessId}&phone=${encodeURIComponent(caller)}`,
      ),
    refetchInterval: (q) => (q.state.data && isWaiting(q.state.data.messages) ? 600 : 2_500),
  });
  const messages = thread.data?.messages ?? [];
  const waiting = isWaiting(messages);
  const conv = thread.data?.internals?.conversation;

  useEffect(() => {
    const el = bottom.current?.parentElement;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages.length, waiting]);

  const callMiss = useMutation({
    mutationFn: () =>
      api<{ result: { kind: string } }>('/simulator/call', {
        method: 'POST',
        body: { businessId, phone: caller },
      }),
    onSuccess: (r) => {
      if (r.result.kind === 'opted-out')
        toast.message('This number texted STOP, so no text is sent. Reply START to opt back in.');
      else if (r.result.kind === 'reused')
        toast.message('Called again within 30 minutes: the open conversation continues.');
      void thread.refetch();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const send = useMutation({
    mutationFn: (body: string) =>
      api('/simulator/sms', { method: 'POST', body: { businessId, phone: caller, body } }),
    onSuccess: () => {
      setText('');
      void thread.refetch();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const newCaller = () => {
    setCaller(randomCaller());
    setText('');
  };

  return (
    <div className="min-h-dvh">
      <header className="flex items-center gap-3 border-b px-4 py-3 sm:px-6">
        <Logo />
        <Badge variant="secondary" className="hidden sm:inline-flex">
          Phone simulator
        </Badge>
        <div className="ml-auto flex items-center gap-2">
          {session.status === 'authenticated' ? (
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard">
                <ArrowLeft /> Dashboard
              </Link>
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link href="/login">Owner sign-in</Link>
            </Button>
          )}
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,380px)_1fr]">
        <div className="space-y-4">
          <Card>
            <CardContent className="grid gap-3 p-4">
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="tablist">
                {(
                  [
                    ['sms', 'Missed call + SMS', MessageSquare],
                    ['voice', 'Voice call', Phone],
                  ] as const
                ).map(([m, label, Icon]) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => setMode(m)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-muted-foreground',
                      mode === m && 'bg-background text-foreground shadow-sm',
                    )}
                    data-testid={`mode-${m}`}
                  >
                    <Icon className="size-4" aria-hidden /> {label}
                  </button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                {mode === 'sms'
                  ? 'Play a customer whose call the business missed. Everything below runs the real pipeline; only the phone network is simulated.'
                  : 'Call the business and the AI receptionist answers: the same booking agent and guardrails as SMS, spoken. With Vapi connected, this runs on a real phone number.'}
              </p>
              <label className="grid gap-1.5 text-sm font-medium" htmlFor="sim-business">
                Business you called
                <NativeSelect
                  id="sim-business"
                  value={businessId}
                  onChange={(e) => setBusinessId(e.target.value)}
                >
                  {businesses.data?.businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} · {phone(b.phoneNumber)}
                    </option>
                  ))}
                </NativeSelect>
              </label>
              <label className="grid gap-1.5 text-sm font-medium" htmlFor="sim-caller">
                Your (fake) number
                <div className="flex gap-2">
                  <Input
                    id="sim-caller"
                    value={caller}
                    onChange={(e) => setCaller(e.target.value)}
                    inputMode="tel"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={newCaller}
                    aria-label="New caller number"
                    title="New caller"
                  >
                    <RefreshCw />
                  </Button>
                </div>
              </label>
              {mode === 'sms' && (
                <Button
                  onClick={() => callMiss.mutate()}
                  loading={callMiss.isPending}
                  disabled={!businessId || !caller}
                  data-testid="call-and-miss"
                >
                  <PhoneMissed /> Call &amp; miss
                </Button>
              )}
            </CardContent>
          </Card>

          {/* The phone */}
          <div className="mx-auto w-full max-w-[380px] rounded-[2.4rem] border-8 border-foreground/85 bg-background shadow-xl">
            <div className="flex items-center gap-2 border-b px-4 py-3">
              <div className="flex size-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                {biz?.name.slice(0, 1) ?? '?'}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{biz?.name ?? 'Business'}</div>
                <div className="text-xs text-muted-foreground">
                  {biz ? phone(biz.phoneNumber) : ''}
                </div>
              </div>
            </div>
            {mode === 'voice' ? (
              <VoiceCall
                businessId={businessId}
                caller={caller}
                suggestions={suggestions(biz?.type ?? 'SALON')}
                onUpdate={() => void thread.refetch()}
              />
            ) : (
              <>
                <div
                  className="h-[460px] space-y-2 overflow-y-auto px-3 py-3"
                  aria-live="polite"
                  aria-label="Text messages"
                  data-testid="sim-thread"
                >
                  {!messages.length && (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                      <Smartphone className="size-6" aria-hidden />
                      Tap “Call &amp; miss”. The text arrives in a second or two.
                    </div>
                  )}
                  {messages.map((m) => {
                    const mine = m.direction === 'IN'; // the caller's own texts
                    return (
                      <div
                        key={m.id}
                        className={cn('flex', mine ? 'justify-end' : 'justify-start')}
                      >
                        <div className="max-w-[85%]">
                          <div
                            className={cn(
                              'whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm',
                              mine ? 'bubble-out rounded-br-sm' : 'bubble-in rounded-bl-sm',
                            )}
                            data-testid={mine ? 'sim-out' : 'sim-in'}
                          >
                            {m.body}
                          </div>
                          <div
                            className={cn(
                              'mt-0.5 text-[10px] text-muted-foreground',
                              mine && 'text-right',
                            )}
                          >
                            {biz ? timeLabel(m.createdAt, biz.timezone) : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {waiting && conv?.mode !== 'HUMAN' && conv?.status !== 'CLOSED' && (
                    <div className="flex justify-start" aria-label="Typing">
                      <div className="bubble-in flex gap-1 rounded-2xl rounded-bl-sm px-3 py-2.5">
                        {[0, 1, 2].map((i) => (
                          <span
                            key={i}
                            className="size-1.5 animate-bounce rounded-full bg-muted-foreground"
                            style={{ animationDelay: `${i * 120}ms` }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  <div ref={bottom} />
                </div>
                <div className="border-t p-2">
                  <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
                    {suggestions(biz?.type ?? 'SALON').map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="shrink-0 rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
                        onClick={() => send.mutate(s)}
                        disabled={!messages.length || send.isPending}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (text.trim()) send.mutate(text.trim());
                    }}
                  >
                    <Input
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Text message"
                      aria-label="Your reply"
                      disabled={!businessId}
                      data-testid="sim-input"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      disabled={!text.trim()}
                      loading={send.isPending}
                      aria-label="Send"
                    >
                      <Send />
                    </Button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Agent internals */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="flex-row flex-wrap items-center gap-2">
              <CardTitle className="mr-auto">Agent internals</CardTitle>
              {conv && (
                <>
                  <StatusBadge status={conv.status} />
                  <ModeBadge mode={conv.mode} />
                  <IntentBadge intent={conv.intent} />
                </>
              )}
            </CardHeader>
            <CardContent className="space-y-5">
              {!conv ? (
                <p className="text-sm text-muted-foreground">
                  After the {mode === 'voice' ? 'call starts' : 'missed call'} you&apos;ll see what
                  the assistant understood and every tool it called, with arguments and results.
                </p>
              ) : (
                <>
                  <StatePanel state={conv.state} intent={conv.intent} />
                  <div>
                    <h3 className="mb-2 text-sm font-semibold">Tool calls</h3>
                    <AgentSteps steps={thread.data?.internals?.steps ?? []} compact={false} />
                  </div>
                  {(thread.data?.internals?.bookings.length ?? 0) > 0 && (
                    <div>
                      <h3 className="mb-2 text-sm font-semibold">Bookings for this number</h3>
                      <ul className="space-y-1 text-sm">
                        {thread.data!.internals!.bookings.map((b) => (
                          <li
                            key={b.id}
                            className="flex items-center gap-2"
                            data-testid="sim-booking"
                          >
                            <Badge variant={b.status === 'CONFIRMED' ? 'success' : 'secondary'}>
                              {b.status.toLowerCase()}
                            </Badge>
                            {b.service} with {b.staff}, {b.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {session.status === 'authenticated' && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/conversations/${conv.id}`}>
                        Open in the owner inbox <ExternalLink />
                      </Link>
                    </Button>
                  )}
                </>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-1.5 p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Things to try</p>
              <p>
                Book something, then ask for the same time from a new number: the slot is gone and
                alternatives are offered.
              </p>
              <p>Ask a price for something the business doesn&apos;t sell: no price is invented.</p>
              <p>
                Sign in as the owner (demo logins on the sign-in page), take over the chat and reply
                as staff.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function SimulatorPage() {
  return (
    <Suspense>
      <Simulator />
    </Suspense>
  );
}
