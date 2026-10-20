'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { PageHeader } from '@/components/shell/app-shell';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/settings/business', label: 'Business' },
  { href: '/settings/services', label: 'Services' },
  { href: '/settings/staff', label: 'Staff' },
  { href: '/settings/faq', label: 'FAQ' },
  { href: '/settings/integrations', label: 'Integrations' },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <PageHeader
        title="Settings"
        description="Everything the assistant knows comes from here, and only from here."
      />
      <nav aria-label="Settings" className="mb-5 flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={pathname === t.href ? 'page' : undefined}
            className={cn(
              '-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground hover:text-foreground',
              pathname === t.href && 'border-primary font-medium text-foreground',
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="max-w-3xl">{children}</div>
    </>
  );
}
