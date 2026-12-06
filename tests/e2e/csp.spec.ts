import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { hydrated } from './hydrated';
import { ALL_ROUTES } from './routes';

// astro preview ignores public/_headers, so apply the production CSP here.
const csp = readFileSync('public/_headers', 'utf8').match(/Content-Security-Policy: (.+)/)![1];

for (const route of ALL_ROUTES) {
  test(`no CSP violations on ${route}`, async ({ page }) => {
    const violations: string[] = [];
    page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) violations.push(m.text()); });
    await page.route('**/*', async (r) => {
      const res = await r.fetch();
      await r.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': csp } });
    });
    await page.goto(route);
    await hydrated(page);
    await page.waitForLoadState('networkidle');
    expect(violations).toEqual([]);
  });
}
