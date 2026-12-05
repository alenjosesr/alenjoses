// One-off: renders public/og-default.png (1200x630) in the Control Room style.
// Run: node scripts/og-image.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Inline fonts as data URLs: setContent pages can't load file:// fonts.
const font = (p) => `data:font/woff2;base64,${readFileSync(resolve('node_modules/@fontsource', p)).toString('base64')}`;
const html = `<!doctype html><html><head><style>
@font-face { font-family: Archivo; font-weight: 800; src: url(${font('archivo/files/archivo-latin-800-normal.woff2')}); }
@font-face { font-family: JBM; src: url(${font('jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2')}); }
body { margin: 0; width: 1200px; height: 630px; background: #0a0c0b; color: #d7dccf; font-family: JBM;
  background-image: linear-gradient(#ffffff0a 1px, transparent 1px), linear-gradient(90deg, #ffffff0a 1px, transparent 1px); background-size: 28px 28px; }
.bar { display: flex; justify-content: space-between; padding: 22px 56px; border-bottom: 1px solid #26302a; font-size: 22px; color: #8f9b90; }
.dot { display: inline-block; width: 12px; height: 12px; border-radius: 50%; background: #b6ff4a; box-shadow: 0 0 12px #b6ff4a; margin: 0 6px; }
main { padding: 64px 56px; }
.tag { color: #b6ff4a; font-size: 26px; margin: 0 0 20px; }
h1 { font: 800 96px/1 Archivo; letter-spacing: -0.03em; color: #f2f5ec; margin: 0 0 36px; }
h1 span { color: #b6ff4a; }
.trace { font-size: 24px; line-height: 1.8; color: #8f9b90; }
.ok { color: #b6ff4a; } .warn { color: #ffb547; }
</style></head><body>
<div class="bar"><span>alen@alenjoses.com:~</span><span>agents <span class="dot"></span> online</span></div>
<main>
<p class="tag">// Alen Joses R · senior ai engineer</p>
<h1>Agentic AI,<br><span>shipped</span> to production.</h1>
<div class="trace">plan → tool → <span class="warn">guard</span> → reason → <span class="ok">eval ✓</span> → <span class="ok">done</span></div>
</main></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/og-default.png' });
await browser.close();
console.log('wrote public/og-default.png');
