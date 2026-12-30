import { expect, test } from '@playwright/test';

export const SEO_ROUTES = ['/', '/work/', '/work/art-triage-agent/', '/blog/', '/resume/', '/play/', '/play/spot-the-injection/', '/play/lost-page/', '/links/'];

for (const route of SEO_ROUTES) {
  test(`SEO basics on ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator('h1')).toHaveCount(1);
    const desc = await page.locator('meta[name="description"]').getAttribute('content');
    expect(desc?.length ?? 0).toBeGreaterThan(40);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe(`https://alenjoses.com${route}`);
    const og = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect(og).toMatch(/^https:\/\/alenjoses\.com\/.+\.png$/);
    await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
    await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveCount(1);
  });
}

test('case study is typed as an article', async ({ page }) => {
  await page.goto('/work/art-triage-agent/');
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
});

test('home has Person structured data', async ({ page }) => {
  await page.goto('/');
  const json = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}');
  expect(json['@type']).toBe('Person');
  expect(json.sameAs).toContain('https://www.linkedin.com/in/alenjoses-aiml-engineer/');
  expect(json.sameAs).toContain('https://github.com/alenjosesr');
});

test('robots points at the sitemap', async ({ request }) => {
  const txt = await (await request.get('/robots.txt')).text();
  expect(txt).toContain('Sitemap: https://alenjoses.com/sitemap-index.xml');
});

test('default OG image is served', async ({ request }) => {
  const res = await request.get('/og-default.png');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('image/png');
});
