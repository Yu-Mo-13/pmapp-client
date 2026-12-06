import { defineConfig } from '@playwright/test';
import { appURL, mockURL } from './e2e/urls';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  // Each test resets the same stateful mock API.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  timeout: 90_000,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['./e2e/evidence-reporter.ts'],
  ],
  use: {
    baseURL: appURL,
    browserName: 'chromium',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'tsx e2e/mock/server.ts',
      url: mockURL + '/health',
    },
    {
      command: 'next dev --hostname 127.0.0.1 --port 3100',
      url: appURL + '/login',
      env: { NEXT_PUBLIC_API_BASE_URL: mockURL + '/api/v2' },
      timeout: 120_000,
    },
  ],
});
