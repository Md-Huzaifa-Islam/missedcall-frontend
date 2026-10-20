'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { HoursEditor, toRows, fromRows, type WeekRow } from '@/components/settings/hours-editor';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, NativeSelect, Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import { phone } from '@/lib/format';
import { useBusiness, useHours } from '@/lib/queries';
import type { Business } from '@/lib/types';

const TIMEZONES =
  typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : ['America/New_York'];

export default function BusinessSettings() {
  const business = useBusiness();
  const hours = useHours();
  const qc = useQueryClient();
  const [form, setForm] = useState<Business | null>(null);
  const [rows, setRows] = useState<WeekRow[] | null>(null);
  useEffect(() => {
    if (business.data && !form) setForm(business.data);
  }, [business.data, form]);
  useEffect(() => {
    if (hours.data && !rows)
      setRows(toRows(hours.data.map((h) => ({ weekday: h.weekday, start: h.open, end: h.close }))));
  }, [hours.data, rows]);

  const save = useMutation({
    mutationFn: async () => {
      const f = form!;
      await api('/business', {
        method: 'PATCH',
        body: {
          name: f.name,
          type: f.type,
          timezone: f.timezone,
          address: f.address,
          tone: f.tone,
          greetingTemplate: f.greetingTemplate,
          about: f.about,
          notifyEmail: f.notifyEmail || null,
          forwardToNumber: f.forwardToNumber || null,
        },
      });
      await api('/hours', {
        method: 'PUT',
        body: {
          hours: fromRows(rows!).map((r) => ({ weekday: r.weekday, open: r.start, close: r.end })),
        },
      });
    },
    onSuccess: () => {
      toast.success('Saved');
      void qc.invalidateQueries({ queryKey: ['business'] });
      void qc.invalidateQueries({ queryKey: ['hours'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!form || !rows) return <Skeleton className="h-96" />;
  const set = (patch: Partial<Business>) => setForm({ ...form, ...patch });
  const preview = (form.greetingTemplate || '').replaceAll('{business}', form.name);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>Business</CardTitle>
          <CardDescription>
            Texts come from {phone(form.phoneNumber)}. Times everywhere follow the timezone.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="b-name">
            <Input
              id="b-name"
              required
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          </Field>
          <Field label="Type" htmlFor="b-type">
            <NativeSelect
              id="b-type"
              value={form.type}
              onChange={(e) => set({ type: e.target.value as Business['type'] })}
            >
              <option value="SALON">Salon</option>
              <option value="CLINIC">Clinic</option>
              <option value="PLUMBER">Plumber / home services</option>
              <option value="OTHER">Other</option>
            </NativeSelect>
          </Field>
          <Field label="Timezone" htmlFor="b-tz">
            <NativeSelect
              id="b-tz"
              value={form.timezone}
              onChange={(e) => set({ timezone: e.target.value })}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz}>{tz}</option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Address" htmlFor="b-address">
            <Input
              id="b-address"
              value={form.address}
              onChange={(e) => set({ address: e.target.value })}
            />
          </Field>
          <Field
            label="Owner notification email"
            htmlFor="b-email"
            hint="Booking alerts and the daily summary. Defaults to your login email."
          >
            <Input
              id="b-email"
              type="email"
              value={form.notifyEmail ?? ''}
              onChange={(e) => set({ notifyEmail: e.target.value })}
            />
          </Field>
          <Field
            label="Forward calls to (real Twilio)"
            htmlFor="b-forward"
            hint="Calls ring this phone for 20 s first; unanswered ones get the text."
          >
            <Input
              id="b-forward"
              type="tel"
              value={form.forwardToNumber ?? ''}
              onChange={(e) => set({ forwardToNumber: e.target.value })}
              placeholder="+1 555 123 4567"
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Assistant</CardTitle>
          <CardDescription>
            How the assistant sounds. It only states facts from your services, FAQ and this “about”
            text.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Field label="Tone" htmlFor="b-tone">
            <NativeSelect
              id="b-tone"
              value={form.tone}
              onChange={(e) => set({ tone: e.target.value as Business['tone'] })}
              className="sm:w-60"
            >
              <option value="FRIENDLY">Friendly</option>
              <option value="PROFESSIONAL">Professional</option>
            </NativeSelect>
          </Field>
          <Field
            label="Greeting text"
            htmlFor="b-greeting"
            hint={`Use {business} for the name. Preview: “${preview}”`}
          >
            <Textarea
              id="b-greeting"
              value={form.greetingTemplate}
              onChange={(e) => set({ greetingTemplate: e.target.value })}
              maxLength={320}
            />
          </Field>
          <Field label="About us" htmlFor="b-about">
            <Textarea
              id="b-about"
              value={form.about}
              onChange={(e) => set({ about: e.target.value })}
              rows={3}
            />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Opening hours</CardTitle>
          <CardDescription>
            Nothing is offered outside these hours, whatever staff hours say.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HoursEditor rows={rows} onChange={setRows} idPrefix="open" />
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button type="submit" loading={save.isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
