'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AudioLines,
  CalendarDays,
  Check,
  Copy,
  Mail,
  MessageSquareText,
  Phone,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import { phone } from '@/lib/format';
import { useIntegrations } from '@/lib/queries';

function CopyLine({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-40 shrink-0 text-muted-foreground">{label}</span>
      <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1">{value}</code>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={`Copy ${label}`}
        onClick={() => {
          void navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }}
      >
        {done ? <Check /> : <Copy />}
      </Button>
    </div>
  );
}

const Mode = ({ on, label }: { on: boolean; label: string }) => (
  <Badge variant={on ? 'success' : 'secondary'}>{label}</Badge>
);

type Voice = NonNullable<NonNullable<ReturnType<typeof useIntegrations>['data']>['voice']>;

function VoiceAgentCard({ voice }: { voice: Voice }) {
  const [copied, setCopied] = useState(false);
  const json = JSON.stringify(voice.assistant, null, 2);
  return (
    <Card data-testid="voice-agent-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AudioLines className="size-4" aria-hidden /> Voice agent{' '}
          <Mode on={voice.enabled} label={voice.enabled ? 'Vapi' : 'Off'} />
        </CardTitle>
        <CardDescription>
          Answers calls live with the same booking agent and guardrails as SMS. Vapi runs the phone
          line and voice, and calls this backend as its custom LLM.{' '}
          {voice.enabled
            ? `Create this assistant in Vapi with your Custom LLM credential${voice.signedEvents ? ' and the HMAC credential on the server URL' : ''}, then attach it to your number.`
            : 'Set VAPI_SECRET on the backend to turn it on (docs/vapi-setup.md). The Phone Simulator’s Voice call works without it.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <CopyLine label="Custom LLM URL" value={voice.assistant.model.url} />
        <CopyLine label="Server URL (call events)" value={voice.assistant.server.url} />
        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground">Assistant JSON</summary>
          <pre className="mt-2 max-h-64 overflow-auto rounded bg-muted p-3">{json}</pre>
        </details>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            void navigator.clipboard.writeText(json);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check /> : <Copy />} Copy assistant JSON
        </Button>
      </CardContent>
    </Card>
  );
}

function Integrations() {
  const info = useIntegrations();
  const qc = useQueryClient();
  const params = useSearchParams();
  useEffect(() => {
    const g = params.get('google');
    if (g === 'connected') toast.success('Google Calendar connected');
    else if (g === 'error') toast.error('Google Calendar connection failed');
  }, [params]);
  const connect = useMutation({
    mutationFn: () => api<{ url: string }>('/integrations/google/connect'),
    onSuccess: (r) => window.location.assign(r.url),
    onError: (e) => toast.error(errorMessage(e)),
  });
  const disconnect = useMutation({
    mutationFn: () => api('/integrations/google/disconnect', { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['integrations'] }),
  });
  if (!info.data) return <Skeleton className="h-96" />;
  const d = info.data;
  const twilio = d.telephony.provider === 'twilio';

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="size-4" aria-hidden /> Phone &amp; SMS{' '}
            <Mode on={twilio} label={twilio ? 'Twilio' : 'Mock (simulator)'} />
          </CardTitle>
          <CardDescription>
            Business number {phone(d.telephony.phoneNumber)}
            {d.telephony.forwardToNumber
              ? `, forwarding to ${phone(d.telephony.forwardToNumber)}`
              : ''}
            .{' '}
            {twilio
              ? 'Point your Twilio number at these webhooks:'
              : 'In mock mode texts go to the Phone Simulator. For real Twilio, set TELEPHONY_PROVIDER=twilio on the backend and use these webhooks (README has the ngrok steps):'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-1">
          <CopyLine label="A call comes in (Voice URL)" value={d.telephony.webhooks.voice!} />
          <CopyLine label="Call status callback" value={d.telephony.webhooks.voiceStatus!} />
          <CopyLine label="A message comes in" value={d.telephony.webhooks.sms!} />
          <CopyLine label="Message status callback" value={d.telephony.webhooks.messageStatus!} />
        </CardContent>
      </Card>
      {d.voice && <VoiceAgentCard voice={d.voice} />}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquareText className="size-4" aria-hidden /> AI model{' '}
            <Mode on={d.llm.provider !== 'mock'} label={d.llm.provider} />
          </CardTitle>
          <CardDescription>
            Model <code>{d.llm.model}</code>. The mock is a deterministic state machine that calls
            the same validated tools, so the demo needs no key. Set LLM_PROVIDER and a key on the
            backend to use OpenAI or Claude.
          </CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="size-4" aria-hidden /> Google Calendar{' '}
            <Mode
              on={d.calendar.connected}
              label={d.calendar.connected ? 'Connected' : 'Not connected'}
            />
          </CardTitle>
          <CardDescription>
            Bookings always live in MissedCall AI (that is what prevents double booking). When
            connected, busy times in your Google Calendar are respected and every booking is
            mirrored there.
            {d.calendar.accountEmail && ` Connected as ${d.calendar.accountEmail}.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {d.calendar.googleAvailable ? (
            d.calendar.connected ? (
              <Button
                variant="outline"
                onClick={() => disconnect.mutate()}
                loading={disconnect.isPending}
              >
                Disconnect
              </Button>
            ) : (
              <Button onClick={() => connect.mutate()} loading={connect.isPending}>
                Connect Google Calendar
              </Button>
            )
          ) : (
            <p className="text-sm text-muted-foreground">
              Using the built-in calendar. Set CALENDAR_PROVIDER=google and OAuth credentials on the
              backend to enable.
            </p>
          )}
          <CopyLine label="OAuth redirect URI" value={d.calendar.redirectUri} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="size-4" aria-hidden /> Email{' '}
            <Mode
              on={d.email.provider !== 'mock'}
              label={d.email.provider === 'mock' ? 'Mock (dev inbox)' : 'Resend'}
            />
          </CardTitle>
          <CardDescription>Booking alerts, hand-offs and the 7 PM daily summary.</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

export default function IntegrationsPage() {
  return (
    <Suspense>
      <Integrations />
    </Suspense>
  );
}
