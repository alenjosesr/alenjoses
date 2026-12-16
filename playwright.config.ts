import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4321',
    // Start as a returning visitor, so the first-visit build animation stays out of the way.
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:4321', localStorage: [{ name: 'home-built', value: '1' }] }] },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4321 --ignore-lock',
    port: 4321,
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
