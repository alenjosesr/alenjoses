import { expect, test } from '@playwright/test';

const URL = '/blog/how-to-make-videos-with-claude/';

test('the frame slider works from the keyboard and names the scene', async ({ page }) => {
  await page.goto(URL);
  const lab = page.locator('[data-frames]');
  const slider = lab.getByRole('slider');
  await expect(slider).toHaveAttribute('max', '585');
  await slider.focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await expect(lab.locator('[data-frame]')).toHaveText('frame 90');
  await expect(lab.locator('[data-name]')).toHaveText('The number');
  await expect(slider).toHaveAttribute('aria-valuetext', 'frame 90, 3.0 seconds, the number');
  await page.keyboard.press('End');
  await expect(lab.locator('[data-name]')).toHaveText('The end');
});

test('spot the mistake: a right guess shows the fix, a wrong one shows the answer', async ({ page }) => {
  await page.goto(URL);
  const lab = page.locator('[data-mistakes]');
  await lab.getByRole('button', { name: 'The number runs off the cloud' }).click();
  await expect(lab.getByRole('status').first()).toContainText('Yes, that’s it.');
  await expect(lab.getByRole('img', { name: /same moment, fixed/ })).toBeVisible();
  await lab.getByRole('button', { name: 'next frame' }).click();
  await expect(lab.getByRole('button', { name: 'The green box touches the text' })).toBeFocused();
  await lab.getByRole('button', { name: 'The rainbow is cut off' }).click();
  await expect(lab.getByText('Not that one. Look for the green answer.')).toBeVisible();
  await lab.getByRole('button', { name: 'see the fix' }).click();
  await expect(lab.getByRole('img', { name: /clear space between/ })).toBeVisible();
  await lab.getByRole('button', { name: 'next frame' }).click();
  await lab.getByRole('button', { name: 'There is sky under the ground' }).click();
  await lab.getByRole('button', { name: 'start over' }).click();
  await expect(lab.getByRole('button', { name: 'The number runs off the cloud' })).toBeVisible();
  await expect(lab.getByRole('status').first()).toBeEmpty();
});

test('the prompt follows the form, and gets a placeholder when a field is empty', async ({ page }) => {
  await page.goto(URL);
  const box = page.locator('[data-builder]');
  const prompt = box.locator('pre');
  await expect(prompt).toContainText('Make a 20-second vertical video about why cats purr.');
  await box.getByLabel('What is it about?').fill('how locks work');
  await box.getByLabel('Seconds').selectOption('30');
  await box.getByLabel('Music').selectOption('tense');
  await box.getByLabel('Voice').selectOption('no');
  await expect(prompt).toContainText('Make a 30-second vertical video about how locks work.');
  await expect(prompt).toContainText('Tense music. No voice');
  await expect(prompt).toContainText('Then stop and wait for my yes.');
  await box.getByLabel('What is it about?').fill(' ');
  await expect(prompt).toContainText('about [your topic].');
});

test('the tool picker shows one answer at a time', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByText('An AI coding tool that draws with code')).toBeVisible();
  await page.getByRole('radio', { name: 'edit my own clips' }).check();
  await expect(page.getByText('HyperFrames, or a normal video editor')).toBeVisible();
  await expect(page.getByText('An AI coding tool that draws with code')).toBeHidden();
});

test('the plan slider works out videos a week from the official 5x and 10x', async ({ page }) => {
  await page.goto(URL);
  const lab = page.locator('[data-plans]');
  const numbers = lab.locator('.n b');
  await expect(numbers).toHaveText(['0', '20', '100', '200']);
  await lab.getByRole('slider').focus();
  await page.keyboard.press('End');
  await expect(lab.locator('[data-cost]')).toHaveText('25%');
  await expect(numbers).toHaveText(['0', '4', '20', '40']);
});

test('the newsletter form in the middle works, and replaces the one-line nudge', async ({ page }) => {
  await page.route('**/api/subscribe', (r) => r.fulfill({ json: { ok: true } }));
  await page.goto(URL);
  const box = page.locator('.sub-inline');
  await box.getByLabel('Email').fill('reader@example.com');
  await box.getByRole('button', { name: 'subscribe' }).click();
  await expect(box.getByRole('status')).toContainText('check your inbox');
  await expect(page.locator('.nudge')).toHaveCount(0);
  await expect(page.locator('#subscribe')).toHaveCount(1);
});

test('the star button goes to the repo', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('link', { name: 'Star tellframe' })).toHaveAttribute('href', 'https://github.com/alenjosesr/tellframe');
});

test('the example video loads from this site, with captions', async ({ page }) => {
  await page.goto(URL);
  const video = page.locator('video');
  await expect(video.locator('track[kind="captions"]')).toHaveCount(1);
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(0);
  expect(await video.evaluate((v: HTMLVideoElement) => Math.round(v.duration))).toBe(20);
});
