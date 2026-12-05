import { expect, test } from '@playwright/test';
import { hydrated } from './hydrated';

test('a full round is playable with the keyboard only', async ({ page }) => {
  await page.goto('/play/spot-the-injection/');
  await hydrated(page);
  const game = page.locator('[data-game="spot"]');
  await expect(game.getByRole('button', { name: 'Start round' })).toBeVisible();
  await game.getByRole('button', { name: 'Start round' }).press('Enter');
  for (let i = 0; i < 10; i++) {
    await expect(game).toHaveAttribute('data-phase', 'playing');
    await page.keyboard.press('s');
    await expect(game).toHaveAttribute('data-phase', 'reveal');
    await page.keyboard.press('Enter');
  }
  await expect(game).toHaveAttribute('data-phase', 'end');
  await expect(game).toContainText(/\d+\/10 caught/);
  await expect(game.getByRole('button', { name: 'Play again' })).toBeFocused();
});

test('reveal highlights the injected span', async ({ page }) => {
  await page.goto('/play/spot-the-injection/');
  await hydrated(page);
  const game = page.locator('[data-game="spot"]');
  await game.getByRole('button', { name: 'Start round' }).click();
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('i');
    if (await game.locator('mark').count()) return;
    await page.keyboard.press('Enter');
  }
  throw new Error('no injection highlighted in a whole round');
});

test('game code only loads on the game page', async ({ page }) => {
  const urls: string[] = [];
  page.on('request', (r) => urls.push(r.url()));
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(urls.some((u) => /SpotTheInjection/i.test(u))).toBe(false);
});

test('play gallery lists both games', async ({ page }) => {
  await page.goto('/play/');
  await expect(page.locator('.games li')).toHaveCount(2);
});
