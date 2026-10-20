import {
  CalendarCheck,
  Hand,
  MessageSquareText,
  PhoneMissed,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import Link from 'next/link';

import { Logo } from '@/components/brand';
import { RoiCalculator } from '@/components/roi-calculator';
import { Button } from '@/components/ui/button';

const STEPS = [
  {
    icon: PhoneMissed,
    title: 'A call is missed',
    text: 'Busy, with a client, closed. The missed call is detected the moment it ends.',
  },
  {
    icon: MessageSquareText,
    title: 'A text goes out in seconds',
    text: '“Sorry we missed your call. How can I help?” The caller replies by SMS.',
  },
  {
    icon: CalendarCheck,
    title: 'The assistant books it',
    text: 'It checks real availability, confirms the details and books. Then it sends a reminder the day before.',
  },
  {
    icon: Hand,
    title: 'You stay in control',
    text: 'Take over any chat in one click. Get a 7 PM summary of what was recovered.',
  },
];

const GUARDRAILS = [
  'Never double-books: a database constraint makes overlapping bookings impossible.',
  'Never invents prices or policies: replies are checked against your data before they are sent.',
  'Always confirms before booking, rescheduling or cancelling; the server enforces it.',
  'Understands “tomorrow after 3” in your timezone and repeats it back.',
  'Hands over to you on request, on errors, or after 12 turns.',
  'Honours STOP instantly.',
];

const EXAMPLE: { from: 'biz' | 'caller'; text: string }[] = [
  {
    from: 'biz',
    text: "Hi! Sorry we missed your call at Glow Studio Salon. I'm the virtual assistant. How can I help?",
  },
  { from: 'caller', text: 'Can I book a haircut tomorrow after 2?' },
  {
    from: 'biz',
    text: "Here's what I have for Thu 12 Nov after 2:00 PM:\n1) 2:00 PM with Leo\n2) 3:30 PM with Mia\nReply with a number.",
  },
  { from: 'caller', text: '2' },
  { from: 'biz', text: 'Haircut with Mia, Thu 12 Nov at 3:30 PM, correct?' },
  { from: 'caller', text: 'Yes!' },
  { from: 'biz', text: "You're booked! We'll text you a reminder the day before." },
];

/** Illustration of a typical thread (the simulator runs the real thing). */
function ExampleThread() {
  return (
    <figure className="mx-auto w-full max-w-[360px] rounded-[2rem] border-8 border-foreground/85 bg-background p-3 shadow-xl">
      <div className="mb-2 flex items-center gap-2 border-b pb-2 text-sm">
        <PhoneMissed className="size-4 text-muted-foreground" aria-hidden />
        <span className="font-medium">Missed call · Glow Studio Salon</span>
      </div>
      <div className="space-y-2">
        {EXAMPLE.map((m, i) => (
          <div key={i} className={m.from === 'caller' ? 'flex justify-end' : 'flex justify-start'}>
            <p
              className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-1.5 text-sm ${m.from === 'caller' ? 'bubble-out rounded-br-sm' : 'bubble-in rounded-bl-sm'}`}
            >
              {m.text}
            </p>
          </div>
        ))}
      </div>
      <figcaption className="sr-only">Example: a missed caller books a haircut by text.</figcaption>
    </figure>
  );
}

export default function Landing() {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
        <Logo />
        <nav className="ml-auto flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/simulator">Try the simulator</Link>
          </Button>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1fr_360px] lg:pt-16">
          <div className="max-w-3xl">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5" aria-hidden /> AI receptionist for clinics, salons
              and home services
            </p>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Every missed call gets a text back in seconds, and often a booking.
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              MissedCall AI texts callers you couldn&apos;t answer, answers their questions from
              your own information and books them into your calendar, without double-booking or
              making up prices.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/simulator">
                  <Smartphone /> Play a caller now
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">See the owner dashboard</Link>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              No sign-up needed for the simulator. Demo owner logins are on the sign-in page.
            </p>
          </div>
          <ExampleThread />
        </section>

        <section aria-labelledby="how" className="border-y bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 id="how" className="text-2xl font-semibold tracking-tight">
              How it works
            </h2>
            <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-xl border bg-card p-5">
                  <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                      <s.icon className="size-4" aria-hidden />
                    </span>
                    Step {i + 1}
                  </div>
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="roi" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 id="roi" className="text-2xl font-semibold tracking-tight">
            What are missed calls costing you?
          </h2>
          <p className="mb-6 mt-1 text-muted-foreground">Move the sliders to your numbers.</p>
          <RoiCalculator />
        </section>

        <section aria-labelledby="guardrails" className="border-t bg-sidebar">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 id="guardrails" className="text-2xl font-semibold tracking-tight">
              Guardrails, enforced in code
            </h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {GUARDRAILS.map((g) => (
                <li key={g} className="flex gap-3 rounded-lg border bg-card p-4 text-sm">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  {g}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted-foreground sm:px-6">
        MissedCall AI · portfolio project by MD. Huzaifa Islam · Next.js, Twilio, OpenAI/Claude tool
        calling, Google Calendar
      </footer>
    </div>
  );
}
