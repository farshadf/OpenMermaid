import { defineConfig, devices } from '@playwright/test';

const port = process.env.OM_PREVIEW_PORT ?? '4321';
if (!/^[1-9]\d{0,4}$/u.test(port) || Number(port) > 65535) {
  throw new Error('OM_PREVIEW_PORT must be a port number from 1 to 65535.');
}
const origin = 'http://127.0.0.1:' + port;

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/verify-preview.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  ...(process.env.CI ? { workers: 2 } : {}),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: origin,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'corepack pnpm preview --host 127.0.0.1 --port ' + port,
    url: origin,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-webkit', use: { ...devices['iPhone 13'] } },
  ],
});
