import { expect, type Page } from '@playwright/test';

export const OWNER = { email: 'owner@glowstudio.dev', password: 'Demo1234!' };

export async function login(page: Page, next = '/dashboard') {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Email').fill(OWNER.email);
  await page.getByLabel('Password').fill(OWNER.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(`**${next}`);
}

export const newCallerNumber = () =>
  `+1555${String(Math.floor(Math.random() * 9_000_000) + 1_000_000)}`;

/** Opens the simulator for Glow Studio Salon with a fresh caller and misses a call. */
export async function startCall(page: Page) {
  await page.goto('/simulator');
  const select = page.getByLabel('Business you called');
  const option = select.locator('option', { hasText: 'Glow Studio Salon' });
  await expect(option).toHaveCount(1);
  await select.selectOption((await option.getAttribute('value'))!);
  await page.getByLabel('Your (fake) number').fill(newCallerNumber());
  await page.getByTestId('call-and-miss').click();
  await expect(page.getByTestId('sim-in').first()).toContainText(
    'Sorry we missed your call at Glow Studio Salon',
    { timeout: 10_000 },
  );
}

/** Sends a text as the caller and returns the assistant's next reply. */
export async function text(page: Page, body: string): Promise<string> {
  const replies = page.getByTestId('sim-in');
  const before = await replies.count();
  await page.getByTestId('sim-input').fill(body);
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(replies).toHaveCount(before + 1, { timeout: 10_000 });
  return (await replies.last().innerText()).trim();
}
