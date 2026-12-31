// Screenshots an article in dark, light and phone layouts, and warns about common layout problems.
// Run from the repo root with the site being served: node shots.mjs <slug> <output-folder> [base-url]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [slug, out, base = 'http://localhost:4321'] = process.argv.slice(2);
if (!slug || !out) {
  console.error('Usage: node shots.mjs <slug> <output-folder> [base-url]');
  process.exit(1);
}
const { chromium } = createRequire(resolve('package.json'))('@playwright/test');
mkdirSync(out, { recursive: true });
const files = [];
const warnings = new Set();
const save = async (target, name, options = {}) => {
  const path = join(out, `${name}.png`);
  await target.screenshot({ path, ...options });
  files.push(path);
};

const up = await fetch(base).catch(() => null);
if (!up) {
  console.error(`Nothing is running at ${base}. Build the site and start the preview first.`);
  process.exit(1);
}
const browser = await chromium.launch();
try {
  for (const [name, width, theme] of [['dark', 1280, 'dark'], ['light', 1280, 'light'], ['phone', 375, 'dark']]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    const res = await page.goto(`${base}/blog/${slug}/`, { waitUntil: 'networkidle' });
    if (!res?.ok()) throw new Error(`${base}/blog/${slug}/ returned ${res?.status()}. Is the post a draft, or the build old?`);
    if (name !== 'phone') await save(page, `${name}-top`);
    // Fixed bars would cover part of a full-page picture.
    await page.addStyleTag({ content: '.bar, .progress { display: none !important; }' });
    if (name !== 'light') await save(page, `${name}-full`, { fullPage: true });

    const figures = page.locator('.prose figure');
    for (let i = 0; i < await figures.count(); i++) await save(figures.nth(i), `${name}-figure-${i + 1}`);

    const found = await page.evaluate(() => {
      const list = [];
      const doc = document.documentElement;
      if (doc.scrollWidth > doc.clientWidth) list.push(`the page scrolls sideways by ${doc.scrollWidth - doc.clientWidth}px`);
      for (const img of document.querySelectorAll('article img')) {
        if (!img.naturalWidth) list.push(`image did not load: ${img.getAttribute('src')}`);
        if (!img.alt) list.push(`image has no description: ${img.getAttribute('src')}`);
      }
      for (const svg of document.querySelectorAll('.prose figure svg')) {
        const frame = svg.getBoundingClientRect();
        if (!frame.width) continue;
        const scale = svg.viewBox.baseVal?.width ? frame.width / svg.viewBox.baseVal.width : 1;
        for (const text of svg.querySelectorAll('text')) {
          const size = parseFloat(getComputedStyle(text).fontSize) * scale;
          const r = text.getBoundingClientRect();
          const label = text.textContent.trim();
          if (size < 11) list.push(`diagram label "${label}" is only ${size.toFixed(1)}px`);
          if (r.left < frame.left - 1 || r.right > frame.right + 1 || r.top < frame.top - 1 || r.bottom > frame.bottom + 1) list.push(`diagram label "${label}" is cut off`);
        }
      }
      return list;
    });
    found.forEach((w) => warnings.add(`${name}: ${w}`));
    await page.close();
  }
  const list = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await list.goto(`${base}/blog/`, { waitUntil: 'networkidle' });
  await save(list, 'writing-list');
} finally {
  await browser.close();
}
console.log(`Look at:\n${files.join('\n')}`);
console.log(warnings.size ? `\nFix:\n- ${[...warnings].join('\n- ')}` : '\nNo layout warnings.');
if (warnings.size) process.exitCode = 1;
