/** API shapes used by the UI (mirrors the backend's responses; the repos share no code). */

export type ConversationStatus = 'ACTIVE' | 'BOOKED' | 'NEEDS_HUMAN' | 'CLOSED';
export type Mode = 'AI' | 'HUMAN';
export type Intent =
  'BOOK' | 'RESCHEDULE' | 'CANCEL' | 'FAQ' | 'CALLBACK_REQUEST' | 'HUMAN' | 'OTHER';

export interface Me {
  id: string;
  email: string;
  name: string;
  role: 'OWNER' | 'STAFF';
  businessId: string | null;
}

export interface Business {
  id: string;
  name: string;
  type: 'CLINIC' | 'SALON' | 'PLUMBER' | 'OTHER';
  timezone: string;
  phoneNumber: string;
  address: string;
  tone: 'FRIENDLY' | 'PROFESSIONAL';
  language: string;
  greetingTemplate: string;
  about: string;
  notifyEmail: string | null;
  forwardToNumber: string | null;
}

export interface DayHours {
  weekday: number;
  open: string;
  close: string;
}
export interface StaffHours {
  weekday: number;
  start: string;
  end: string;
}

export interface Service {
  id: string;
  name: string;
  durationMin: number;
  priceCents: number;
  bufferMin: number;
  active: boolean;
  staffIds: string[];
}

export interface StaffMember {
  id: string;
  name: string;
  active: boolean;
  hours: StaffHours[];
  serviceIds: string[];
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
}

export interface Kpis {
  rangeDays: number;
  missedCalls: number;
  conversationsStarted: number;
  responseRate: number;
  bookingsRecovered: number;
  recoveredRevenueCents: number;
  avgFirstResponseMs: number | null;
}

export interface Dashboard {
  kpis: Kpis;
  previous: Kpis;
  series: { date: string; missedCalls: number; bookings: number }[];
  needsHuman: number;
  openCallbacks: number;
  bookingsToday: number;
}

export type Channel = 'SMS' | 'VOICE';

export interface CallRow {
  id: string;
  kind?: 'MISSED' | 'VOICE_AGENT';
  status: string;
  createdAt: string;
  firstResponseMs: number | null;
  endedAt?: string | null;
  endedReason?: string | null;
  durationSec?: number | null;
  recordingUrl?: string | null;
  summary?: string | null;
}

export interface ConversationRow {
  id: string;
  status: ConversationStatus;
  mode: Mode;
  channel?: Channel;
  intent: Intent | null;
  lastMessageAt: string;
  createdAt: string;
  customerName: string | null;
  customerPhone: string;
  optedOut: boolean;
  preview: string | null;
}

export interface Message {
  id: string;
  direction: 'IN' | 'OUT';
  sender: 'CUSTOMER' | 'AI' | 'HUMAN' | 'SYSTEM';
  body: string;
  createdAt: string;
  deliveryStatus: string | null;
}

export interface AgentStep {
  id: string;
  messageId: string | null;
  intent: string | null;
  toolName: string | null;
  toolArgs: unknown;
  toolResult: unknown;
  latencyMs: number;
  model: string;
  createdAt: string;
}

export interface AgentState {
  intent?: Intent;
  customerName?: string;
  serviceName?: string;
  staffName?: string;
  when?: { text: string; label: string; confirmed: boolean };
  offeredSlots?: { start: string; staffName: string; label: string }[];
  pending?: { action: string; summary: string; askedAt: string };
  bookingId?: string;
}

export interface ConversationDetail {
  conversation: {
    id: string;
    status: ConversationStatus;
    mode: Mode;
    intent: Intent | null;
    agentTurns: number;
    channel?: Channel;
    needsHumanReason: string | null;
    state: AgentState;
    createdAt: string;
  };
  customer: { id: string; name: string | null; phone: string; optedOut: boolean };
  messages: Message[];
  steps: AgentStep[];
  calls: CallRow[];
  bookings: {
    id: string;
    status: string;
    label: string;
    service: string;
    staff: string;
    priceCents: number;
    source: string;
  }[];
  callbacks: Callback[];
}

export interface Booking {
  id: string;
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  source: 'AI' | 'MANUAL';
  startsAt: string;
  endsAt: string;
  customerName: string;
  customerPhone: string;
  notes: string | null;
  priceCents: number;
  serviceId: string;
  serviceName: string;
  staffId: string;
  staffName: string;
  conversationId: string | null;
  label: string;
}

export interface Callback {
  id: string;
  reason: string;
  preferredTime: string;
  done: boolean;
  doneAt: string | null;
  createdAt: string;
  conversationId: string | null;
  customerName?: string | null;
  customerPhone?: string;
}

export interface Notification {
  id: string;
  kind: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface SummaryPayload {
  businessName: string;
  localDate: string;
  missedCalls: number;
  bookingsMade: number;
  bookedRevenueCents: number;
  callbacksRequested: number;
  unresolved: { conversationId: string; customer: string; status: string; lastMessageAt: string }[];
}

export interface SimThread {
  business: { id: string; name: string; phoneNumber: string; timezone: string };
  phone: string;
  messages: { id: string; direction: 'IN' | 'OUT'; body: string; createdAt: string }[];
  internals: {
    customer: { name: string | null; optedOut: boolean };
    conversation: {
      id: string;
      status: ConversationStatus;
      mode: Mode;
      intent: Intent | null;
      agentTurns: number;
      state: AgentState & { mock?: unknown };
    } | null;
    steps: AgentStep[];
    bookings: { id: string; status: string; label: string; service: string; staff: string }[];
  } | null;
}
