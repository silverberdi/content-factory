import { expect, test as base } from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/api/identity/me', route => route.fulfill({
      status: 200,
      json: {
        id: 'e2e-owner-id',
        email: 'silverio.bernal@gmail.com',
        isOwner: true,
        isActive: true,
        roles: ['TECHNICAL', 'EDITORIAL'],
        createdAtUtc: new Date().toISOString()
      }
    }));
    await use(page);
  }
});

export { expect };
