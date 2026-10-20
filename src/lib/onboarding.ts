/** Starter content for the onboarding wizard, per business type. Everything is editable. */

export type BizType = 'SALON' | 'CLINIC' | 'PLUMBER' | 'OTHER';

export interface DraftService {
  name: string;
  durationMin: number;
  price: string;
  bufferMin: number;
  staffNames: string[];
}

export const TEMPLATES: Record<
  BizType,
  { services: Omit<DraftService, 'staffNames'>[]; faqs: { question: string; answer: string }[] }
> = {
  SALON: {
    services: [
      { name: 'Haircut', durationMin: 45, price: '45', bufferMin: 15 },
      { name: 'Blowout', durationMin: 30, price: '35', bufferMin: 10 },
      { name: 'Color', durationMin: 90, price: '95', bufferMin: 15 },
    ],
    faqs: [
      {
        question: 'What is your cancellation policy?',
        answer: 'Please give us 24 hours notice to cancel or reschedule.',
      },
    ],
  },
  CLINIC: {
    services: [
      { name: 'Checkup', durationMin: 60, price: '120', bufferMin: 10 },
      { name: 'Follow-up visit', durationMin: 30, price: '80', bufferMin: 10 },
    ],
    faqs: [
      {
        question: 'Which insurance do you accept?',
        answer: 'Please list the plans you accept here.',
      },
    ],
  },
  PLUMBER: {
    services: [
      { name: 'Leak repair', durationMin: 60, price: '120', bufferMin: 30 },
      { name: 'Drain cleaning', durationMin: 60, price: '150', bufferMin: 30 },
    ],
    faqs: [
      {
        question: 'Which areas do you cover?',
        answer: 'Please list the neighbourhoods or zip codes you serve.',
      },
    ],
  },
  OTHER: {
    services: [{ name: 'Consultation', durationMin: 30, price: '50', bufferMin: 0 }],
    faqs: [],
  },
};

export function validateStep(
  step: number,
  d: { name: string; staff: { name: string }[]; services: DraftService[]; openDays: number },
): string | null {
  if (step === 0 && d.name.trim().length < 2) return 'Enter your business name.';
  if (step === 1 && d.openDays === 0) return 'Open at least one day.';
  if (step === 2) {
    if (!d.staff.length || d.staff.some((s) => !s.name.trim()))
      return 'Add at least one staff member, each with a name.';
    if (new Set(d.staff.map((s) => s.name.trim())).size !== d.staff.length)
      return 'Staff names must be unique.';
  }
  if (step === 3) {
    if (!d.services.length) return 'Add at least one service.';
    for (const s of d.services) {
      if (!s.name.trim()) return 'Every service needs a name.';
      if (!(Number(s.price) >= 0) || s.price === '') return `Enter a price for ${s.name}.`;
      if (!s.staffNames.length) return `Pick who performs ${s.name}.`;
    }
  }
  return null;
}
