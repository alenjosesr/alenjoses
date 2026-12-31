// Renders an article's cover and link-preview image (both 1200x630) from an HTML fragment.
// Run from the repo root: node cover.mjs <slug>
// Reads  scripts/covers/<slug>.html   (an <h1> headline and a <main> picture)
// Writes public/blog/<slug>-preview.png (with headline) and public/blog/<slug>.png (picture only)
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const slug = process.argv[2];
const source = `scripts/covers/${slug}.html`;
if (!slug || !existsSync(source)) {
  console.error(slug ? `No ${source}. Run this from the repo root, after writing the fragment.` : 'Usage: node cover.mjs <slug>');
  process.exit(1);
}
const { chromium } = createRequire(resolve('package.json'))('@playwright/test');
const font = (p) => `data:font/woff2;base64,${readFileSync(resolve('node_modules/@fontsource', p)).toString('base64')}`;

const html = `<!doctype html><html><head><style>
@font-face { font-family: Archivo; font-weight: 800; src: url(${font('archivo/files/archivo-latin-800-normal.woff2')}); }
@font-face { font-family: JBM; src: url(${font('jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2')}); }
@font-face { font-family: Inter; src: url(${font('inter/files/inter-latin-400-normal.woff2')}); }
* { box-sizing: border-box; }
body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; background-color: #0a0c0b; color: #d7dccf; font: 24px/1.5 JBM;
  background-image: linear-gradient(#ffffff0a 1px, transparent 1px), linear-gradient(90deg, #ffffff0a 1px, transparent 1px); background-size: 28px 28px; }
h1 { position: absolute; left: 64px; top: 56px; margin: 0; font: 800 82px/1 Archivo; letter-spacing: -0.03em; color: #f2f5ec; white-space: nowrap; }
main { position: absolute; inset: 0; transform-origin: 0 0; }
main > * { position: absolute; }
main > svg { left: 0; top: 0; fill: none; overflow: visible; }
.chip { font: 25px/1.3 Inter; padding: 15px 22px; border-radius: 20px 20px 20px 0; white-space: nowrap; background: #26302a; color: #f2f5ec; }
.box { padding: 20px 24px; background: #0d110f; border: 2px solid #3a473f; color: #f2f5ec; }
.hero { padding: 28px 32px; background: #b6ff4a; color: #0a0c0b; }
.hero b, .box b { display: block; font: 800 40px/1.05 Archivo; letter-spacing: -0.02em; }
.line { fill: none; stroke: #b6ff4a; stroke-width: 3; }
</style></head><body>${readFileSync(source, 'utf8')}</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);

  // Bounds of what is actually drawn; an <svg> canvas itself doesn't count, its shapes do.
  const report = await page.evaluate(() => {
    const box = (els) => els.map((e) => e.getBoundingClientRect()).filter((r) => r.width || r.height)
      .reduce((a, r) => ({ l: Math.min(a.l, r.left), t: Math.min(a.t, r.top), r: Math.max(a.r, r.right), b: Math.max(a.b, r.bottom) }), { l: 1e9, t: 1e9, r: -1e9, b: -1e9 });
    const h1 = document.querySelector('h1');
    const drawn = [...document.querySelectorAll('main > :not(svg), main svg :is(path, rect, circle, line, text, polygon)')].filter((e) => !e.closest('defs'));
    const spill = [...document.querySelectorAll('.chip, .box, .hero')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map((e) => e.textContent.trim().slice(0, 40));
    return { hasH1: !!h1, count: drawn.length, head: h1 && box([h1]), art: box(drawn), spill };
  });
  const { head, art } = report;
  const problems = [];
  if (!report.hasH1 || !report.count) problems.push('the fragment needs an <h1> and something inside <main>');
  else {
    if (head.r > 1152) problems.push('the headline is too wide: shorten it or break the line');
    if (art.t < head.b + 16) problems.push('the picture runs into the headline: move it down');
    if (art.l < 40 || art.r > 1160 || art.b > 606) problems.push('the picture runs past the safe edge (x 40 to 1160, y up to 606)');
  }
  for (const text of report.spill) problems.push(`text doesn't fit its box: "${text}"`);
  if (problems.length) {
    console.error(`Cover not written:\n- ${problems.join('\n- ')}`);
    process.exitCode = 1;
  } else {
    mkdirSync('public/blog', { recursive: true });
    await page.screenshot({ path: `public/blog/${slug}-preview.png` });
    // The page shows the title already, so its cover is the picture alone: centred and enlarged to fit.
    // 80px side margins survive the 16:9 crop on the writing list.
    const scale = Math.min(1040 / (art.r - art.l), 470 / (art.b - art.t), 1.4);
    const x = 600 - ((art.l + art.r) / 2) * scale;
    const y = 315 - ((art.t + art.b) / 2) * scale;
    await page.addStyleTag({ content: `h1 { display: none; } main { transform: translate(${x}px, ${y}px) scale(${scale}); }` });
    await page.screenshot({ path: `public/blog/${slug}.png` });
    console.log(`Wrote public/blog/${slug}.png and public/blog/${slug}-preview.png`);
  }
} finally {
  await browser.close();
}
