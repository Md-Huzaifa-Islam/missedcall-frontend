'use client';

import {
  BarChart3,
  CalendarDays,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  MessagesSquare,
  PhoneCall,
  PhoneMissed,
  Settings,
  Smartphone,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';

import { Logo } from '@/components/brand';
import { phone } from '@/lib/format';
import { useBusiness, useConversations, useCallbacks, useMe } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { ThemeToggle } from './theme-toggle';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  {
    href: '/conversations',
    label: 'Conversations',
    icon: MessagesSquare,
    badge: 'needsHuman' as const,
  },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/callbacks', label: 'Callbacks', icon: PhoneCall, badge: 'callbacks' as const },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/settings/business', label: 'Settings', icon: Settings, match: '/settings' },
];

const DEMO = [
  { href: '/simulator', label: 'Phone simulator', icon: Smartphone },
  { href: '/dev/inbox', label: 'Dev inbox', icon: Mail },
];

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const me = useMe();
  const business = useBusiness(Boolean(me.data?.businessId));
  const needsHuman = useConversations({ status: 'NEEDS_HUMAN', page: 1 });
  const callbacks = useCallbacks();
  const badges = {
    needsHuman: needsHuman.data?.total ?? 0,
    callbacks: callbacks.data?.filter((c) => !c.done).length ?? 0,
  };

  const item = (n: {
    href: string;
    label: string;
    icon: typeof Inbox;
    match?: string;
    badge?: keyof typeof badges;
  }) => {
    const active =
      pathname === n.href ||
      pathname.startsWith(`${n.match ?? n.href}/`) ||
      (n.match && pathname.startsWith(n.match));
    const count = n.badge ? badges[n.badge] : 0;
    return (
      <Link
        key={n.href}
        href={n.href}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
          active && 'bg-accent font-medium text-accent-foreground',
        )}
      >
        <n.icon className="size-4" aria-hidden />
        <span className="flex-1">{n.label}</span>
        {count > 0 && (
          <span
            className="rounded-full bg-warning/25 px-1.5 text-xs font-semibold text-foreground"
            aria-label={`${count} waiting`}
          >
            {count}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="flex h-full flex-col gap-4 p-3">
      <Logo href="/dashboard" className="px-1.5 pt-1" />
      {business.data && (
        <div className="rounded-lg border bg-card px-3 py-2 text-sm">
          <div className="truncate font-medium">{business.data.name}</div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <PhoneMissed className="size-3" aria-hidden /> {phone(business.data.phoneNumber)}
          </div>
        </div>
      )}
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {NAV.map(item)}
      </nav>
      <div>
        <div className="px-2.5 pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground/80">
          Try it
        </div>
        <nav aria-label="Demo tools" className="flex flex-col gap-0.5">
          {DEMO.map(item)}
        </nav>
      </div>
      <div className="mt-auto flex flex-col gap-3 border-t pt-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0 text-sm">
            <div className="truncate font-medium">{me.data?.name ?? ' '}</div>
            <div className="truncate text-xs text-muted-foreground">{me.data?.email}</div>
          </div>
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: '/login' })}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </button>
        </div>
        <ThemeToggle className="self-start" />
      </div>
    </div>
  );
}
