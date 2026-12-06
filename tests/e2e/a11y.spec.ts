import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ALL_ROUTES } from './routes';

// Reduced motion so axe measures final colours, not mid-animation opacity.
test.use({ reducedMotion: 'reduce' });

for (const theme of ['dark', 'light'] as const) {
  test.describe(`${theme} mode`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => { try { localStorage.setItem('theme', t); } catch {} }, theme);
    });
    for (const route of ALL_ROUTES) {
      test(`axe: no serious issues on ${route}`, async ({ page }) => {
        await page.goto(route);
        const { violations } = await new AxeBuilder({ page }).analyze();
        const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
        expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
      });
    }
  });
}

test('keyboard reaches skip link, nav, menu button and theme toggle with visible focus', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  const seen: string[] = [];
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const outline = getComputedStyle(el).outlineStyle;
      return `${el.getAttribute('aria-label') ?? el.textContent?.trim()}|${outline}`;
    }));
  }
  expect(seen.some((s) => s.includes('jump menu|solid'))).toBe(true);
  expect(seen.some((s) => s.startsWith('Light mode|solid'))).toBe(true);
});

test('theme-color follows the theme toggle', async ({ page }) => {
  await page.goto('/');
  const meta = page.locator('meta[name="theme-color"]');
  await expect(meta).toHaveAttribute('content', '#0a0c0b');
  await page.locator('[data-theme-toggle]').first().click();
  await expect(meta).toHaveAttribute('content', '#f4f5f0');
  await page.reload();
  await expect(meta).toHaveAttribute('content', '#f4f5f0');
});
