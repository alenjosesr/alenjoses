import { expect, test } from '@playwright/test';

const EMPTY = 'No posts yet. The first write-up is on the way.';

test('blog index shows an empty state when nothing is published', async ({ page }) => {
  await page.goto('/blog/');
  await expect(page.locator('main')).toContainText(EMPTY);
});

test('draft template post is not built for production', async ({ page }) => {
  const res = await page.goto('/blog/field-notes-template/');
  expect(res?.status()).toBe(404);
});

test('rss feed is valid with no items', async ({ request }) => {
  const res = await request.get('/rss.xml');
  expect(res.status()).toBe(200);
  const xml = await res.text();
  expect(xml).toContain('<rss');
  expect(xml).toContain('<channel>');
  expect(xml).not.toContain('<item>');
});

test.fixme('home shows writing fallback when no posts', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main')).toContainText(EMPTY);
});
