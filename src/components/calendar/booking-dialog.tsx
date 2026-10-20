'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Bot, MessagesSquare, UserRound } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { api, errorMessage } from '@/lib/api';
import { dateTimeLabel, money, phone, timeLabel } from '@/lib/format';
import type { Booking } from '@/lib/types';

export function BookingDialog({
  booking,
  tz,
  onClose,
}: {
  booking: Booking | null;
  tz: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const act = useMutation({
    mutationFn: (what: 'cancel' | 'complete') =>
      api(`/bookings/${booking!.id}/${what}`, { method: 'POST' }),
    onSuccess: (_d, what) => {
      toast.success(
        what === 'cancel' ? 'Booking cancelled; the customer was texted' : 'Marked as completed',
      );
      void qc.invalidateQueries({ queryKey: ['bookings'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Dialog open={Boolean(booking)} onOpenChange={(o) => !o && onClose()}>
      {booking && (
        <DialogContent
          title={`${booking.serviceName} · ${booking.customerName}`}
          description={`${dateTimeLabel(booking.startsAt, tz)}–${timeLabel(booking.endsAt, tz)}`}
        >
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">With</dt>
            <dd>{booking.staffName}</dd>
            <dt className="text-muted-foreground">Customer</dt>
            <dd>
              {booking.customerName} · {phone(booking.customerPhone)}
            </dd>
            <dt className="text-muted-foreground">Price</dt>
            <dd>{money(booking.priceCents)}</dd>
            <dt className="text-muted-foreground">Booked by</dt>
            <dd>
              {booking.source === 'AI' ? (
                <Badge variant="default">
                  <Bot className="size-3" aria-hidden /> AI assistant
                </Badge>
              ) : (
                <Badge variant="secondary">
                  <UserRound className="size-3" aria-hidden /> Staff
                </Badge>
              )}
            </dd>
            {booking.notes && (
              <>
                <dt className="text-muted-foreground">Notes</dt>
                <dd>{booking.notes}</dd>
              </>
            )}
          </dl>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            {booking.conversationId && (
              <Button asChild variant="ghost">
                <Link href={`/conversations/${booking.conversationId}`}>
                  <MessagesSquare /> Conversation
                </Link>
              </Button>
            )}
            {booking.status === 'CONFIRMED' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => act.mutate('complete')}
                  loading={act.isPending && act.variables === 'complete'}
                >
                  Mark completed
                </Button>
                <ConfirmDialog
                  trigger={<Button variant="destructive">Cancel booking</Button>}
                  title="Cancel this booking?"
                  description="The time is freed up and the customer gets a text saying it was cancelled."
                  confirmLabel="Cancel booking"
                  onConfirm={() => act.mutateAsync('cancel')}
                />
              </>
            )}
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
