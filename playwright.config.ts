import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
  ],
  webServer: {
    command: 'node server.mjs',
    url: 'http://localhost:3100/health',
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: process.env.API_BASE_URL || 'http://localhost:3100',
    extraHTTPHeaders: { Accept: 'application/json' },
  },
});

const enablePact = process.env.ENABLE_PACT !== 'false';

export default defineConfig({
  // ...keep your existing config fields (testDir, reporter, use, etc.)
  testIgnore: enablePact ? [] : ['**/tests/pact/**'],
  webServer:
    process.env.TEST_ENV === 'local-mock' || !process.env.TEST_ENV
      ? {
          command: 'node server.mjs',
          url: 'http://localhost:3100/health',
          reuseExistingServer: !process.env.CI,
        }
      : undefined,
});