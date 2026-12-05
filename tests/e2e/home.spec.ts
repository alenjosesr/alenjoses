import { expect, test } from '@playwright/test';
import { yearsSince } from '../../src/lib/dates';

const YEARS = `${yearsSince('2021-05', new Date())}+`;

test('home shows real facts and no template leftovers', async ({ page, request }) => {
  // Served HTML carries final values; count-ups only animate them client-side.
  const html = await (await request.get('/')).text();
  expect(html).toContain('200+');
  expect(html).toContain(YEARS);
  expect(html).toContain('IBM');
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
  await page.getByRole('link', { name: 'Alen Joses R, home' }).click();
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
