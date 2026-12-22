import { expect, test } from '@playwright/test';

import { login, startCall, text } from './helpers';

/**
 * Runs against a seeded stack (backend compose + `pnpm seed`, then this app). Each test uses
 * a fresh caller number, so tests are independent of each other and of the seed data.
 */

test('simulator booking appears in the calendar and the dashboard KPIs update', async ({
  page,
}) => {
  await login(page);
  const kpi = page
    .locator('section[aria-label="Key numbers"] >> text=Bookings recovered')
    .locator('xpath=../..');
  const before = Number((await kpi.locator('.text-2xl').innerText()).trim());

  await startCall(page);
  // Letters only, like a real name; random so repeated runs don't collide.
  const name = `Pat ${Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')}`;
  let reply = await text(page, 'Can I book a haircut tomorrow after 2?');
  expect(reply).toMatch(/Reply with a number/);
  reply = await text(page, '1');
  expect(reply).toBe('Great choice! What name should I put the booking under?');
  reply = await text(page, name);
  expect(reply).toMatch(/^Haircut with \w+, .+, correct\?$/);
  reply = await text(page, 'yes');
  expect(reply).toMatch(/^You're booked! Haircut with/);

  // Agent internals show the validated tool calls.
  await expect(page.getByText('create_booking').first()).toBeVisible();
  await expect(page.getByTestId('sim-booking')).toContainText('confirmed');

  // Calendar: find the booking this week or next.
  const loaded = () =>
    page.waitForResponse((r) => r.url().includes('/api/backend/bookings?') && r.ok());
  await Promise.all([loaded(), page.goto('/calendar')]);
  const booking = page.getByTestId('calendar-booking').filter({ hasText: name });
  // The week renders just after its data arrives: give it a moment before trying next week.
  await booking.waitFor({ timeout: 3_000 }).catch(() => undefined);
  if (!(await booking.count()))
    await Promise.all([loaded(), page.getByRole('button', { name: 'Next' }).click()]);
  await expect(booking).toBeVisible();
  await booking.click();
  await expect(page.getByRole('dialog')).toContainText('AI assistant');
  await page.keyboard.press('Escape');

  // Dashboard: one more recovered booking.
  await page.goto('/dashboard');
  await expect(kpi.locator('.text-2xl')).toHaveText(String(before + 1), { timeout: 20_000 });
});

test('owner takeover pauses the AI and hand-back resumes it', async ({ page, context }) => {
  await login(page);
  const sim = await context.newPage();
  await startCall(sim);
  expect(await text(sim, 'Is there parking?')).toContain('Street parking');

  // Open this caller's thread from the simulator (other tests create conversations too).
  const href = await sim
    .getByRole('link', { name: /Open in the owner inbox/ })
    .getAttribute('href');
  await page.goto(href!);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Take over' }).click();
  await expect(page.getByRole('button', { name: 'Hand back to AI' })).toBeVisible();

  // The caller texts; the AI stays quiet.
  await sim.getByTestId('sim-input').fill('Do you take walk-ins?');
  await sim.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByTestId('message').last()).toContainText('Do you take walk-ins?');
  await sim.waitForTimeout(2_000);
  await expect(sim.getByTestId('sim-in')).toHaveCount(2);

  // Staff replies from the dashboard; the caller gets it.
  await page.getByLabel('Reply').fill('Hi! Yes, whenever a chair is free.');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(sim.getByTestId('sim-in').last()).toHaveText('Hi! Yes, whenever a chair is free.', {
    timeout: 10_000,
  });

  await page.getByRole('button', { name: 'Hand back to AI' }).click();
  await expect(page.getByRole('button', { name: 'Take over' })).toBeVisible();
  expect(await text(sim, 'What payment methods do you accept?')).toBe(
    'Cash, all major cards, Apple Pay and Google Pay.',
  );
});

test('the assistant never invents a price', async ({ page }) => {
  await startCall(page);
  const reply = await text(page, 'How much is a tattoo?');
  expect(reply).toContain(`I don't have a price for "tattoo"`);
});

test('landing page ROI calculator and public simulator need no login', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Every missed call');
  await expect(page.getByTestId('roi-result')).toHaveText('$1,560');
  await page.getByRole('link', { name: 'Play a caller now' }).click();
  await expect(page).toHaveURL(/\/simulator$/);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
});
