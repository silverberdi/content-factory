import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/container',
  testMatch: /.*\.spec\.ts/,
  timeout: 60000,
  fullyParallel: false,
  use: {
    baseURL: process.env.CF_E2E_BASE_URL ?? 'http://127.0.0.1:18098',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'deployed-desktop',
      use: { viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'deployed-mobile',
      use: { viewport: { width: 390, height: 844 } },
    },
  ],
});
