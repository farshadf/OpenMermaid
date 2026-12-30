import base from './playwright.config';
const baseURL = process.env.RENDERER_EXPERIMENT_ORIGIN;
if (!baseURL || !/^http:\/\/127\.0\.0\.1:\d+$/u.test(baseURL)) {
  throw new Error('Launch the experiment using scripts/compare-renderers.mjs contracts');
}
export default {
  ...base,
  // Renderer experiments deliberately serve in-memory overrides, not dist.
  globalSetup: undefined,
  use: { ...base.use, baseURL },
  webServer: undefined,
  expect: { timeout: 30000 },
  timeout: 90000,
  workers: 1,
};
