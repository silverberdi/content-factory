import { test, expect } from '@playwright/test';

test('creates a channel through the deployed web proxy and recovers from a duplicate slug', async ({ page }, testInfo) => {
  const slugSuffix = testInfo.project.name.toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const slug = `channel-e2e-${slugSuffix}`;
  const channelName = `E2E ${testInfo.project.name}`;

  await page.goto('/channels');
  await page.getByRole('button', { name: 'Nuevo Canal' }).click();
  await page.getByPlaceholder('e.g. IA Simple ES').fill(channelName);
  await page.getByPlaceholder('e.g. ia-simple-es').fill(slug);
  await page.getByPlaceholder('e.g. AI tools and future of work for Spanish speakers').fill('E2E channel creation verification');

  const createResponsePromise = page.waitForResponse(response =>
    new URL(response.url()).pathname === '/api/channels' && response.request().method() === 'POST'
  );
  await page.getByRole('button', { name: 'Create Channel' }).click();
  const createResponse = await createResponsePromise;
  expect(createResponse.status()).toBe(201);

  await expect(page.getByText(channelName, { exact: true })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Canal creado correctamente.');

  await page.getByRole('button', { name: 'Nuevo Canal' }).click();
  await page.getByPlaceholder('e.g. IA Simple ES').fill(`${channelName} duplicate`);
  await page.getByPlaceholder('e.g. ia-simple-es').fill(slug);
  await page.getByPlaceholder('e.g. AI tools and future of work for Spanish speakers').fill('Duplicate slug should be rejected');

  const duplicateResponsePromise = page.waitForResponse(response =>
    new URL(response.url()).pathname === '/api/channels' && response.request().method() === 'POST'
  );
  await page.getByRole('button', { name: 'Create Channel' }).click();
  const duplicateResponse = await duplicateResponsePromise;
  expect(duplicateResponse.status()).toBe(409);

  await expect(page.getByRole('alert')).toContainText(`Channel slug '${slug}' already exists.`);
  await expect(page.getByPlaceholder('e.g. IA Simple ES')).toBeVisible();
  await expect(page.getByText(channelName, { exact: true })).toBeVisible();
  await expect(page.getByText(`${channelName} duplicate`, { exact: true })).toHaveCount(0);

  await page.goto('/dashboard');
  await expect(page.getByText(channelName, { exact: true })).toBeVisible();
});
