import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/**
 * Stat tile: label, hero value, change vs the previous period. Deltas wear text ink plus
 * an arrow, never color alone; `goodWhenUp` decides whether a rise reads as good.
 */
export function KpiTile({
  label,
  value,
  icon: Icon,
  change,
  goodWhenUp = true,
  hint,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  change: number | null;
  goodWhenUp?: boolean;
  hint?: string;
}) {
  const flat = change === null || Math.abs(change) < 0.005;
  const up = change !== null && change > 0;
  const good = flat ? null : up === goodWhenUp;
  const Arrow = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
        <span className="truncate" title={label}>
          {label}
        </span>
        <Icon className="size-4 shrink-0" aria-hidden />
      </div>
      <div className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
      <div className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground">
        <span
          className={cn(
            'inline-flex items-center gap-0.5 rounded px-1 font-medium',
            good === true && 'bg-success/12 text-foreground',
            good === false && 'bg-destructive/10 text-foreground',
          )}
        >
          <Arrow className="size-3" aria-hidden />
          {change === null ? 'new' : `${Math.abs(Math.round(change * 100))}%`}
        </span>
        <span className="truncate">{hint ?? 'vs previous period'}</span>
      </div>
    </Card>
  );
}
