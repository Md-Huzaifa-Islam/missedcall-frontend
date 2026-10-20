'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { DateTime } from 'luxon';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, NativeSelect } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { api, errorMessage } from '@/lib/api';
import { money } from '@/lib/format';
import { useServices, useStaff } from '@/lib/queries';

/** Staff-entered booking: pick a service and day, then one of the real open times. */
export function NewBooking({
  open,
  onOpenChange,
  tz,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  tz: string;
}) {
  const services = useServices();
  const staff = useStaff();
  const qc = useQueryClient();
  const [serviceId, setServiceId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [day, setDay] = useState(() => DateTime.now().setZone(tz).plus({ days: 1 }).toISODate()!);
  const [slot, setSlot] = useState('');
  const [name, setName] = useState('');
  const [phoneNo, setPhoneNo] = useState('');
  const from = DateTime.fromISO(day, { zone: tz }).startOf('day');

  const slots = useQuery({
    queryKey: ['availability', serviceId, staffId, day],
    enabled: open && Boolean(serviceId),
    queryFn: () =>
      api<{ slots: { start: string; staffId: string; staffName: string; label: string }[] }>(
        `/availability?${new URLSearchParams({
          serviceId,
          from: from.toISO()!,
          to: from.plus({ days: 1 }).toISO()!,
          ...(staffId ? { staffId } : {}),
        })}`,
      ),
  });
  const choice = slots.data?.slots.find((s) => `${s.start}|${s.staffId}` === slot);

  const create = useMutation({
    mutationFn: () =>
      api('/bookings', {
        method: 'POST',
        body: {
          serviceId,
          staffId: choice!.staffId,
          startsAt: choice!.start,
          customerName: name,
          customerPhone: phoneNo,
        },
      }),
    onSuccess: () => {
      toast.success('Booked; the customer gets a confirmation text');
      void qc.invalidateQueries({ queryKey: ['bookings'] });
      onOpenChange(false);
      setSlot('');
      setName('');
      setPhoneNo('');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const qualified =
    staff.data?.filter((s) => s.active && (!serviceId || s.serviceIds.includes(serviceId))) ?? [];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="New booking"
        description="Only times that are actually free are offered."
      >
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (choice) create.mutate();
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Service" htmlFor="nb-service">
              <NativeSelect
                id="nb-service"
                required
                value={serviceId}
                onChange={(e) => (setServiceId(e.target.value), setSlot(''))}
              >
                <option value="">Choose…</option>
                {services.data
                  ?.filter((s) => s.active)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} · {money(s.priceCents)}
                    </option>
                  ))}
              </NativeSelect>
            </Field>
            <Field label="Staff" htmlFor="nb-staff">
              <NativeSelect
                id="nb-staff"
                value={staffId}
                onChange={(e) => (setStaffId(e.target.value), setSlot(''))}
              >
                <option value="">Anyone</option>
                {qualified.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Day" htmlFor="nb-day">
              <Input
                id="nb-day"
                type="date"
                required
                value={day}
                onChange={(e) => (setDay(e.target.value), setSlot(''))}
              />
            </Field>
            <Field
              label="Time"
              htmlFor="nb-slot"
              hint={
                serviceId && slots.data?.slots.length === 0 ? 'No free times that day.' : undefined
              }
            >
              <NativeSelect
                id="nb-slot"
                required
                value={slot}
                onChange={(e) => setSlot(e.target.value)}
                disabled={!slots.data?.slots.length}
              >
                <option value="">
                  {serviceId ? (slots.isLoading ? 'Loading…' : 'Choose…') : 'Pick a service first'}
                </option>
                {slots.data?.slots.map((s) => (
                  <option key={`${s.start}|${s.staffId}`} value={`${s.start}|${s.staffId}`}>
                    {DateTime.fromISO(s.start, { zone: tz }).toFormat('h:mm a')} · {s.staffName}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Customer name" htmlFor="nb-name">
              <Input id="nb-name" required value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Customer phone" htmlFor="nb-phone">
              <Input
                id="nb-phone"
                type="tel"
                required
                placeholder="+1 555 123 4567"
                value={phoneNo}
                onChange={(e) => setPhoneNo(e.target.value)}
              />
            </Field>
          </div>
          <div className="mt-2 flex justify-end">
            <Button type="submit" disabled={!choice} loading={create.isPending}>
              Book
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
