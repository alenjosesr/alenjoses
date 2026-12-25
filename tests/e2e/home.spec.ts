import { expect, test } from '@playwright/test';
import { yearsSince } from '../../src/lib/dates';

const YEARS = `${yearsSince('2021-05', new Date())}+`;

test('home shows real facts and no template leftovers', async ({ page, request }) => {
  // Served HTML carries final values; count-ups only animate them client-side.
  const html = await (await request.get('/')).text();
  expect(html).toContain('200+');
  expect(html).toContain(YEARS);
  expect(html).toContain('senior ai engineer · red hat');
  expect(html).not.toMatch(/\bibm\b/i);
  for (const work of ['Crafting reliable production agents', 'Enterprise agent platform']) expect(html).toContain(work);
  await page.goto('/');
  await expect(page.locator('a[href="mailto:alenjosesr@gmail.com"]').first()).toBeVisible();
  expect(html).not.toContain('comcast.com');
  expect(html).not.toContain('Replace the descriptions');
  expect(html).not.toContain('Add this section');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('content visible with JS disabled', async ({ page }) => {
    await page.goto('/');
    const reveals = page.locator('.reveal');
    expect(await reveals.count()).toBeGreaterThan(0);
    const opacities = await reveals.evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
    expect(opacities.every((o) => o === '1')).toBe(true);
    const lines = page.locator('[data-trace] > *');
    const lineOpacity = await lines.evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity));
    expect(lineOpacity.every((o) => o === '1')).toBe(true);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('reveals and counts show final state immediately', async ({ page }) => {
    await page.goto('/');
    const notVisible = await page.locator('.reveal:not(.is-visible)').count();
    expect(notVisible).toBe(0);
    await expect(page.locator('[data-count]').first()).toHaveText('200+');
  });
});

test('count-ups finish on their real values once scrolled into view', async ({ page }) => {
  await page.goto('/');
  const years = page.locator('[data-count]').nth(1);
  await years.scrollIntoViewIfNeeded();
  await expect(years).toHaveText(YEARS, { timeout: 4000 });
});

test('navigation keeps motion and islands working', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-lenis-instances', '1');
  await page.getByRole('link', { name: 'writing', exact: true }).first().click();
  await expect(page).toHaveURL(/\/blog\/$/);
  await page.getByRole('link', { name: 'work', exact: true }).first().click();
  await expect(page).toHaveURL(/\/work\/$/);
  await page.locator('a.host').click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('h1')).toContainText('Agentic AI');
  await expect(page.locator('html')).toHaveAttribute('data-lenis-instances', '1');
  const last = page.locator('.reveal').last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toHaveClass(/is-visible/);
  await page.getByRole('link', { name: 'play', exact: true }).first().click();
  await expect(page).toHaveURL(/\/play\/$/);
  await page.getByRole('link', { name: /Spot the Injection/ }).first().click();
  await expect(page.locator('[data-game="spot"]')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-lenis-instances', '0');
});

test('home leads with the work and leaves the full resume to the resume page', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('[data-work-card]');
  await expect(cards).toHaveCount(3);
  await expect(cards.first()).toContainText('Red Hat');
  for (const card of await cards.all()) await expect(card.locator('svg[role="img"]:visible')).toHaveCount(1);
  const order = await page.locator('main h2').allTextContents();
  const at = (t: string) => order.findIndex((h) => h.includes(t));
  expect(at('Selected work')).toBeGreaterThan(-1);
  expect((await page.locator('main .section-head h2').allTextContents())[0]).toBe('Open source and projects'); // the first section after the introduction, then the writing
  expect(at('Selected work')).toBeLessThan(at('Background'));
  for (const resumeOnly of ['Experience', 'Stack', 'Earlier builds']) expect(at(resumeOnly)).toBe(-1);
  await expect(page.locator('main a[href="/resume/"]').last()).toBeVisible();
});

test('earlier builds are on the resume page', async ({ page }) => {
  await page.goto('/resume/');
  await expect(page.getByText('Versatile Land Rover')).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByText('Versatile Land Rover')).toBeHidden(); // keeps the PDF to two pages
});

test.describe('featured article', () => {
  for (const [name, viewport] of Object.entries({ laptop: { width: 1280, height: 720 }, phone: { width: 375, height: 667 } })) {
    test(`the newest article is on the first screen on a ${name}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/blog/');
      const newest = await page.locator('main ol a[href^="/blog/"]').first().getAttribute('href');
      await page.goto('/');
      const featured = page.locator('[data-featured]');
      await expect(featured.getByRole('link')).toHaveAttribute('href', newest!);
      await expect(featured.getByRole('heading')).toBeInViewport({ ratio: 1 });
    });
  }

  test('the featured article is not repeated further down the page', async ({ page }) => {
    await page.goto('/');
    // Project cards link their own article on purpose, so they don't count here.
    const hrefs = await page.locator('main a[href^="/blog/"]:not([data-project] a)').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    const posts = hrefs.filter((h) => h !== '/blog/');
    expect(posts.length).toBeGreaterThan(0);
    expect(new Set(posts).size).toBe(posts.length);
  });
});

test('projects you can use: each card names its licence and links to GitHub', async ({ page }) => {
  await page.goto('/');
  const cards = page.locator('[data-project]');
  await expect(cards).toHaveCount(4);
  for (const card of await cards.all()) {
    await expect(card.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', /^https:\/\/github\.com\/alenjosesr\//);
    await expect(card.locator('.lic')).not.toBeEmpty();
  }
  await expect(cards.filter({ hasText: 'meme' }).locator('.lic')).toHaveText('free for personal use');
  await expect(cards.filter({ hasText: 'falsifiable' }).getByRole('link', { name: 'PyPI' })).toHaveAttribute('href', 'https://pypi.org/project/falsifiable/');
});
