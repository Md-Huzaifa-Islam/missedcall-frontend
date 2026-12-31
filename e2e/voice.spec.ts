import { expect, test } from '@playwright/test';

import { login, newCallerNumber } from './helpers';

/** The simulator's Voice call: typed turns (headless browsers have no microphone). */
test('voice call books by phone and shows up in the inbox as a call', async ({ page }) => {
  await page.addInitScript(() => {
    // Keep the test quiet and deterministic: no speech output.
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
  });
  await login(page, '/simulator?mode=voice');
  const select = page.getByLabel('Business you called');
  const option = select.locator('option', { hasText: 'Glow Studio Salon' });
  await expect(option).toHaveCount(1);
  await select.selectOption((await option.getAttribute('value'))!);
  await page.getByLabel('Your (fake) number').fill(newCallerNumber());

  await page.getByTestId('voice-call').click();
  const agent = page.getByTestId('voice-agent');
  await expect(agent.first()).toContainText('Thanks for calling Glow Studio Salon');

  const say = async (line: string) => {
    const before = await agent.count();
    await page.getByTestId('voice-input').fill(line);
    await page.getByRole('button', { name: 'Say' }).click();
    await expect(agent).toHaveCount(before + 1, { timeout: 15_000 });
    return (await agent.last().innerText()).trim();
  };
  const name = `Kim ${Array.from({ length: 6 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('')}`;
  expect(await say('Can I book a haircut tomorrow after 2?')).toMatch(
    /Option 1: .+Which one would you like\?/,
  );
  expect(await say('1')).toBe('Great choice! What name should I put the booking under?');
  expect(await say(name)).toMatch(/correct\?$/);
  expect(await say('yes')).toMatch(/^You're booked!/);
  await expect(page.getByTestId('sim-booking')).toContainText('confirmed');

  await page.getByTestId('voice-hangup').click();
  await expect(page.getByText('Call ended: booked, confirmation texted.')).toBeVisible();

  await page.getByRole('link', { name: 'Open in the owner inbox' }).click();
  await expect(page.getByTestId('channel-voice').first()).toBeVisible();
  await expect(page.getByTestId('voice-call-card')).toContainText(
    'Answered by the AI receptionist',
  );
  await expect(page.getByTestId('message').filter({ hasText: "You're booked!" })).toHaveCount(1);
});
