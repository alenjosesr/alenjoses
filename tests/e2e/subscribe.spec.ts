import { expect, test, type Page } from '@playwright/test';
import { POSTS } from './posts';

const article = `/blog/${POSTS[0]}/`;

/** Answers /api/subscribe and records what was sent. */
async function mock(page: Page, status = 200, json: object = { ok: true }) {
  const sent: any[] = [];
  await page.route('**/api/subscribe', async (r) => {
    sent.push(r.request().postDataJSON());
    await r.fulfill({ status, json });
  });
  return sent;
}

test('article box: subscribing shows the check-your-inbox message', async ({ page }) => {
  const sent = await mock(page);
  await page.goto(article);
  const box = page.locator('#subscribe');
  await expect(box).toContainText('Get the next article by email');
  await box.getByLabel('Email').fill('reader@example.com');
  await box.getByRole('button', { name: 'subscribe' }).click();
  await expect(box).toContainText('check your inbox');
  expect(sent).toEqual([{ email: 'reader@example.com', website: '' }]);
  expect(page.url()).not.toContain('reader');
});

test('article box: a server error shows the message and keeps what was typed', async ({ page }) => {
  await mock(page, 502, { error: "That didn't work. Try again in a minute." });
  await page.goto(article);
  const box = page.locator('#subscribe');
  await box.getByLabel('Email').fill('reader@example.com');
  await box.getByRole('button', { name: 'subscribe' }).click();
  await expect(box.locator('[data-subscribe-msg]')).toHaveText("That didn't work. Try again in a minute.");
  await expect(box.getByLabel('Email')).toHaveValue('reader@example.com');
});

test('the browser stops an address that is not an email', async ({ page }) => {
  const sent = await mock(page);
  await page.goto(article);
  const box = page.locator('#subscribe');
  await box.getByLabel('Email').fill('not-an-email');
  await box.getByRole('button', { name: 'subscribe' }).click();
  await page.waitForTimeout(300);
  expect(sent).toHaveLength(0);
});

test('the blog page has a one-line signup and still links RSS', async ({ page }) => {
  const sent = await mock(page);
  await page.goto('/blog/');
  const strip = page.locator('form[data-subscribe]').first();
  await strip.getByLabel('Email').fill('reader@example.com');
  await strip.getByRole('button', { name: 'subscribe' }).click();
  await expect(strip).toContainText('check your inbox');
  expect(sent).toHaveLength(1);
  await expect(page.locator('main a[href="/rss.xml"]')).toBeVisible();
});

test('/subscribe/ shows the three latest articles', async ({ page }) => {
  await page.goto('/subscribe/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Get the next article by email');
  await expect(page.locator('[data-latest] li')).toHaveCount(Math.min(3, POSTS.length));
  await expect(page.locator('[data-expired]')).toBeHidden();
});

test('/subscribe/?expired=1 explains the link did not work', async ({ page }) => {
  await page.goto('/subscribe/?expired=1');
  await expect(page.locator('[data-expired]')).toBeVisible();
  await expect(page.locator('[data-expired]')).toContainText('expired');
});

test("the confirmed page says you're in and stays out of search", async ({ page }) => {
  await page.goto('/newsletter/confirmed/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("You're in.");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('main a[href^="/blog/"]').first()).toBeVisible();
});
