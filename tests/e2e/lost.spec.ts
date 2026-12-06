import { expect, test } from '@playwright/test';
import { hydrated } from './hydrated';

test('unknown URLs get a 404 with links and the game', async ({ page }) => {
  const res = await page.goto('/this-does-not-exist');
  await hydrated(page);
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('link', { name: 'Go to the homepage' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'read the writing' })).toBeVisible();
  await expect(page.locator('[data-game="lost"]').getByRole('button', { name: 'Start' })).toBeVisible();
});

test('the game draws and runs after Start', async ({ page }) => {
  await page.goto('/play/lost-page/');
  await hydrated(page);
  const game = page.locator('[data-game="lost"]');
  await game.getByRole('button', { name: 'Start' }).click();
  await expect(game).toHaveAttribute('data-phase', /running|over/);
  await page.waitForTimeout(600);
  const lit = await page.locator('[data-game="lost"] canvas').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 300) n++;
    return n;
  });
  expect(lit).toBeGreaterThan(20);
});

test('Space does not scroll the page while the game has focus', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 500 });
  await page.goto('/play/lost-page/');
  await hydrated(page);
  const game = page.locator('[data-game="lost"]');
  await game.getByRole('button', { name: 'Start' }).click();
  const before = await page.evaluate(() => scrollY);
  await page.keyboard.down(' ');
  await page.waitForTimeout(200);
  await page.keyboard.up(' ');
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test('the game ends and offers a retry when left alone', async ({ page }) => {
  await page.goto('/play/lost-page/');
  await hydrated(page);
  const game = page.locator('[data-game="lost"]');
  await game.getByRole('button', { name: 'Start' }).click();
  await expect(game).toHaveAttribute('data-phase', 'over', { timeout: 5000 });
  await expect(game.getByRole('button', { name: 'Try again' })).toBeVisible();
});
