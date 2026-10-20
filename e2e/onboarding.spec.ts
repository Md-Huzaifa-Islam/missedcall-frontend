import { expect, test } from '@playwright/test';

test('a new owner signs up, completes onboarding and gets a number', async ({ page }) => {
  const email = `owner-${Date.now()}@example.dev`;
  await page.goto('/signup');
  await page.getByLabel('Your name').fill('Riley Owner');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('Secret123!');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL('**/onboarding');

  // 1. Business
  await page.getByLabel('Business name').fill('Riley Plumbing');
  await page.getByLabel('Type').selectOption('PLUMBER');
  await page.getByLabel('Timezone').selectOption('America/Chicago');
  await page.getByRole('button', { name: 'Next' }).click();
  // 2. Hours (defaults: Mon–Fri 9–5)
  await page.getByRole('button', { name: 'Next' }).click();
  // 3. Staff
  await page.getByLabel('Staff 1 name').fill('Riley');
  await page.getByRole('button', { name: 'Next' }).click();
  // 4. Services are pre-filled from the business type.
  await expect(page.getByLabel('Service name').first()).toHaveValue('Leak repair');
  await page.getByRole('button', { name: 'Next' }).click();
  // 5. FAQ & greeting
  await page.getByRole('button', { name: 'Finish and get my number' }).click();

  await expect(page.getByRole('heading', { name: 'Riley Plumbing is live' })).toBeVisible();
  await expect(page.getByText(/\(555\) \d{3}-\d{4}/)).toBeVisible();
  await page.getByRole('button', { name: 'Go to dashboard' }).click();
  await page.waitForURL('**/dashboard');
  await expect(page.getByText('Riley Plumbing')).toBeVisible();

  await page.goto('/settings/services');
  await expect(page.getByText('Leak repair')).toBeVisible();
});

test('validation explains what is missing', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Your name').fill('Val');
  await page.getByLabel('Email').fill(`val-${Date.now()}@example.dev`);
  await page.getByLabel('Password').fill('Secret123!');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL('**/onboarding');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Enter your business name.')).toBeVisible();
});
