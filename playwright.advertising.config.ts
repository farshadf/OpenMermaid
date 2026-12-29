import { defineConfig } from '@playwright/test';
import base from './playwright.config';
const origin = 'http://127.0.0.1:4377';
export default defineConfig({
  ...base,
  use: { ...base.use, baseURL: origin },
  workers: 1,
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 4377',
    url: origin,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
  retries: 0,
});
