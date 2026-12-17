import { test, expect } from '@playwright/test';

const url = '/blog/mcp-registry-and-gateway/';

test('a hidden tool is still refused when it is called', async ({ page }) => {
  await page.goto(url);
  const figure = page.locator('[data-pick]');
  const answer = figure.getByRole('status');
  await figure.getByRole('button', { name: 'delete_ticket' }).click();
  await expect(answer).toContainText("Refused: tickets_delete_ticket isn't on the list for support-assistant");
  await figure.getByRole('button', { name: 'get_ticket' }).click();
  await expect(answer).toContainText('Allowed: tickets_get_ticket');
  await figure.getByRole('radio', { name: 'ticket-admin' }).check({ force: true });
  await expect(answer).toContainText('ticket-admin sees 3 of 7 tools');
  await figure.getByRole('button', { name: 'delete_ticket' }).click();
  await expect(answer).toContainText('Allowed: tickets_delete_ticket');
});

test('the before and after diagram changes by itself, but not over the reader', async ({ page }) => {
  await page.goto(url);
  const figure = page.locator('figure').filter({ hasText: 'through one gateway' });
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.getByText('20', { exact: true })).toBeVisible();
  await expect(figure.getByText('9', { exact: true })).toBeVisible({ timeout: 5000 });
  await figure.getByRole('radio', { name: 'every app to every server' }).check({ force: true });
  await page.waitForTimeout(2500);
  await expect(figure.getByText('20', { exact: true })).toBeVisible();
});

test('with reduced motion the before and after diagram waits for the reader', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url);
  await page.locator('figure[data-play]').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(2500);
  await expect(page.getByRole('radio', { name: 'every app to every server' })).toBeChecked();
});
