'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { fromRows, HoursEditor, toRows, type WeekRow } from '@/components/settings/hours-editor';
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
import { WEEKDAYS } from '@/lib/format';
import { useServices, useStaff } from '@/lib/queries';
import type { StaffMember } from '@/lib/types';

type Draft = { id?: string; name: string; active: boolean; rows: WeekRow[]; serviceIds: string[] };

const summary = (m: StaffMember) =>
  m.hours.length
    ? m.hours.map((h) => `${WEEKDAYS[h.weekday - 1]!.slice(0, 3)} ${h.start}–${h.end}`).join(', ')
    : 'No working hours';

export default function StaffSettings() {
  const staff = useStaff();
  const services = useServices();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['staff'] });
    void qc.invalidateQueries({ queryKey: ['services'] });
  };
  const save = useMutation({
    mutationFn: (d: Draft) => {
      const body = {
        name: d.name,
        active: d.active,
        hours: fromRows(d.rows),
        serviceIds: d.serviceIds,
      };
      return d.id
        ? api(`/staff/${d.id}`, { method: 'PATCH', body })
        : api('/staff', { method: 'POST', body });
    },
    onSuccess: () => {
      toast.success('Saved');
      setDraft(null);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (m: StaffMember) =>
      api<{ deleted: boolean }>(`/staff/${m.id}`, { method: 'DELETE' }),
    onSuccess: (r) => {
      toast.success(r.deleted ? 'Removed' : 'Has bookings, so deactivated instead');
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Availability is opening hours ∩ each person&apos;s hours, minus their bookings.
        </p>
        <Button
          onClick={() => setDraft({ name: '', active: true, rows: toRows([]), serviceIds: [] })}
        >
          <Plus /> Add staff
        </Button>
      </div>
      {staff.isLoading ? (
        <Skeleton className="h-48" />
      ) : !staff.data?.length ? (
        <EmptyState
          icon={Users}
          title="No staff"
          description="Add the people who perform your services."
        />
      ) : (
        <Card className="divide-y">
          {staff.data.map((m) => (
            <div key={m.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-medium">
                  {m.name} {!m.active && <Badge variant="secondary">inactive</Badge>}
                </div>
                <div className="truncate text-sm text-muted-foreground">{summary(m)}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {m.serviceIds
                    .map((id) => services.data?.find((s) => s.id === id)?.name)
                    .filter(Boolean)
                    .join(', ') || 'No services'}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Edit ${m.name}`}
                onClick={() =>
                  setDraft({
                    id: m.id,
                    name: m.name,
                    active: m.active,
                    rows: toRows(m.hours),
                    serviceIds: m.serviceIds,
                  })
                }
              >
                <Pencil />
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="icon" aria-label={`Remove ${m.name}`}>
                    <Trash2 />
                  </Button>
                }
                title={`Remove ${m.name}?`}
                description="They won't be offered for new bookings. If they have bookings they're deactivated instead."
                confirmLabel="Remove"
                onConfirm={() => remove.mutateAsync(m)}
              />
            </div>
          ))}
        </Card>
      )}
      <Dialog open={Boolean(draft)} onOpenChange={(o) => !o && setDraft(null)}>
        {draft && (
          <DialogContent
            title={draft.id ? `Edit ${draft.name}` : 'New staff member'}
            className="max-w-2xl"
          >
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate(draft);
              }}
            >
              <Field label="Name" htmlFor="m-name">
                <Input
                  id="m-name"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </Field>
              <div>
                <div className="mb-1.5 text-sm font-medium">Working hours</div>
                <HoursEditor
                  rows={draft.rows}
                  onChange={(rows) => setDraft({ ...draft, rows })}
                  idPrefix="staff"
                />
              </div>
              <fieldset>
                <legend className="mb-1.5 text-sm font-medium">Services</legend>
                <div className="flex flex-wrap gap-3">
                  {services.data?.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="size-4 accent-[var(--primary)]"
                        checked={draft.serviceIds.includes(s.id)}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            serviceIds: e.target.checked
                              ? [...draft.serviceIds, s.id]
                              : draft.serviceIds.filter((x) => x !== s.id),
                          })
                        }
                      />
                      {s.name}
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
                Active (can be booked)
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
