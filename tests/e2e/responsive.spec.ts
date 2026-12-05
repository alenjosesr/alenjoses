import { expect, test } from '@playwright/test';
import { hydrated } from './hydrated';
import { ALL_ROUTES } from './routes';

test.describe('360px phone', () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });
  for (const route of ALL_ROUTES) {
    test(`no horizontal overflow at 360px on ${route}`, async ({ page }) => {
      await page.goto(route);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(360);
    });
  }

  test('Spot the Injection can be answered by swiping', async ({ page }) => {
    await page.goto('/play/spot-the-injection/');
  await hydrated(page);
    const game = page.locator('[data-game="spot"]');
    await game.getByRole('button', { name: 'Start round' }).tap();
    const card = game.locator('.sti-card');
    const box = (await card.boundingBox())!;
    const y = box.y + box.height / 2;
    await card.dispatchEvent('pointerdown', { pointerType: 'touch', clientX: box.x + 40, clientY: y, isPrimary: true });
    await card.dispatchEvent('pointerup', { pointerType: 'touch', clientX: box.x + 160, clientY: y, isPrimary: true });
    await expect(game).toHaveAttribute('data-phase', 'reveal');
  });

  test('Lost Page starts by tap', async ({ page }) => {
    await page.goto('/play/lost-page/');
  await hydrated(page);
    const game = page.locator('[data-game="lost"]');
    await game.getByRole('button', { name: 'Start' }).tap();
    await expect(game).toHaveAttribute('data-phase', /running|over/);
  });
});
