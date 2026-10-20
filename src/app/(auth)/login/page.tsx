'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Suspense, useState } from 'react';

import { AUTH_ERRORS, AuthLayout, safeNext } from '@/components/auth/auth-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const DEMOS = [
  { label: 'Glow Studio Salon', email: 'owner@glowstudio.dev' },
  { label: 'BrightSmile Dental', email: 'owner@brightsmile.dev' },
];
const DEMO_PASSWORD = 'Demo1234!';

function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(
    params.get('expired') ? 'Your session expired. Sign in again.' : null,
  );
  const [busy, setBusy] = useState(false);
  const next = safeNext(params.get('next'));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await signIn('credentials', { email, password, redirect: false });
    if (res?.error) {
      setError(AUTH_ERRORS[res.code ?? ''] ?? AUTH_ERRORS.invalid_credentials!);
      setBusy(false);
      return;
    }
    // Full navigation so every query starts with the new session.
    window.location.assign(next);
  };

  return (
    <form
      onSubmit={submit}
      className="space-y-4"
      aria-describedby={error ? 'login-error' : undefined}
    >
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      {error && (
        <p id="login-error" role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" loading={busy}>
        Sign in
      </Button>
      <div className="space-y-2 rounded-md border border-dashed p-3 text-xs text-muted-foreground">
        <div>Demo accounts (password {DEMO_PASSWORD}), click to fill:</div>
        {DEMOS.map((d) => (
          <button
            key={d.email}
            type="button"
            className="block w-full rounded px-2 py-1 text-left hover:bg-accent"
            onClick={() => {
              setEmail(d.email);
              setPassword(DEMO_PASSWORD);
            }}
          >
            <span className="font-medium text-foreground">{d.label}</span> · {d.email}
          </button>
        ))}
      </div>
      <p className="text-center text-sm text-muted-foreground">
        New here?{' '}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout
      title="Sign in"
      subtitle="Your AI receptionist's conversations, bookings and reports."
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
