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

for (const width of [800, 1024, 1440]) {
  test(`nav stays on one row at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const hi = page.getByRole('link', { name: 'say hi' });
    await expect(hi).toHaveAttribute('href', 'mailto:alenjosesr@gmail.com');
    const items = page.locator('.bar a.host, .bar nav a, .bar .say-hi, .bar [data-cmdk-open], .bar [data-theme-toggle]');
    const centers = await items.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
    expect(centers.length).toBe(8);
    expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(4);
  });
}

test('education dates sit with their own degree on phones', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/resume/');
  const rows = await page.locator('section', { hasText: 'Education' }).locator('.role-head').evaluateAll((els) =>
    els.map((el) => {
      const degree = el.querySelector('p')!.getBoundingClientRect();
      const date = el.querySelector('.when')!.getBoundingClientRect();
      return { top: degree.top, bottom: degree.bottom, dateTop: date.top, dateBottom: date.bottom };
    }));
  expect(rows.length).toBeGreaterThan(1);
  for (let i = 0; i < rows.length - 1; i++) {
    const toOwnDegree = rows[i].dateTop - rows[i].bottom;
    const toNextDegree = rows[i + 1].top - rows[i].dateBottom;
    expect(toNextDegree).toBeGreaterThan(toOwnDegree * 2);
    expect(toNextDegree).toBeGreaterThan(8);
  }
});
