'use client';

import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { AppShell } from '@/components/shell/app-shell';
import { useMe } from '@/lib/queries';

/** Signed-in area. Owners without a business are sent to the onboarding wizard first. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const me = useMe();
  const router = useRouter();
  const needsOnboarding = me.data && !me.data.businessId;

  useEffect(() => {
    if (needsOnboarding) router.replace('/onboarding');
  }, [needsOnboarding, router]);

  if (!me.data || needsOnboarding) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-muted-foreground" aria-busy>
        <Loader2 className="size-5 animate-spin" aria-label="Loading" />
      </div>
    );
  }
  return <AppShell>{children}</AppShell>;
}
