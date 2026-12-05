import { expect, type Page } from '@playwright/test';

/** Wait until every React island on the page has hydrated (Astro drops the `ssr` attribute). */
export async function hydrated(page: Page) {
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
}
