import { expect, test } from '@playwright/test';

const SLUG = 'do-it-once-then-make-it-a-skill';
const TITLE = 'Do the task once by hand, then make it a skill';
const URL = `https://alenjoses.com/blog/${SLUG}/`;

test('published post is listed on the blog, home page and RSS', async ({ page, request }) => {
  for (const route of ['/blog/', '/']) {
    await page.goto(route);
    await expect(page.locator(`main a[href="/blog/${SLUG}/"]`)).toContainText(TITLE);
  }
  const xml = await (await request.get('/rss.xml')).text();
  expect(xml).toContain(`<link>${URL}</link>`);
});

test('draft template post is not built for production', async ({ page, request }) => {
  const res = await page.goto('/blog/field-notes-template/');
  expect(res?.status()).toBe(404);
  expect(await (await request.get('/rss.xml')).text()).not.toContain('field-notes-template');
});

test('post has a LinkedIn-ready preview: absolute 1200x630 PNG, title, canonical', async ({ page, request }) => {
  await page.goto(`/blog/${SLUG}/`);
  const og = (p: string) => page.locator(`meta[property="og:${p}"]`).getAttribute('content');
  expect(await og('url')).toBe(URL);
  expect(await og('title')).toContain(TITLE);
  expect(await og('type')).toBe('article');
  const image = (await og('image'))!;
  expect(image).toMatch(/^https:\/\/alenjoses\.com\/blog\/.+\.png$/);
  await expect(page.locator('img.hero')).not.toHaveAttribute('src', new globalThis.URL(image).pathname);
  const png = await (await request.get(new globalThis.URL(image).pathname)).body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
});

test('share row links to LinkedIn with this post URL', async ({ page }) => {
  await page.goto(`/blog/${SLUG}/`);
  await expect(page.locator('[data-share] a', { hasText: 'linkedin' })).toHaveAttribute(
    'href', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(URL)}`);
});

test('the prompt in the post can be copied', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(`/blog/${SLUG}/`);
  await page.getByRole('button', { name: 'copy prompt' }).click();
  await expect(page.locator('[data-prompt] [role="status"]')).toHaveText('copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Turn it into a skill');
});
