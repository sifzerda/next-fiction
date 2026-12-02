import { defineConfig, devices } from '@playwright/test';

const integration = process.env.E2E_REAL_DB === '1';
const database = process.env.E2E_DATABASE_URL;
if (integration) {
  if (!database) throw new Error('Set E2E_DATABASE_URL to a dedicated local PostgreSQL test database.');
  const url = new URL(database);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !['localhost', '127.0.0.1'].includes(url.hostname) || url.pathname !== '/fiction_map_test') {
    throw new Error('Integration tests require a local database named fiction_map_test.');
  }
}

export default defineConfig({
  testDir: './tests',
  testMatch: integration ? 'integration.spec.js' : ['pages.spec.js', 'features.spec.js'],
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:3100', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3100',
    url: 'http://127.0.0.1:3100',
    timeout: 180_000,
    reuseExistingServer: false,
    env: { DATABASE_URL: integration ? database : 'postgresql://unused:unused@127.0.0.1:1/unused', JWT_SECRET: 'fiction-map-local-test-secret-not-for-production' },
  },
});
