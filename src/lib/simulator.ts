/** Helpers for the Phone Simulator. */

export const randomCaller = () =>
  `+1555${String(Math.floor(Math.random() * 9_000_000) + 1_000_000)}`;

export function suggestions(type: string): string[] {
  const service =
    type === 'CLINIC'
      ? 'a checkup and cleaning'
      : type === 'PLUMBER'
        ? 'a leak repair'
        : 'a haircut';
  const price =
    type === 'CLINIC' ? 'a filling' : type === 'PLUMBER' ? 'drain cleaning' : 'a haircut';
  const faq = type === 'CLINIC' ? 'Which insurance do you accept?' : 'Is there parking?';
  return [
    `Can I book ${service} tomorrow after 2?`,
    `How much is ${price}?`,
    faq,
    'How much is a tattoo?',
    'Can you call me back tomorrow morning?',
    'Can I talk to a real person?',
    'STOP',
  ];
}

/** The caller is waiting when their last message has no answer yet. */
export function isWaiting(messages: { direction: 'IN' | 'OUT' }[]): boolean {
  return messages.length > 0 && messages.at(-1)!.direction === 'IN';
}
