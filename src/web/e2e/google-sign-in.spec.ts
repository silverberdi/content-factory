import { expect, test } from '@playwright/test';

test('signs in with Google ID token before channel management requests', async ({ page }) => {
  const createdChannels: Array<Record<string, unknown>> = [];

  await page.addInitScript(() => {
    const testWindow = window as any;
    testWindow.__googleCredentialCallback = null;
    testWindow.google = {
      accounts: {
        id: {
          initialize: (options: { callback: (response: { credential: string }) => void }) => {
            testWindow.__googleCredentialCallback = options.callback;
          },
          renderButton: (element: HTMLElement) => {
            const button = document.createElement('button');
            button.textContent = 'Continue with Google';
            button.onclick = () => testWindow.__googleCredentialCallback({ credential: 'signed-test-token' });
            element.appendChild(button);
          }
        }
      }
    };
  });

  await page.route('**/api/identity/me', async route => {
    const authorization = route.request().headers()['authorization'];
    if (authorization === 'Bearer signed-test-token') {
      await route.fulfill({ status: 200, json: {
        id: 'owner-id', email: 'silverio.bernal@gmail.com', isOwner: true,
        isActive: true, roles: ['TECHNICAL', 'EDITORIAL'], createdAtUtc: new Date().toISOString()
      } });
      return;
    }
    await route.fulfill({ status: 401, json: {} });
  });

  await page.route('**/api/identity/auth-config', route => route.fulfill({
    status: 200,
    json: { requiresGoogleSignIn: true, googleClientId: 'test-web-client' }
  }));
  await page.route('**/api/dashboard/summary', route => route.fulfill({ status: 200, json: {} }));
  await page.route('**/api/channels', async route => {
    if (route.request().method() === 'GET') {
      expect(route.request().headers()['authorization']).toBe('Bearer signed-test-token');
      await route.fulfill({ status: 200, json: createdChannels });
      return;
    }

    expect(route.request().headers()['authorization']).toBe('Bearer signed-test-token');
    const body = route.request().postDataJSON();
    const channel = {
      id: 'created-channel-id', ...body,
      createdAtUtc: new Date().toISOString(), updatedAtUtc: new Date().toISOString()
    };
    createdChannels.unshift(channel);
    await route.fulfill({ status: 201, json: channel });
  });

  await page.goto('/channels');
  await expect(page.getByRole('heading', { name: 'Content Factory' })).toBeVisible();
  await expect(page.locator('a[title="Channels"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Continue with Google' }).click();

  await expect(page.locator('a[title="Channels"]')).toBeVisible();
  await page.getByRole('button', { name: 'Nuevo Canal' }).click();
  await page.getByPlaceholder('e.g. IA Simple ES').fill('Google Auth E2E');
  await page.getByPlaceholder('e.g. ia-simple-es').fill('google-auth-e2e');
  await page.getByPlaceholder('e.g. AI tools and future of work for Spanish speakers').fill('Google sign-in flow test');
  await page.getByRole('button', { name: 'Create Channel' }).click();

  await expect(page.getByRole('status')).toContainText('Canal creado correctamente.');
  await expect(page.getByText('Google Auth E2E', { exact: true })).toBeVisible();
});
