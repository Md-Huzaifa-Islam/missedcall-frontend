'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { HelpCircle, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Input, Textarea } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import { useFaqs } from '@/lib/queries';
import type { Faq } from '@/lib/types';

function FaqEditor({ faq }: { faq: Faq }) {
  const qc = useQueryClient();
  const [q, setQ] = useState(faq.question);
  const [a, setA] = useState(faq.answer);
  const dirty = q !== faq.question || a !== faq.answer;
  const save = useMutation({
    mutationFn: () => api(`/faqs/${faq.id}`, { method: 'PATCH', body: { question: q, answer: a } }),
    onSuccess: () => {
      toast.success('Saved');
      void qc.invalidateQueries({ queryKey: ['faqs'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: () => api(`/faqs/${faq.id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['faqs'] }),
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className="grid gap-2 px-4 py-3">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Question"
        className="font-medium"
      />
      <Textarea value={a} onChange={(e) => setA(e.target.value)} aria-label="Answer" rows={2} />
      <div className="flex justify-end gap-2">
        <ConfirmDialog
          trigger={
            <Button variant="ghost" size="sm">
              <Trash2 /> Delete
            </Button>
          }
          title="Delete this FAQ?"
          description="The assistant will no longer be able to answer it."
          confirmLabel="Delete"
          onConfirm={() => remove.mutateAsync()}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={!dirty}
          onClick={() => save.mutate()}
          loading={save.isPending}
        >
          Save
        </Button>
      </div>
    </div>
  );
}

export default function FaqSettings() {
  const faqs = useFaqs();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [a, setA] = useState('');
  const add = useMutation({
    mutationFn: () => api('/faqs', { method: 'POST', body: { question: q, answer: a } }),
    onSuccess: () => {
      toast.success('Added');
      setQ('');
      setA('');
      void qc.invalidateQueries({ queryKey: ['faqs'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        The assistant answers policy and practical questions from these answers only. Anything else
        gets a call-back offer. Mention prices here only if you want them quoted.
      </p>
      <Card>
        <CardContent className="grid gap-3 p-4">
          <Field label="Question" htmlFor="f-q">
            <Input
              id="f-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Do you have parking?"
            />
          </Field>
          <Field label="Answer" htmlFor="f-a">
            <Textarea id="f-a" value={a} onChange={(e) => setA(e.target.value)} rows={2} />
          </Field>
          <div className="flex justify-end">
            <Button
              onClick={() => add.mutate()}
              disabled={q.trim().length < 3 || !a.trim()}
              loading={add.isPending}
            >
              <Plus /> Add FAQ
            </Button>
          </div>
        </CardContent>
      </Card>
      {faqs.isLoading ? (
        <Skeleton className="h-40" />
      ) : !faqs.data?.length ? (
        <EmptyState
          icon={HelpCircle}
          title="No FAQ yet"
          description="Add the questions callers ask most: parking, cancellations, insurance, payment."
        />
      ) : (
        <Card className="divide-y">
          {faqs.data.map((f) => (
            <FaqEditor key={f.id} faq={f} />
          ))}
        </Card>
      )}
    </div>
  );
}
