// Captures README screenshots from a running, seeded stack: `node scripts/screenshots.mjs`.
import { fileURLToPath } from 'node:url';

import { chromium } from '@playwright/test';

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:3040';
const OUT = fileURLToPath(new URL('../docs/screenshots/', import.meta.url));
const theme = process.env.THEME ?? 'light';

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  colorScheme: theme,
  deviceScaleFactor: 1,
});
const page = await context.newPage();
const shot = (name) => page.screenshot({ path: `${OUT}${name}.png`, fullPage: false });

await page.goto(`${BASE}/`);
await shot('landing');

// Simulator conversation that ends in a booking.
await page.goto(`${BASE}/simulator`);
const select = page.getByLabel('Business you called');
const option = select.locator('option', { hasText: 'Glow Studio Salon' });
await option.waitFor({ state: 'attached' });
await select.selectOption(await option.getAttribute('value'));
await page.getByLabel('Your (fake) number').fill(`+1555${Math.floor(Math.random() * 9e6 + 1e6)}`);
await page.getByTestId('call-and-miss').click();
await page.getByTestId('sim-in').first().waitFor();
for (const t of ['Can I book a haircut tomorrow after 2?', '2', 'Sam Rivera', 'yes']) {
  const n = await page.getByTestId('sim-in').count();
  await page.getByTestId('sim-input').fill(t);
  await page.getByRole('button', { name: 'Send' }).click();
  await page.waitForFunction(
    (c) => document.querySelectorAll('[data-testid="sim-in"]').length > c,
    n,
  );
}
await page.getByText('create_booking').first().click();
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(400);
await shot('simulator');

await page.goto(`${BASE}/login`);
await page.getByLabel('Email').fill('owner@glowstudio.dev');
await page.getByLabel('Password').fill('Demo1234!');
await page.getByRole('button', { name: 'Sign in' }).click();
await page.waitForURL('**/dashboard');
await page.waitForTimeout(1500);
await shot('dashboard');

await page.goto(`${BASE}/conversations`);
await page.waitForTimeout(1200);
await shot('inbox');
await page.getByTestId('conversation-row').first().click();
await page.waitForTimeout(1500);
await shot('conversation');

await page.goto(`${BASE}/calendar`);
await page.waitForTimeout(1500);
await shot('calendar');

await page.goto(`${BASE}/reports`);
await page.waitForTimeout(1500);
await shot('reports');

await page.goto(`${BASE}/dev/inbox`);
await page.waitForTimeout(1500);
await page
  .getByText(/^Daily summary/)
  .first()
  .click();
await page.waitForTimeout(800);
await shot('dev-inbox');

await page.goto(`${BASE}/settings/services`);
await page.waitForTimeout(1000);
await shot('settings');

await browser.close();
console.log(`Saved to ${OUT}`);
