import { defineConfig } from '@playwright/test';

const isCI = !!process.env.CI;
const testEnv = process.env.TEST_ENV || 'local-mock';
const baseURL = process.env.API_BASE_URL || 'http://127.0.0.1:3100';
const isLocalMock = testEnv === 'local-mock';

export default defineConfig({
  testDir: './tests',
  testIgnore: ['**/perf/**'],
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // 4 workers x 4 CI shards = 16 parallel API test streams
  workers: isCI ? 4 : undefined,
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },

  reporter: isCI
    ? [['blob'], ['list']]
    : [['html', { open: 'never' }], ['list']],

  use: {
    baseURL,
    extraHTTPHeaders: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...(process.env.STAGING_API_TOKEN
        ? { Authorization: `Bearer ${process.env.STAGING_API_TOKEN}` }
        : {}),
    },
    trace: 'retain-on-failure',
  },

  // Auto-start the local mock server only when TEST_ENV is local-mock
  webServer: isLocalMock
    ? {
        command: 'node server.mjs',
        url: `${baseURL}/health`,
        reuseExistingServer: !isCI,
        timeout: 30_000,
      }
    : undefined,
});