import Link from 'next/link';

import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-7', className)}>
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M11.2 8.5c.6-.3 1.3-.1 1.6.5l1.6 3.3c.3.6.1 1.2-.4 1.6l-1.3 1c.9 1.9 2.4 3.4 4.3 4.3l1-1.3c.4-.5 1-.7 1.6-.4l3.3 1.6c.6.3.8 1 .5 1.6l-.9 1.8c-.5 1-1.6 1.6-2.7 1.4-5.6-1-10-5.4-11-11-.2-1.1.4-2.2 1.4-2.7z"
        fill="#fff"
      />
      <circle cx="23" cy="9" r="3" fill="#ffb020" />
    </svg>
  );
}

export function Logo({ href = '/', className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn('flex items-center gap-2 font-semibold tracking-tight', className)}
    >
      <LogoMark />
      <span>MissedCall AI</span>
    </Link>
  );
}
