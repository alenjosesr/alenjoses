import { expect, test } from '@playwright/test';

test('resume PDF is served, small and at most two pages', async ({ request }) => {
  const res = await request.get('/Alen_Joses_R_resume.pdf');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('application/pdf');
  const body = await res.body();
  expect(body.length).toBeGreaterThan(20_000);
  const pages = (body.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) ?? []).length;
  expect(pages).toBeGreaterThanOrEqual(1);
  expect(pages).toBeLessThanOrEqual(2);
});

test('resume page links to the PDF', async ({ page }) => {
  await page.goto('/resume/');
  await expect(page.getByRole('link', { name: 'Download PDF' })).toHaveAttribute('href', '/Alen_Joses_R_resume.pdf');
});
