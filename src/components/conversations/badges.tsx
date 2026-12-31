import { Bot, MessageSquare, Phone, UserRound } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { INTENT_LABEL, STATUS_LABEL, STATUS_VARIANT } from '@/lib/format';
import type { Channel, ConversationStatus, Intent, Mode } from '@/lib/types';

export function StatusBadge({ status }: { status: ConversationStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{STATUS_LABEL[status]}</Badge>;
}

export function ModeBadge({ mode }: { mode: Mode }) {
  return mode === 'AI' ? (
    <Badge variant="secondary">
      <Bot className="size-3" aria-hidden /> AI
    </Badge>
  ) : (
    <Badge variant="warning">
      <UserRound className="size-3" aria-hidden /> Staff
    </Badge>
  );
}

export function IntentBadge({ intent }: { intent: Intent | null }) {
  if (!intent) return null;
  return <Badge variant="outline">{INTENT_LABEL[intent]}</Badge>;
}

export function ChannelBadge({ channel }: { channel?: Channel }) {
  return channel === 'VOICE' ? (
    <Badge variant="secondary" data-testid="channel-voice">
      <Phone className="size-3" aria-hidden /> Call
    </Badge>
  ) : (
    <Badge variant="outline">
      <MessageSquare className="size-3" aria-hidden /> SMS
    </Badge>
  );
}
