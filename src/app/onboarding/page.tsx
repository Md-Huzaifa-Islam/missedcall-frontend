'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Logo } from '@/components/brand';
import { fromRows, HoursEditor, toRows, type WeekRow } from '@/components/settings/hours-editor';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api, errorMessage } from '@/lib/api';
import { phone } from '@/lib/format';
import { TEMPLATES, validateStep, type BizType, type DraftService } from '@/lib/onboarding';
import { useMe } from '@/lib/queries';
import type { Business } from '@/lib/types';
import { cn } from '@/lib/utils';

const STEPS = ['Business', 'Opening hours', 'Staff', 'Services', 'FAQ & greeting'];
const defaultHours = toRows(
  [1, 2, 3, 4, 5].map((weekday) => ({ weekday, start: '09:00', end: '17:00' })),
);

export default function OnboardingPage() {
  const me = useMe();
  const router = useRouter();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [biz, setBiz] = useState({
    name: '',
    type: 'SALON' as BizType,
    timezone: 'America/New_York',
    address: '',
    tone: 'FRIENDLY',
    about: '',
  });
  const [hours, setHours] = useState<WeekRow[]>(defaultHours);
  const [staff, setStaff] = useState<{ name: string; rows: WeekRow[] }[]>([
    { name: '', rows: defaultHours },
  ]);
  const [services, setServices] = useState<DraftService[]>([]);
  const [faqs, setFaqs] = useState<{ question: string; answer: string }[]>([]);
  const [greeting, setGreeting] = useState(
    "Hi! Sorry we missed your call at {business}. I'm the virtual assistant. How can I help? You can book, ask a question, or ask us to call you back.",
  );
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Business | null>(null);
  // With real Twilio the owner brings their own number; in mock mode one is assigned.
  const ready = useQuery({
    queryKey: ['ready'],
    queryFn: () => api<{ providers: { telephony: string } }>('/ready'),
  });
  const twilio = ready.data?.providers.telephony === 'twilio';
  const [twilioNumber, setTwilioNumber] = useState('');

  useEffect(() => {
    setBiz((b) => ({
      ...b,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || b.timezone,
    }));
  }, []);
  useEffect(() => {
    if (me.data?.businessId && !done) router.replace('/dashboard');
  }, [me.data, done, router]);

  const staffNames = staff.map((s) => s.name.trim()).filter(Boolean);
  const error = validateStep(step, {
    name: biz.name,
    staff,
    services,
    openDays: fromRows(hours).length,
  });

  const next = () => {
    if (error) return toast.error(error);
    if (step === 2 && !services.length) {
      // Pre-fill services from the business type, performed by everyone.
      setServices(TEMPLATES[biz.type].services.map((s) => ({ ...s, staffNames })));
      setFaqs(TEMPLATES[biz.type].faqs);
    }
    if (step === 1) setStaff((list) => list.map((s) => ({ ...s, rows: hours })));
    setStep((s) => s + 1);
  };

  const finish = async () => {
    setBusy(true);
    try {
      const res = await api<{ business: Business }>('/onboarding', {
        method: 'POST',
        body: {
          business: {
            ...biz,
            greetingTemplate: greeting,
            ...(twilio ? { phoneNumber: twilioNumber } : {}),
          },
          hours: fromRows(hours).map((h) => ({ weekday: h.weekday, open: h.start, close: h.end })),
          staff: staff.map((s) => ({ name: s.name.trim(), hours: fromRows(s.rows) })),
          services: services.map((s) => ({
            name: s.name,
            durationMin: s.durationMin,
            priceCents: Math.round(Number(s.price) * 100),
            bufferMin: s.bufferMin,
            staffNames: s.staffNames,
          })),
          faqs: faqs.filter((f) => f.question.trim().length >= 3 && f.answer.trim()),
        },
      });
      setDone(res.business);
      void qc.invalidateQueries();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-success/15">
          <Check className="size-6" aria-hidden />
        </div>
        <h1 className="text-2xl font-semibold">{done.name} is live</h1>
        <p className="text-muted-foreground">
          Your assistant answers on{' '}
          <strong className="text-foreground">{phone(done.phoneNumber)}</strong>. Try it as a caller
          in the phone simulator, then watch the conversation arrive in your inbox.
        </p>
        <div className="flex gap-2">
          <Button onClick={() => window.location.assign(`/simulator?business=${done.id}`)}>
            Open the simulator
          </Button>
          <Button variant="outline" onClick={() => window.location.assign('/dashboard')}>
            Go to dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Logo className="mb-6" />
      <h1 className="text-2xl font-semibold tracking-tight">Set up your receptionist</h1>
      <ol className="my-5 flex flex-wrap gap-2 text-sm" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li
            key={s}
            aria-current={i === step ? 'step' : undefined}
            className={cn(
              'rounded-full border px-3 py-1 text-muted-foreground',
              i === step && 'border-primary bg-accent font-medium text-accent-foreground',
              i < step && 'text-foreground',
            )}
          >
            {i < step ? '✓ ' : `${i + 1}. `}
            {s}
          </li>
        ))}
      </ol>
      <Card>
        <CardContent className="grid gap-4 p-5">
          {step === 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business name" htmlFor="o-name">
                <Input
                  id="o-name"
                  autoFocus
                  value={biz.name}
                  onChange={(e) => setBiz({ ...biz, name: e.target.value })}
                  placeholder="Glow Studio Salon"
                />
              </Field>
              <Field label="Type" htmlFor="o-type">
                <NativeSelect
                  id="o-type"
                  value={biz.type}
                  onChange={(e) => setBiz({ ...biz, type: e.target.value as BizType })}
                >
                  <option value="SALON">Salon / spa</option>
                  <option value="CLINIC">Clinic / dental</option>
                  <option value="PLUMBER">Plumber / home services</option>
                  <option value="OTHER">Other</option>
                </NativeSelect>
              </Field>
              <Field label="Timezone" htmlFor="o-tz" hint="All bookings use this timezone.">
                <NativeSelect
                  id="o-tz"
                  value={biz.timezone}
                  onChange={(e) => setBiz({ ...biz, timezone: e.target.value })}
                >
                  {(typeof Intl.supportedValuesOf === 'function'
                    ? Intl.supportedValuesOf('timeZone')
                    : [biz.timezone]
                  ).map((tz) => (
                    <option key={tz}>{tz}</option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label="Tone" htmlFor="o-tone">
                <NativeSelect
                  id="o-tone"
                  value={biz.tone}
                  onChange={(e) => setBiz({ ...biz, tone: e.target.value })}
                >
                  <option value="FRIENDLY">Friendly</option>
                  <option value="PROFESSIONAL">Professional</option>
                </NativeSelect>
              </Field>
              {twilio && (
                <Field
                  label="Your Twilio phone number"
                  htmlFor="o-twilio"
                  className="sm:col-span-2"
                  hint="The number customers call; its webhooks must point at this app (README)."
                >
                  <Input
                    id="o-twilio"
                    type="tel"
                    required
                    value={twilioNumber}
                    onChange={(e) => setTwilioNumber(e.target.value)}
                    placeholder="+1 415 555 0123"
                  />
                </Field>
              )}
              <Field label="Address" htmlFor="o-address" className="sm:col-span-2">
                <Input
                  id="o-address"
                  value={biz.address}
                  onChange={(e) => setBiz({ ...biz, address: e.target.value })}
                />
              </Field>
              <Field
                label="About us"
                htmlFor="o-about"
                className="sm:col-span-2"
                hint="The assistant may repeat this. Keep it factual."
              >
                <Textarea
                  id="o-about"
                  value={biz.about}
                  onChange={(e) => setBiz({ ...biz, about: e.target.value })}
                  rows={2}
                />
              </Field>
            </div>
          )}
          {step === 1 && <HoursEditor rows={hours} onChange={setHours} idPrefix="o-hours" />}
          {step === 2 && (
            <div className="grid gap-4">
              {staff.map((s, i) => (
                <div key={i} className="grid gap-2 rounded-lg border p-3">
                  <div className="flex gap-2">
                    <Input
                      value={s.name}
                      onChange={(e) =>
                        setStaff(
                          staff.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                        )
                      }
                      placeholder="Name"
                      aria-label={`Staff ${i + 1} name`}
                    />
                    {staff.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remove"
                        onClick={() => setStaff(staff.filter((_, j) => j !== i))}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                  <details>
                    <summary className="cursor-pointer text-sm text-muted-foreground">
                      Working hours (default: opening hours)
                    </summary>
                    <div className="mt-2">
                      <HoursEditor
                        rows={s.rows}
                        onChange={(rows) =>
                          setStaff(staff.map((x, j) => (j === i ? { ...x, rows } : x)))
                        }
                        idPrefix={`o-staff-${i}`}
                      />
                    </div>
                  </details>
                </div>
              ))}
              <Button
                variant="outline"
                onClick={() => setStaff([...staff, { name: '', rows: hours }])}
                className="justify-self-start"
              >
                <Plus /> Add person
              </Button>
            </div>
          )}
          {step === 3 && (
            <div className="grid gap-3">
              {services.map((s, i) => {
                const set = (patch: Partial<DraftService>) =>
                  setServices(services.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                return (
                  <div key={i} className="grid gap-2 rounded-lg border p-3">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_6rem_6rem_6rem_auto]">
                      <Input
                        className="col-span-2 sm:col-span-1"
                        value={s.name}
                        onChange={(e) => set({ name: e.target.value })}
                        placeholder="Service"
                        aria-label="Service name"
                      />
                      <Input
                        type="number"
                        min={0}
                        step="0.01"
                        value={s.price}
                        onChange={(e) => set({ price: e.target.value })}
                        aria-label="Price in dollars"
                        placeholder="$"
                      />
                      <Input
                        type="number"
                        min={5}
                        step={5}
                        value={s.durationMin}
                        onChange={(e) => set({ durationMin: Number(e.target.value) })}
                        aria-label="Minutes"
                      />
                      <Input
                        type="number"
                        min={0}
                        step={5}
                        value={s.bufferMin}
                        onChange={(e) => set({ bufferMin: Number(e.target.value) })}
                        aria-label="Buffer minutes"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Remove service"
                        onClick={() => setServices(services.filter((_, j) => j !== i))}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-3 text-sm">
                      {staffNames.map((n) => (
                        <label key={n} className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            className="size-4 accent-[var(--primary)]"
                            checked={s.staffNames.includes(n)}
                            onChange={(e) =>
                              set({
                                staffNames: e.target.checked
                                  ? [...s.staffNames, n]
                                  : s.staffNames.filter((x) => x !== n),
                              })
                            }
                          />
                          {n}
                        </label>
                      ))}
                    </div>
                  </div>
                );
              })}
              <p className="text-xs text-muted-foreground">
                Columns: price ($), duration (min), buffer after (min).
              </p>
              <Button
                variant="outline"
                className="justify-self-start"
                onClick={() =>
                  setServices([
                    ...services,
                    { name: '', durationMin: 30, price: '', bufferMin: 0, staffNames },
                  ])
                }
              >
                <Plus /> Add service
              </Button>
            </div>
          )}
          {step === 4 && (
            <div className="grid gap-4">
              <Field
                label="Greeting text"
                htmlFor="o-greeting"
                hint="Sent within seconds of a missed call. {business} becomes your name."
              >
                <Textarea
                  id="o-greeting"
                  value={greeting}
                  onChange={(e) => setGreeting(e.target.value)}
                  rows={3}
                  maxLength={320}
                />
              </Field>
              <div className="grid gap-2">
                <div className="text-sm font-medium">FAQ</div>
                {faqs.map((f, i) => (
                  <div key={i} className="grid gap-1.5 rounded-lg border p-3">
                    <Input
                      value={f.question}
                      onChange={(e) =>
                        setFaqs(
                          faqs.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)),
                        )
                      }
                      aria-label="Question"
                      placeholder="Question"
                    />
                    <Textarea
                      value={f.answer}
                      onChange={(e) =>
                        setFaqs(
                          faqs.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)),
                        )
                      }
                      aria-label="Answer"
                      rows={2}
                      placeholder="Answer"
                    />
                  </div>
                ))}
                <Button
                  variant="outline"
                  className="justify-self-start"
                  onClick={() => setFaqs([...faqs, { question: '', answer: '' }])}
                >
                  <Plus /> Add question
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      <div className="mt-4 flex justify-between">
        <Button variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
          <ArrowLeft /> Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button onClick={next}>
            Next <ArrowRight />
          </Button>
        ) : (
          <Button onClick={finish} loading={busy}>
            Finish and get my number
          </Button>
        )}
      </div>
    </div>
  );
}
