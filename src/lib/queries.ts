'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from './api';
import type {
  Booking,
  Business,
  Callback,
  ConversationDetail,
  ConversationRow,
  ConversationStatus,
  Dashboard,
  DayHours,
  Faq,
  Me,
  Notification,
  Service,
  StaffMember,
  SummaryPayload,
} from './types';

export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: () => api<{ user: Me }>('/auth/me').then((r) => r.user) });

export const useBusiness = (enabled = true) =>
  useQuery({
    queryKey: ['business'],
    queryFn: () => api<{ business: Business }>('/business').then((r) => r.business),
    enabled,
  });

export const useDashboard = (range: 7 | 30) =>
  useQuery({
    queryKey: ['dashboard', range],
    queryFn: () => api<Dashboard>(`/dashboard?range=${range}`),
    refetchInterval: 15_000,
  });

export const useConversations = (params: {
  status?: ConversationStatus;
  q?: string;
  page: number;
}) => {
  const qs = new URLSearchParams({ page: String(params.page), pageSize: '30' });
  if (params.status) qs.set('status', params.status);
  if (params.q) qs.set('q', params.q);
  return useQuery({
    queryKey: ['conversations', params],
    queryFn: () =>
      api<{
        conversations: ConversationRow[];
        total: number;
        counts: Record<ConversationStatus, number>;
      }>(`/conversations?${qs}`),
    refetchInterval: 5_000,
    placeholderData: (prev) => prev,
  });
};

/** Live thread: polled every 3 s (spec §4.4). */
export const useConversation = (id: string) =>
  useQuery({
    queryKey: ['conversation', id],
    queryFn: () => api<ConversationDetail>(`/conversations/${id}`),
    refetchInterval: 3_000,
  });

export function useConversationAction(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      input: { action: 'takeover' | 'handback' | 'close' } | { action: 'reply'; body: string },
    ) =>
      api(`/conversations/${id}/${input.action}`, {
        method: 'POST',
        body: input.action === 'reply' ? { body: input.body } : undefined,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['conversation', id] });
      void qc.invalidateQueries({ queryKey: ['conversations'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export const useBookings = (from: string, to: string, staffId?: string) =>
  useQuery({
    queryKey: ['bookings', from, to, staffId],
    queryFn: () => {
      const qs = new URLSearchParams({ from, to });
      if (staffId) qs.set('staffId', staffId);
      return api<{ timezone: string; bookings: Booking[] }>(`/bookings?${qs}`);
    },
    refetchInterval: 15_000,
    placeholderData: (prev) => prev,
  });

export const useServices = () =>
  useQuery({
    queryKey: ['services'],
    queryFn: () => api<{ services: Service[] }>('/services').then((r) => r.services),
  });
export const useStaff = () =>
  useQuery({
    queryKey: ['staff'],
    queryFn: () => api<{ staff: StaffMember[] }>('/staff').then((r) => r.staff),
  });
export const useFaqs = () =>
  useQuery({
    queryKey: ['faqs'],
    queryFn: () => api<{ faqs: Faq[] }>('/faqs').then((r) => r.faqs),
  });
export const useHours = () =>
  useQuery({
    queryKey: ['hours'],
    queryFn: () => api<{ hours: DayHours[] }>('/hours').then((r) => r.hours),
  });

export const useCallbacks = () =>
  useQuery({
    queryKey: ['callbacks'],
    queryFn: () => api<{ callbacks: Callback[] }>('/callbacks').then((r) => r.callbacks),
    refetchInterval: 10_000,
  });

export const useNotifications = () =>
  useQuery({
    queryKey: ['notifications'],
    queryFn: () => api<{ notifications: Notification[]; unread: number }>('/notifications'),
    refetchInterval: 15_000,
  });

export const useReportSummary = (range: 7 | 30) =>
  useQuery({
    queryKey: ['report', range],
    queryFn: () =>
      api<{
        kpis: Dashboard['kpis'];
        intents: { intent: string; n: number }[];
        statuses: { status: ConversationStatus; n: number }[];
        topServices: { service: string; n: number; revenueCents: number }[];
        agent: { toolCalls: number; guardrailBlocks: number };
      }>(`/reports/summary?range=${range}`),
  });

export const useDailySummaries = () =>
  useQuery({
    queryKey: ['daily-summaries'],
    queryFn: () =>
      api<{
        summaries: {
          id: string;
          localDate: string;
          payload: SummaryPayload;
          emailedTo: string | null;
          sentAt: string;
        }[];
        today: SummaryPayload;
      }>('/reports/daily'),
  });

export const useIntegrations = () =>
  useQuery({
    queryKey: ['integrations'],
    queryFn: () =>
      api<{
        telephony: {
          provider: string;
          phoneNumber: string;
          forwardToNumber: string | null;
          webhooks: Record<string, string>;
        };
        llm: { provider: string; model: string };
        email: { provider: string };
        voice?: {
          provider: 'vapi';
          enabled: boolean;
          signedEvents: boolean;
          assistant: {
            model: { url: string };
            server: { url: string };
          } & Record<string, unknown>;
        };
        calendar: {
          provider: string;
          googleAvailable: boolean;
          redirectUri: string;
          connected: boolean;
          accountEmail: string | null;
        };
      }>('/integrations'),
  });
