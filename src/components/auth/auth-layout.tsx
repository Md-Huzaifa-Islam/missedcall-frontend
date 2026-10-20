import { CalendarCheck, MessageSquareText, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

import { LogoMark } from '@/components/brand';

const POINTS = [
  {
    icon: MessageSquareText,
    title: 'Texts back in seconds',
    text: 'Every missed call gets a friendly SMS before the caller tries a competitor.',
  },
  {
    icon: CalendarCheck,
    title: 'Books real appointments',
    text: 'Checks live availability and books without ever double-booking a chair.',
  },
  {
    icon: ShieldCheck,
    title: 'Never makes things up',
    text: 'Prices and policies come only from your data; anything else goes to you.',
  },
];

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="mb-8 flex items-center gap-2 text-lg font-semibold">
            <LogoMark className="size-8" /> MissedCall AI
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">{subtitle}</p>
          {children}
        </div>
      </div>
      <div className="hidden flex-col justify-center gap-6 bg-sidebar px-12 lg:flex">
        {POINTS.map((p) => (
          <div key={p.title} className="flex max-w-md gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <p.icon className="size-5" aria-hidden />
            </div>
            <div>
              <div className="font-medium">{p.title}</div>
              <p className="text-sm text-muted-foreground">{p.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Only same-site relative paths are allowed as a post-login destination. */
export function safeNext(next: string | null, fallback = '/dashboard') {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : fallback;
}

export const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: 'Email or password is incorrect.',
  rate_limited: 'Too many attempts. Wait a minute and try again.',
  email_taken: 'An account with this email already exists. Sign in instead.',
};
