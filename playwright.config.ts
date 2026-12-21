import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4321',
    // Start mid-visit, so the build animation stays out of the way and no new visit is counted.
    storageState: { cookies: [], origins: [{ origin: 'http://localhost:4321', localStorage: [{ name: 'last-visit', value: String(Date.now()) }] }] },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4321 --ignore-lock',
    port: 4321,
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
