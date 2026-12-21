import { expect, test, type Page } from '@playwright/test';

async function mock(page: Page, body: object, status = 200) {
  const urls: string[] = [];
  await page.route('**/api/views', (r) => { urls.push(`${r.request().method()} ${new URL(r.request().url()).pathname}`); return r.fulfill({ status, json: body }); });
  return urls;
}
const count = (page: Page) => page.locator('footer [data-total-views]');

test('the footer shows the total article views, on every page, without counting anything', async ({ page }) => {
  const calls = await mock(page, { views: 12345, show: true });
  await page.goto('/');
  await expect(count(page)).toContainText('12,345 article views');
  await page.goto('/blog/');
  await expect(count(page)).toContainText('12,345 article views');
  expect(calls.every((c) => c === 'GET /api/views')).toBe(true);
});

test('a small total stays hidden', async ({ page }) => {
  await mock(page, { views: 60, show: false });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(count(page)).toBeHidden();
});

test('if the total fails to load the footer looks normal', async ({ page }) => {
  await mock(page, { error: 'down' }, 500);
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(count(page)).toBeHidden();
  await expect(page.locator('footer')).toContainText('Alen Joses R');
});
