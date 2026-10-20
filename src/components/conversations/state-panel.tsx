import type { AgentState } from '@/lib/types';
import { INTENT_LABEL } from '@/lib/format';

/** The structured slots the agent has collected (spec §4.4 side panel). */
export function StatePanel({ state, intent }: { state: AgentState; intent: string | null }) {
  const rows: [string, string | undefined][] = [
    ['Intent', intent ? (INTENT_LABEL[intent as keyof typeof INTENT_LABEL] ?? intent) : undefined],
    ['Name', state.customerName],
    ['Service', state.serviceName],
    [
      'When',
      state.when ? `${state.when.label}${state.when.confirmed ? '' : ' (unconfirmed)'}` : undefined,
    ],
    ['Awaiting yes/no', state.pending?.summary],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="min-w-0 break-words">
            {v ?? <span className="text-muted-foreground">—</span>}
          </dd>
        </div>
      ))}
      {state.offeredSlots && state.offeredSlots.length > 0 && (
        <div className="col-span-2 mt-1">
          <dt className="mb-1 text-muted-foreground">Offered times</dt>
          <dd>
            <ol className="list-decimal space-y-0.5 pl-5 text-xs">
              {state.offeredSlots.map((s) => (
                <li key={s.start}>
                  {s.label} · {s.staffName}
                </li>
              ))}
            </ol>
          </dd>
        </div>
      )}
    </dl>
  );
}
