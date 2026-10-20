'use client';

import { ChevronRight, ShieldAlert, Wrench } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import type { AgentStep } from '@/lib/types';
import { cn } from '@/lib/utils';

const json = (v: unknown) => JSON.stringify(v, null, 2);

/** What the agent did: one row per tool call, guardrail block or reply, with args and results. */
export function AgentSteps({ steps, compact }: { steps: AgentStep[]; compact?: boolean }) {
  const shown = steps.filter((s) => s.toolName !== null);
  if (!shown.length) return <p className="text-sm text-muted-foreground">No tool calls yet.</p>;
  return (
    <ol className="space-y-1.5">
      {shown.map((s) => {
        const result = (s.toolResult ?? {}) as Record<string, unknown>;
        const guard = s.toolName === 'guardrail';
        const failed = result.ok === false;
        return (
          <li key={s.id}>
            <details
              className={cn(
                'group rounded-md border bg-card text-xs',
                guard && 'border-warning/60',
              )}
            >
              <summary className="flex min-w-0 cursor-pointer list-none items-center gap-2 px-2.5 py-1.5">
                <ChevronRight
                  className="size-3 shrink-0 transition-transform group-open:rotate-90"
                  aria-hidden
                />
                {guard ? (
                  <ShieldAlert className="size-3.5 shrink-0" aria-hidden />
                ) : (
                  <Wrench className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <code className="font-semibold">
                  {guard ? 'guardrail blocked a draft' : s.toolName}
                </code>
                {typeof result.status === 'string' && (
                  <Badge variant={result.status === 'BOOKED' ? 'success' : 'secondary'}>
                    {result.status}
                  </Badge>
                )}
                {failed && <Badge variant="destructive">{String(result.error ?? 'error')}</Badge>}
                {!compact && (
                  <span className="ml-auto shrink-0 tabular-nums text-muted-foreground">
                    {s.latencyMs} ms
                  </span>
                )}
              </summary>
              <div className="grid gap-2 border-t px-2.5 py-2">
                <div>
                  <div className="mb-0.5 font-medium text-muted-foreground">Arguments</div>
                  <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2">
                    {json(s.toolArgs)}
                  </pre>
                </div>
                <div>
                  <div className="mb-0.5 font-medium text-muted-foreground">Result</div>
                  <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-all rounded bg-muted p-2">
                    {json(s.toolResult)}
                  </pre>
                </div>
                <div className="text-muted-foreground">
                  model {s.model} · intent {s.intent ?? '—'}
                </div>
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
