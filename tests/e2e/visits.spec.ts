import { expect, test, type Page } from '@playwright/test';

// The site starts as a returning visitor (playwright.config.ts). These start as new ones.
test.use({ storageState: { cookies: [], origins: [] } });

async function mock(page: Page, body: object, status = 200) {
  const methods: string[] = [];
  await page.route('**/api/visits', (r) => { methods.push(r.request().method()); return r.fulfill({ status, json: body }); });
  return methods;
}
const count = (page: Page) => page.locator('footer [data-visits-wrap]');

test('the footer shows the total visits, and a visit is counted once', async ({ page }) => {
  const methods = await mock(page, { visits: 12345, show: true });
  await page.goto('/blog/');
  await expect(count(page)).toContainText('12,345 visits');
  await page.goto('/');
  await expect(count(page)).toContainText('12,345 visits');
  expect(methods[0]).toBe('POST');
  expect(methods.slice(1).every((m) => m === 'GET')).toBe(true);
});

test('coming back after 30 minutes counts a new visit', async ({ page }) => {
  const methods = await mock(page, { visits: 200, show: true });
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('last-visit', String(Date.now() - 31 * 60 * 1000));
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('/blog/');
  await expect(count(page)).toContainText('200 visits');
  expect(methods).toEqual(['POST']);
});

test('a small number stays hidden', async ({ page }) => {
  await mock(page, { visits: 12, show: false });
  await page.goto('/blog/');
  await page.waitForLoadState('networkidle');
  await expect(count(page)).toBeHidden();
});

test('if counting fails the footer looks normal', async ({ page }) => {
  await mock(page, { error: 'down' }, 500);
  await page.goto('/blog/');
  await page.waitForLoadState('networkidle');
  await expect(count(page)).toBeHidden();
  await expect(page.locator('footer')).toContainText('Alen Joses R');
});
