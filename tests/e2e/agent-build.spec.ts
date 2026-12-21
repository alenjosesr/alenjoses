import { expect, test, type Page } from '@playwright/test';

// The other specs start as returning visitors (see playwright.config.ts). These start as new ones.
test.use({ storageState: { cookies: [], origins: [] } });

const HEADLINE = 'Agentic AI, shipped to production.';
const root = (page: Page) => page.locator('html');
const typed = (page: Page) => page.locator('[data-typed]');

async function expectFinished(page: Page) {
  await expect(root(page)).not.toHaveClass(/building/, { timeout: 500 });
  await expect(page.locator('[data-build-skip]')).toHaveCount(0);
  await expect(typed(page)).toHaveCount(0);
  const hidden = await page.locator('[data-build]').evaluateAll((els) => els.filter((e) => !['none', 'inset(0px)'].includes(getComputedStyle(e).clipPath)).length);
  expect(hidden).toBe(0);
}

test('a first visit watches the agent build the page, get corrected and ship', async ({ page }) => {
  await page.goto('/');
  await expect(root(page)).toHaveClass(/building/);
  await expect(page.getByRole('heading', { level: 1, name: HEADLINE })).toBeVisible(); // real headline for screen readers throughout
  await expect(typed(page)).toHaveText(/Welcome to\s+my website\./, { timeout: 5000 });
  await expect(page.locator('[data-trace]')).toContainText('too generic, try again');
  await expect(page.locator('[data-trace]')).toContainText('shipped', { timeout: 8000 });
  await expectFinished(page);
  await expect(page.locator('h1')).toHaveText(HEADLINE);
  await page.reload();
  await expect(root(page)).not.toHaveClass(/building/); // not again on the same visit
});

test('it plays again for a visitor who was away for 30 minutes or more', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('last-visit', String(Date.now() - 31 * 60 * 1000));
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('/');
  await expect(root(page)).toHaveClass(/building/);
  await page.getByRole('button', { name: 'Skip' }).click();
  await expectFinished(page);
});

test('it does not play again for a visitor back within 30 minutes', async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('last-visit', String(Date.now() - 10 * 60 * 1000));
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('/');
  await expect(root(page)).not.toHaveClass(/building/);
});

test('reading an article and coming back home does not play it again', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.goto('/blog/');
  await page.goto('/');
  await expect(root(page)).not.toHaveClass(/building/);
});

for (const [name, act] of Object.entries({
  'the skip button': (page: Page) => page.getByRole('button', { name: 'Skip' }).click(),
  scrolling: (page: Page) => page.mouse.wheel(0, 200),
  'a key press': (page: Page) => page.keyboard.press('Tab'),
})) {
  test(`${name} ends the build at once`, async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Skip' })).toBeVisible();
    await act(page);
    await expectFinished(page);
    await expect(page.locator('[data-trace]')).toContainText('remediation proposed');
  });
}

test('the menu works while the page is being built', async ({ page }) => {
  await page.goto('/');
  await expect(root(page)).toHaveClass(/building/);
  await page.getByRole('link', { name: 'writing', exact: true }).first().click();
  await expect(page).toHaveURL(/\/blog\/$/);
  await expect(page.locator('[data-build-layer]')).toHaveCount(0);
});

test('a link to a section goes straight there', async ({ page }) => {
  await page.goto('/#contact');
  await expect(root(page)).not.toHaveClass(/building/);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('shows the finished page', async ({ page }) => {
    await page.goto('/');
    await expectFinished(page);
    await expect(page.getByRole('button', { name: 'Replay the build' })).toBeHidden();
  });
});

for (const [name, viewport] of Object.entries({ laptop: { width: 1280, height: 800 }, phone: { width: 375, height: 667 } })) {
  test(`the replay button plays it again on a ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const replay = page.getByRole('button', { name: 'Replay the build' });
    await expect(replay).toBeHidden(); // nothing to replay yet
    await page.getByRole('button', { name: 'Skip' }).click();
    await replay.click();
    await expect(root(page)).toHaveClass(/building/);
    await expect(page.locator('h1')).toBeInViewport();
    await expect(page.locator('[data-trace]')).toContainText('shipped', { timeout: 10_000 });
    await expectFinished(page);
    await expect(replay).toBeVisible();
  });
}

test('typing build in the terminal plays it again', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  const input = page.getByRole('textbox', { name: 'Type a command' });
  await input.fill('build');
  await input.press('Enter');
  await expect(root(page)).toHaveClass(/building/);
  await expect(page.locator('[data-trace]')).toContainText('shipped', { timeout: 10_000 });
  await expectFinished(page);
});

test('the page still appears if the script never loads', async ({ page }) => {
  await page.route('**/_astro/*.js', (r) => r.abort());
  await page.goto('/');
  await expect(root(page)).toHaveClass(/building/);
  await expect(root(page)).not.toHaveClass(/building/, { timeout: 6000 });
  await expect(page.locator('[data-build-skip]')).toHaveCount(0);
});

for (const [name, viewport, limit] of [['laptop', { width: 1280, height: 800 }, 9000], ['phone', { width: 375, height: 667 }, 7500]] as const) {
  test(`on a ${name} it is quick, paints early and moves nothing around`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      const w = window as unknown as { lcp: number; cls: number };
      w.lcp = 0; w.cls = 0;
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.cls += (e as unknown as { value: number }).value))).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/');
    await expect(root(page)).toHaveClass(/building/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    await expect(root(page)).not.toHaveClass(/building/, { timeout: limit });
    const { lcp, cls } = await page.evaluate(() => { const w = window as unknown as { lcp: number; cls: number }; return { lcp: w.lcp, cls: w.cls }; });
    expect(lcp).toBeLessThan(2500);
    expect(cls).toBeLessThan(0.02);
  });
}
