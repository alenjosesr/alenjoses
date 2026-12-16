import { expect, test } from '@playwright/test';

test('work index lists the four case studies in order', async ({ page }) => {
  await page.goto('/work/');
  const titles = page.locator('[data-work-card] h3');
  await expect(titles).toHaveCount(4);
  await expect(titles.first()).toContainText(/evaluation/i); // current work first
});

const CASES = ['agent-evals-loop-engineering', 'art-triage-agent', 'ai-insights-platform', 'mcp-registry-reference-architecture'];

for (const [name, width] of [['phone', 360], ['tablet', 800], ['laptop', 1280]] as const) {
  test(`every project diagram is described and readable on a ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/work/', ...CASES.map((c) => `/work/${c}/`)]) {
      await page.goto(route);
      const svgs = page.locator('[data-diagram] svg:visible');
      expect(await svgs.count(), route).toBe(route === '/' ? 3 : route === '/work/' ? 4 : 1);
      const problems = await svgs.evaluateAll((els) => els.flatMap((el) => {
        const svg = el as SVGSVGElement;
        const frame = svg.getBoundingClientRect();
        const scale = frame.width / svg.viewBox.baseVal.width;
        const found = (svg.getAttribute('aria-label') ?? '').length < 60 ? ['no description'] : [];
        for (const text of svg.querySelectorAll('text')) {
          const size = parseFloat(getComputedStyle(text).fontSize) * scale;
          const r = text.getBoundingClientRect();
          if (size < 11) found.push(`"${text.textContent}" is ${size.toFixed(1)}px`);
          if (r.left < frame.left - 1 || r.right > frame.right + 1 || r.bottom > frame.bottom + 1) found.push(`"${text.textContent}" is cut off`);
        }
        return found;
      }));
      expect(problems, route).toEqual([]);
    }
  });
}

test('ART case study shows its headline metric', async ({ page }) => {
  await page.goto('/work/art-triage-agent/');
  await expect(page.locator('h1')).toContainText(/triage/i);
  await expect(page.locator('[data-metrics]')).toContainText('200+');
});

test('insights platform case study states the time saved', async ({ page }) => {
  await page.goto('/work/ai-insights-platform/');
  await expect(page.locator('main')).toContainText('under a minute');
});

test('project cards fill the full width on a laptop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const route of ['/', '/work/']) {
    await page.goto(route);
    const cards = await page.locator('[data-work-card]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right }; }));
    expect(cards[2].right, route).toBeCloseTo(cards[0].right, 0);
    expect(cards[1].left, route).toBeCloseTo(cards[0].left, 0);
  }
});
