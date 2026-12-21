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
  expect(sent).toEqual([{ email: 'reader@example.com', hp: '' }]);
  expect(page.url()).not.toContain('reader');
  // Focus moves to the message, so keyboard and screen reader users land on it.
  await expect(box.locator('[data-subscribe-msg]')).toBeFocused();
});

test('article box: a server error shows the message and keeps what was typed', async ({ page }) => {
  await mock(page, 502, { error: "That didn't work. Try again in a minute." });
  await page.goto(article);
  const box = page.locator('#subscribe');
  await box.getByLabel('Email').fill('reader@example.com');
  await box.getByRole('button', { name: 'subscribe' }).click();
  await expect(box.locator('[data-subscribe-msg]')).toHaveText("That didn't work. Try again in a minute.");
  await expect(box.getByLabel('Email')).toHaveValue('reader@example.com');
  const input = box.getByLabel('Email');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  const msgId = await box.locator('[data-subscribe-msg]').getAttribute('id');
  await expect(input).toHaveAttribute('aria-describedby', msgId!);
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

test('/subscribe/?sent=1 and ?failed=1 explain a signup sent without the script', async ({ page }) => {
  await page.goto('/subscribe/?sent=1');
  await expect(page.locator('[data-sent]')).toBeVisible();
  await expect(page.locator('[data-sent]')).toContainText('check your inbox');
  await page.goto('/subscribe/?failed=1');
  await expect(page.locator('[data-failed]')).toBeVisible();
  await expect(page.locator('[data-sent]')).toBeHidden();
});

test('the confirm page asks for one click and posts the token, and stays out of search', async ({ page }) => {
  const posted: string[] = [];
  await page.route('**/api/confirm', async (r) => {
    posted.push(r.request().postData() ?? '');
    await r.fulfill({ status: 303, headers: { location: '/newsletter/confirmed/' } });
  });
  await page.goto('/newsletter/confirm/?t=abc123-00000000-0000-4000-8000-000000000000');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await page.getByRole('button', { name: /confirm/i }).click();
  await expect(page).toHaveURL(/\/newsletter\/confirmed\/$/);
  expect(posted).toHaveLength(1);
  expect(new URLSearchParams(posted[0]).get('t')).toBe('abc123-00000000-0000-4000-8000-000000000000');
});

test('the confirm page without a token points back to the signup', async ({ page }) => {
  await page.goto('/newsletter/confirm/');
  await expect(page.getByRole('button', { name: /confirm/i })).toBeHidden();
  await expect(page.locator('main a[href="/subscribe/"]')).toBeVisible();
});

test("the confirmed page says you're in and stays out of search", async ({ page }) => {
  await page.goto('/newsletter/confirmed/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("You're in.");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  await expect(page.locator('main a[href^="/blog/"]').first()).toBeVisible();
});

test.describe('finding the newsletter', () => {
  test('home page has a signup strip under the featured article', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.featured-slot form[data-subscribe]')).toBeVisible();
    await expect(page.locator('.featured-slot a[href="/rss.xml"]')).toHaveCount(0);
  });

  test('home terminal greeting mentions subscribe', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-term-out]')).toContainText('type subscribe to get articles by email');
  });

  test('a long article has one nudge halfway that jumps to the signup box', async ({ page }) => {
    await page.goto('/blog/mcp-registry-and-gateway/');
    const nudge = page.locator('.prose .nudge');
    await expect(nudge).toHaveCount(1);
    await expect(nudge.locator('a')).toHaveAttribute('href', '#subscribe');
    await expect(nudge).toContainText('Get the next one by email');
  });

  test('a short article has no nudge', async ({ page }) => {
    await page.goto('/blog/do-it-once-then-make-it-a-skill/');
    await expect(page.locator('#subscribe')).toBeVisible();
    await expect(page.locator('.prose .nudge')).toHaveCount(0);
  });

  test('footer links to the newsletter', async ({ page }) => {
    await page.goto('/work/');
    await expect(page.locator('footer a[href="/subscribe/"]')).toHaveText('newsletter');
  });

  test('the jump menu finds Subscribe by email', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');
    const dialog = page.locator('dialog[data-cmdk]');
    await dialog.getByRole('combobox').fill('subscribe');
    await dialog.getByRole('combobox').press('Enter');
    await expect(page).toHaveURL(/\/subscribe\/$/);
  });
});
