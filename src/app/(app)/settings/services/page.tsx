'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Scissors, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import { minutes, money } from '@/lib/format';
import { useServices, useStaff } from '@/lib/queries';
import type { Service } from '@/lib/types';

type Draft = {
  id?: string;
  name: string;
  durationMin: number;
  price: string;
  bufferMin: number;
  active: boolean;
  staffIds: string[];
};
const blank: Draft = {
  name: '',
  durationMin: 30,
  price: '',
  bufferMin: 0,
  active: true,
  staffIds: [],
};

export default function ServicesSettings() {
  const services = useServices();
  const staff = useStaff();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const done = (msg: string) => {
    toast.success(msg);
    void qc.invalidateQueries({ queryKey: ['services'] });
    void qc.invalidateQueries({ queryKey: ['staff'] });
  };
  const save = useMutation({
    mutationFn: (d: Draft) => {
      const body = {
        name: d.name,
        durationMin: d.durationMin,
        priceCents: Math.round(Number(d.price) * 100),
        bufferMin: d.bufferMin,
        active: d.active,
        staffIds: d.staffIds,
      };
      return d.id
        ? api(`/services/${d.id}`, { method: 'PATCH', body })
        : api('/services', { method: 'POST', body });
    },
    onSuccess: () => {
      done('Service saved');
      setDraft(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (s: Service) =>
      api<{ deleted: boolean }>(`/services/${s.id}`, { method: 'DELETE' }),
    onSuccess: (r) =>
      done(r.deleted ? 'Service deleted' : 'Service has bookings, so it was deactivated instead'),
    onError: (e) => toast.error(errorMessage(e)),
  });
  const staffName = (id: string) => staff.data?.find((s) => s.id === id)?.name ?? '?';

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          The assistant quotes exactly these prices and nothing else.
        </p>
        <Button onClick={() => setDraft(blank)}>
          <Plus /> Add service
        </Button>
      </div>
      {services.isLoading ? (
        <Skeleton className="h-48" />
      ) : !services.data?.length ? (
        <EmptyState icon={Scissors} title="No services" description="Add what callers can book." />
      ) : (
        <Card className="divide-y">
          {services.data.map((s) => (
            <div key={s.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-medium">
                  {s.name} {!s.active && <Badge variant="secondary">inactive</Badge>}
                </div>
                <div className="text-sm text-muted-foreground">
                  {money(s.priceCents, { cents: true })} · {minutes(s.durationMin)}
                  {s.bufferMin ? ` + ${s.bufferMin} min buffer` : ''} ·{' '}
                  {s.staffIds.map(staffName).join(', ') || 'no staff assigned'}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit ${s.name}`}
                onClick={() =>
                  setDraft({
                    id: s.id,
                    name: s.name,
                    durationMin: s.durationMin,
                    price: (s.priceCents / 100).toFixed(2),
                    bufferMin: s.bufferMin,
                    active: s.active,
                    staffIds: s.staffIds,
                  })
                }
              >
                <Pencil />
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="icon" aria-label={`Delete ${s.name}`}>
                    <Trash2 />
                  </Button>
                }
                title={`Delete ${s.name}?`}
                description="Callers can no longer book it. If it has bookings it is deactivated instead, so history stays intact."
                confirmLabel="Delete"
                onConfirm={() => remove.mutateAsync(s)}
              />
            </div>
          ))}
        </Card>
      )}
      <Dialog open={Boolean(draft)} onOpenChange={(o) => !o && setDraft(null)}>
        {draft && (
          <DialogContent title={draft.id ? 'Edit service' : 'New service'}>
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate(draft);
              }}
            >
              <Field label="Name" htmlFor="s-name">
                <Input
                  id="s-name"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Price ($)" htmlFor="s-price">
                  <Input
                    id="s-price"
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    value={draft.price}
                    onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  />
                </Field>
                <Field label="Minutes" htmlFor="s-dur">
                  <Input
                    id="s-dur"
                    required
                    type="number"
                    min={5}
                    step={5}
                    value={draft.durationMin}
                    onChange={(e) => setDraft({ ...draft, durationMin: Number(e.target.value) })}
                  />
                </Field>
                <Field label="Buffer" htmlFor="s-buf" hint="Cleanup after">
                  <Input
                    id="s-buf"
                    type="number"
                    min={0}
                    step={5}
                    value={draft.bufferMin}
                    onChange={(e) => setDraft({ ...draft, bufferMin: Number(e.target.value) })}
                  />
                </Field>
              </div>
              <fieldset>
                <legend className="mb-1.5 text-sm font-medium">Who performs it</legend>
                <div className="flex flex-wrap gap-3">
                  {staff.data?.map((m) => (
                    <label key={m.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--primary)]"
                        checked={draft.staffIds.includes(m.id)}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            staffIds: e.target.checked
                              ? [...draft.staffIds, m.id]
                              : draft.staffIds.filter((x) => x !== m.id),
                          })
                        }
                      />
                      {m.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={draft.active}
                  onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                />
                Bookable
              </label>
              <div className="flex justify-end">
                <Button type="submit" loading={save.isPending}>
                  Save
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
