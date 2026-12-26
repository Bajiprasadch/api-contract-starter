import { defineConfig } from '@playwright/test';

const enablePact = process.env.ENABLE_PACT !== 'false';
const useLocalMock = process.env.TEST_ENV === 'local-mock' || !process.env.TEST_ENV;

export default defineConfig({
  testDir: './tests',
  testIgnore: enablePact ? [] : ['**/tests/pact/**'],
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: 'reports/html', open: 'never' }]],
  use: {
    baseURL: process.env.API_BASE_URL || 'http://localhost:3100',
  },
  webServer: useLocalMock
    ? {
        command: 'node server.mjs',
        url: 'http://localhost:3100/health',
        reuseExistingServer: !process.env.CI,
      }
    : undefined,
});