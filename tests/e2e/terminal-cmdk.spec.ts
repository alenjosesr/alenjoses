import { expect, test } from '@playwright/test';

test('terminal answers whoami and unknown commands', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: 'Type a command' });
  await input.fill('whoami');
  await input.press('Enter');
  await expect(page.locator('[data-term-out]')).toContainText('Senior Software Engineer (AI) at IBM');
  await input.fill('sudo');
  await input.press('Enter');
  await expect(page.locator('[data-term-out]')).toContainText('command not found: sudo. Try "help".');
});

test('terminal navigates and completes with Tab', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: 'Type a command' });
  await input.fill('pl');
  await input.press('Tab');
  await expect(input).toHaveValue('play');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/play\/$/);
});

test('terminal history recalls with ArrowUp', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: 'Type a command' });
  await input.fill('help');
  await input.press('Enter');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('help');
});

test('Ctrl+K opens the jump menu and Enter navigates', async ({ page }) => {
  await page.goto('/blog/');
  await page.keyboard.press('Control+k');
  const dialog = page.locator('dialog[data-cmdk]');
  await expect(dialog).toBeVisible();
  const input = dialog.getByRole('combobox');
  await expect(input).toBeFocused();
  await input.fill('spot');
  await input.press('Enter');
  await expect(page).toHaveURL(/\/play\/spot-the-injection\/$/);
  await expect(dialog).toBeHidden();
});

test('Esc closes the menu and returns focus to the trigger', async ({ page }) => {
  await page.goto('/work/');
  const trigger = page.locator('[data-cmdk-open]');
  await trigger.click();
  await expect(page.locator('dialog[data-cmdk]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog[data-cmdk]')).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('jump menu still works after client-side navigation', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'resume', exact: true }).first().click();
  await expect(page).toHaveURL(/\/resume\/$/);
  await page.keyboard.press('Control+k');
  const dialog = page.locator('dialog[data-cmdk]');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('combobox').fill('art');
  await expect(dialog.getByRole('option').first()).toContainText('ART');
  await page.keyboard.press('ArrowDown');
  await expect(dialog.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
});

test('mouse wheel scrolls the terminal output, not the page', async ({ page }) => {
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.lenisInstances)).toBe('1');
  const input = page.getByRole('textbox', { name: 'Type a command' });
  for (let i = 0; i < 3; i++) { await input.fill('help'); await input.press('Enter'); }
  const out = page.locator('[data-term-out]');
  const before = await out.evaluate((el) => el.scrollTop);
  expect(before).toBeGreaterThan(0);
  await out.hover();
  await page.mouse.wheel(0, -400);
  await expect.poll(() => out.evaluate((el) => el.scrollTop)).toBeLessThan(before);
});
