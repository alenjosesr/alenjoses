import { expect, test } from '@playwright/test';
import { POSTS } from './posts';

const url = (slug: string) => `https://alenjoses.com/blog/${slug}/`;

test('there is at least one published post, and the home page links to one', async ({ page }) => {
  expect(POSTS.length).toBeGreaterThan(0);
  await page.goto('/');
  const hrefs = await page.locator('main a[href^="/blog/"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
  expect(POSTS.some((slug) => hrefs.includes(`/blog/${slug}/`))).toBe(true);
});

test('draft template post is not built for production', async ({ page, request }) => {
  expect(POSTS).not.toContain('field-notes-template');
  const res = await page.goto('/blog/field-notes-template/');
  expect(res?.status()).toBe(404);
  expect(await (await request.get('/rss.xml')).text()).not.toContain('field-notes-template');
});

for (const slug of POSTS) {
  test.describe(slug, () => {
    test('is listed on the blog and in RSS under its own title', async ({ page, request }) => {
      await page.goto(`/blog/${slug}/`);
      const title = (await page.locator('h1').innerText()).trim().replace(/\s+/g, ' ');
      await page.goto('/blog/');
      await expect(page.locator(`main a[href="/blog/${slug}/"]`).first()).toContainText(title);
      expect(await (await request.get('/rss.xml')).text()).toContain(`<link>${url(slug)}</link>`);
    });

    test('has a LinkedIn-ready preview: absolute 1200x630 PNG, title, canonical', async ({ page, request }) => {
      await page.goto(`/blog/${slug}/`);
      const og = (p: string) => page.locator(`meta[property="og:${p}"]`).getAttribute('content');
      const title = (await page.locator('h1').innerText()).trim().replace(/\s+/g, ' ');
      expect(await og('url')).toBe(url(slug));
      expect(await og('title')).toContain(title);
      expect(await og('type')).toBe('article');
      const image = (await og('image'))!;
      expect(image).toMatch(/^https:\/\/alenjoses\.com\/.+\.png$/);
      const png = await (await request.get(new URL(image).pathname)).body();
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    });

    test('share rows below the title and at the end link to LinkedIn and WhatsApp with its own URL', async ({ page }) => {
      await page.goto(`/blog/${slug}/`);
      const rows = page.locator('[data-share]');
      await expect(rows).toHaveCount(2);
      await expect(rows.first()).toBeInViewport(); // reachable without scrolling to the end
      for (const row of await rows.all()) {
        await expect(row.getByRole('link', { name: 'Share on LinkedIn' })).toHaveAttribute(
          'href', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url(slug))}`);
        await expect(row.getByRole('link', { name: 'Share on X' })).toHaveAttribute('href', /^https:\/\/x\.com\//);
        const whatsapp = await row.getByRole('link', { name: 'Share on WhatsApp' }).getAttribute('href');
        expect(whatsapp?.startsWith('https://wa.me/?text=')).toBe(true);
        expect(decodeURIComponent(whatsapp!.split('text=')[1]).endsWith(` ${url(slug)}`)).toBe(true);
      }
    });

    test('share logos are drawn, labelled, and themed in light and dark', async ({ page }) => {
      await page.goto(`/blog/${slug}/`);
      const icons = page.locator('[data-share]').first().locator('a.icon');
      await expect(icons).toHaveCount(3);
      for (const icon of await icons.all()) {
        await expect(icon.locator('svg path')).toHaveAttribute('fill', 'currentColor');
        const box = await icon.locator('svg').boundingBox();
        expect(box!.width).toBeGreaterThan(10);
        expect(await icon.getAttribute('title')).toBe(await icon.getAttribute('aria-label'));
      }
      const color = () => icons.first().evaluate((el) => getComputedStyle(el).color);
      const dark = await color();
      await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
      await expect.poll(color).not.toBe(dark); // after the short colour fade
    });

    test('the copy link button copies the article address', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto(`/blog/${slug}/`);
      const row = page.locator('[data-share]').first();
      await row.getByRole('button', { name: 'copy link' }).click();
      await expect(row.locator('[role="status"]')).toHaveText('copied');
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url(slug));
    });

    test('every copy button copies its prompt', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto(`/blog/${slug}/`);
      for (const box of await page.locator('[data-prompt]').all()) {
        const prompt = (await box.locator('pre').innerText()).trim();
        await box.getByRole('button', { name: 'copy prompt' }).click();
        await expect(box.locator('[role="status"]')).toHaveText('copied');
        const copied = await page.evaluate(() => navigator.clipboard.readText());
        expect(copied.replace(/\s+/g, ' ')).toBe(prompt.replace(/\s+/g, ' '));
      }
    });
  });
}
