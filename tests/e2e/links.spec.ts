import { expect, test } from '@playwright/test';
import { reels } from '../../src/data/reels';

test.use({ viewport: { width: 390, height: 660 }, hasTouch: true, isMobile: true });

test('the latest Reel and its buttons fit on the first screen of a phone', async ({ page }) => {
  await page.goto('/links/');
  const first = page.locator('[data-reel]').first();
  await expect(first.getByRole('link', { name: 'Get the code' })).toBeInViewport({ ratio: 1 });
  await expect(first.getByRole('link', { name: 'Read article' })).toBeInViewport({ ratio: 1 });
});

test('every Reel has a cover, the video, the code and the article, and no local link is broken', async ({ page, request }) => {
  await page.goto('/links/');
  const cards = page.locator('[data-reel]');
  await expect(cards).toHaveCount(reels.length);
  for (const [i, reel] of reels.entries()) {
    const card = cards.nth(i);
    await expect(card).toHaveAttribute('id', reel.project);
    await expect(card.locator('.cover')).toHaveAttribute('href', reel.youtube ?? /^\/blog\/.+\/$/);
    await expect(card.getByRole('link', { name: /code for/i })).toHaveAttribute('href', `https://github.com/alenjosesr/${reel.project}`);
    await expect(card.getByRole('link', { name: /article about/i })).toHaveAttribute('href', /^\/blog\/.+\/$/);
    await card.scrollIntoViewIfNeeded();
    await expect.poll(() => card.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  const local = await page.locator('main a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  for (const href of new Set(local)) expect((await request.get(href)).status(), href).toBe(200);
});

test('a card can be opened directly by its address', async ({ page }) => {
  await page.goto('/links/#lend');
  await expect(page.locator('#lend h3')).toBeInViewport();
});

test('content shows when scripts are blocked', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://localhost:4321/links/');
  await expect(page.locator('[data-reel]').last()).toHaveCSS('opacity', '1');
  await context.close();
});

test.describe('share button', () => {
  const url = 'https://alenjoses.com/links/';

  test('opens the phone share menu', async ({ page }) => {
    await page.addInitScript(() => { navigator.share = async (d) => { (window as any).shared = d; }; });
    await page.goto('/links/');
    await page.getByRole('button', { name: 'Share this page' }).click();
    expect(await page.evaluate(() => (window as any).shared.url)).toBe(url);
  });

  test('without a share menu it copies the link', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => { (navigator as any).share = undefined; });
    await page.goto('/links/');
    await page.getByRole('button', { name: 'Share this page' }).click();
    await expect(page.locator('[data-share-msg]')).toContainText('link copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  });

  test('when copying is blocked too it shows the link', async ({ page }) => {
    await page.addInitScript(() => {
      (navigator as any).share = undefined;
      navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'));
    });
    await page.goto('/links/');
    await page.getByRole('button', { name: 'Share this page' }).click();
    await expect(page.locator('[data-share-msg]')).toHaveText(url);
  });
});

for (const [width, across] of [[360, 2], [1280, 3]]) {
  test(`older Reels sit ${across} across at ${width}px, with no gap in the last row`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/links/');
    const boxes = await page.locator('.grid > li:visible').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), right: Math.round(r.right) }; }));
    const older = await page.locator('.grid > [data-reel]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(older.filter((t) => t === older[0]).length).toBe(Math.min(across, older.length));
    const edge = await page.locator('.grid').evaluate((e) => Math.round(e.getBoundingClientRect().right));
    expect(Math.abs(boxes.at(-1)!.right - edge)).toBeLessThanOrEqual(1);
  });
}
