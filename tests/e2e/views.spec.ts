import { expect, test, type Page } from '@playwright/test';
import { POSTS } from './posts';

const route = `/blog/${POSTS[0]}/`;

async function mock(page: Page, body: object, status = 200) {
  const methods: string[] = [];
  await page.route('**/api/views/*', (r) => { methods.push(r.request().method()); return r.fulfill({ status, json: body }); });
  return methods;
}

test('a browser is counted once per article, and the number shows beside the reading time', async ({ page }) => {
  const methods = await mock(page, { views: 1234, show: true });
  await page.goto(route);
  await expect(page.locator('.meta')).toContainText('min read / 1,234 views');
  await page.reload();
  await expect(page.locator('.meta')).toContainText('1,234 views');
  expect(methods).toEqual(['POST', 'GET']);
});

test('a small number stays hidden', async ({ page }) => {
  await mock(page, { views: 7, show: false });
  const answered = page.waitForResponse('**/api/views/*');
  await page.goto(route);
  await answered;
  await expect(page.locator('[data-views]')).toBeHidden();
  await expect(page.locator('.meta')).not.toContainText('views');
});

test('if counting fails the article looks normal and the view is tried again', async ({ page }) => {
  const methods = await mock(page, {}, 500);
  await page.goto(route);
  await expect.poll(() => methods.length).toBe(1);
  await expect(page.locator('[data-views]')).toBeHidden();
  await page.reload();
  await expect.poll(() => methods).toEqual(['POST', 'POST']);
});

test('opening an article from another page counts it too', async ({ page }) => {
  const methods = await mock(page, { views: 100, show: true });
  await page.goto('/blog/');
  await page.locator(`main a[href="${route}"]`).first().click();
  await expect(page.locator('.post .meta')).toContainText('100 views');
  expect(methods).toEqual(['POST']);
});
