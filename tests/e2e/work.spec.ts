import { expect, test } from '@playwright/test';

test('work index lists the four case studies in order', async ({ page }) => {
  await page.goto('/work/');
  const titles = page.locator('[data-work-card] h3');
  await expect(titles).toHaveCount(4);
  await expect(titles.first()).toContainText(/triage/i);
});

test('ART case study shows its headline metric', async ({ page }) => {
  await page.goto('/work/art-triage-agent/');
  await expect(page.locator('h1')).toContainText(/triage/i);
  await expect(page.locator('[data-metrics]')).toContainText('200+');
});

test('insights platform case study states the time saved', async ({ page }) => {
  await page.goto('/work/ai-insights-platform/');
  await expect(page.locator('main')).toContainText('under a minute');
});
