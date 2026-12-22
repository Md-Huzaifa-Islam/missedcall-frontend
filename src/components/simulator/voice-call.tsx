'use client';

import { useMutation } from '@tanstack/react-query';
import { Mic, MicOff, Phone, PhoneOff, Send, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import {
  callLength,
  canSpeak,
  micError,
  OUTCOME_LABEL,
  recogniserClass,
  transcriptOf,
  voiceSuggestions,
  type Recogniser,
  type VoiceLine,
} from '@/lib/voice';
import { cn } from '@/lib/utils';

/**
 * A browser "phone call" to the voice agent. Speech recognition and synthesis run in the browser
 * (where supported; typing always works); the backend runs the same voice functions Vapi drives.
 */
export function VoiceCall({
  businessId,
  caller,
  suggestions,
  onUpdate,
}: {
  businessId: string;
  caller: string;
  suggestions: string[];
  onUpdate: () => void;
}) {
  const [callId, setCallId] = useState<string | null>(null);
  const [lines, setLines] = useState<VoiceLine[]>([]);
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [speakOn, setSpeakOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [support, setSupport] = useState({ mic: false, voice: false });
  const recogniser = useRef<Recogniser | null>(null);
  const seq = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSupport({ mic: recogniserClass() !== null, voice: canSpeak() });
    return () => {
      recogniser.current?.abort();
      if (canSpeak()) window.speechSynthesis.cancel();
    };
  }, []);
  useEffect(() => {
    if (!callId) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [callId]);
  useEffect(() => {
    const el = bottom.current?.parentElement;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [lines.length]);
  // A new business or number is a different call.
  useEffect(() => {
    setCallId(null);
    setLines([]);
  }, [businessId, caller]);

  const add = (who: VoiceLine['who'], line: string) =>
    setLines((l) => [...l, { id: ++seq.current, who, text: line }]);

  const say = (line: string) => {
    add('agent', line);
    if (!speakOn || !support.voice) return;
    const u = new SpeechSynthesisUtterance(line);
    u.lang = 'en-US';
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  };

  const start = useMutation({
    mutationFn: () =>
      api<{ callId: string; reply: string }>('/simulator/voice/start', {
        method: 'POST',
        body: { businessId, phone: caller },
      }),
    onSuccess: (r) => {
      setLines([]);
      setSeconds(0);
      setCallId(r.callId);
      say(r.reply);
      onUpdate();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const turn = useMutation({
    mutationFn: (line: string) =>
      api<{ reply: string; handedOff: boolean }>(`/simulator/voice/${callId}/say`, {
        method: 'POST',
        body: { text: line },
      }),
    onMutate: (line) => {
      add('caller', line);
      setText('');
    },
    onSuccess: (r) => {
      say(r.reply);
      onUpdate();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const hangup = useMutation({
    mutationFn: () =>
      api<{ result: { kind: string; outcome?: string } }>(`/simulator/voice/${callId}/hangup`, {
        method: 'POST',
      }),
    onSettled: () => {
      recogniser.current?.abort();
      if (canSpeak()) window.speechSynthesis.cancel();
      setCallId(null);
      setListening(false);
      onUpdate();
    },
    onSuccess: (r) => toast.message(OUTCOME_LABEL[r.result.outcome ?? ''] ?? 'Call ended.'),
    onError: (e) => toast.error(errorMessage(e)),
  });

  const listen = () => {
    const Ctor = recogniserClass();
    if (!Ctor || !callId) return;
    if (listening) {
      recogniser.current?.stop();
      return;
    }
    if (canSpeak()) window.speechSynthesis.cancel();
    const r = new Ctor();
    r.lang = 'en-US';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.continuous = false;
    r.onresult = (e) => {
      const heard = transcriptOf(e.results);
      if (heard) turn.mutate(heard);
    };
    r.onerror = (e) => {
      if (e.error !== 'aborted') toast.error(micError(e.error));
    };
    r.onend = () => setListening(false);
    recogniser.current = r;
    setListening(true);
    r.start();
  };

  const busy = turn.isPending;
  return (
    <div className="flex flex-col">
      <div
        className="h-[400px] space-y-2 overflow-y-auto px-3 py-3"
        aria-live="polite"
        aria-label="Call transcript"
        data-testid="voice-transcript"
      >
        {!lines.length && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <Phone className="size-6" aria-hidden />
            Tap “Call” and talk to the AI receptionist.
            <span className="text-xs">
              {support.mic
                ? 'Use the mic or type; replies are read aloud.'
                : 'This browser has no speech recognition, so type what you would say.'}
            </span>
          </div>
        )}
        {lines.map((l) => {
          const mine = l.who === 'caller';
          return (
            <div key={l.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[85%] rounded-2xl px-3 py-2 text-sm',
                  mine ? 'bubble-out rounded-br-sm' : 'bubble-in rounded-bl-sm',
                )}
                data-testid={mine ? 'voice-caller' : 'voice-agent'}
              >
                {l.text}
              </div>
            </div>
          );
        })}
        {busy && (
          <div className="flex justify-start" aria-label="Thinking">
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

      <div className="space-y-2 border-t p-2">
        {callId && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {voiceSuggestions(suggestions).map((s) => (
              <button
                key={s}
                type="button"
                className="shrink-0 rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
                onClick={() => turn.mutate(s)}
                disabled={busy}
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {callId && (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) turn.mutate(text.trim());
            }}
          >
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={listening ? 'Listening…' : 'Say something (type)'}
              aria-label="What you say"
              data-testid="voice-input"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!text.trim()}
              loading={busy}
              aria-label="Say"
            >
              <Send />
            </Button>
          </form>
        )}
        <div className="flex items-center gap-2">
          {callId ? (
            <>
              <Button
                variant={listening ? 'default' : 'outline'}
                size="icon"
                onClick={listen}
                disabled={!support.mic || busy}
                aria-label={listening ? 'Stop listening' : 'Speak'}
                title={support.mic ? 'Speak' : 'No speech recognition in this browser'}
              >
                {listening ? <MicOff /> : <Mic />}
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  if (speakOn && canSpeak()) window.speechSynthesis.cancel();
                  setSpeakOn((v) => !v);
                }}
                disabled={!support.voice}
                aria-label={speakOn ? 'Mute replies' : 'Read replies aloud'}
              >
                {speakOn ? <Volume2 /> : <VolumeX />}
              </Button>
              <span className="text-xs tabular-nums text-muted-foreground" aria-label="Call length">
                {callLength(seconds)}
                {speaking && ' · speaking'}
              </span>
              <Button
                variant="destructive"
                className="ml-auto"
                onClick={() => hangup.mutate()}
                loading={hangup.isPending}
                data-testid="voice-hangup"
              >
                <PhoneOff /> Hang up
              </Button>
            </>
          ) : (
            <Button
              className="w-full"
              onClick={() => start.mutate()}
              loading={start.isPending}
              disabled={!businessId || !caller}
              data-testid="voice-call"
            >
              <Phone /> Call
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
