// One-off: renders the page cover and the titled link preview (both 1200x630) for the skills post.
// Run: node scripts/cover-skill-post.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const font = (p) => `data:font/woff2;base64,${readFileSync(resolve('node_modules/@fontsource', p)).toString('base64')}`;
const html = `<!doctype html><html><head><style>
@font-face { font-family: Archivo; font-weight: 800; src: url(${font('archivo/files/archivo-latin-800-normal.woff2')}); }
@font-face { font-family: JBM; src: url(${font('jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2')}); }
@font-face { font-family: Inter; src: url(${font('inter/files/inter-latin-400-normal.woff2')}); }
* { box-sizing: border-box; }
main { position: absolute; inset: 0; transform-origin: 50% 67%; }
body { margin: 0; width: 1200px; height: 630px; position: relative; overflow: hidden; background: #0a0c0b; color: #d7dccf; font-family: JBM;
  background-image: linear-gradient(#ffffff0a 1px, transparent 1px), linear-gradient(90deg, #ffffff0a 1px, transparent 1px); background-size: 28px 28px; }
h1 { position: absolute; left: 64px; top: 56px; margin: 0; font: 800 82px/1 Archivo; letter-spacing: -0.03em; color: #f2f5ec; }
.b { position: absolute; font: 25px/1.3 Inter; padding: 15px 22px; border-radius: 20px; white-space: nowrap; }
.me { background: #26302a; color: #f2f5ec; border-bottom-left-radius: 0; }
svg { position: absolute; inset: 0; }
.file { position: absolute; left: 752px; top: 276px; width: 384px; height: 290px; background: #b6ff4a; color: #0a0c0b; clip-path: polygon(0 0, calc(100% - 52px) 0, 100% 52px, 100% 100%, 0 100%); padding: 30px 32px; }
.fold { position: absolute; left: 1084px; top: 276px; width: 52px; height: 52px; background: #6fa524; clip-path: polygon(0 0, 100% 100%, 0 100%); }
.file b { display: block; font: 800 40px/1 Archivo; letter-spacing: -0.02em; margin-bottom: 24px; }
.file p { margin: 0; font-size: 23px; line-height: 1.75; white-space: nowrap; }
</style></head><body>
<h1>Do it once by hand.<br>Then make it a skill.</h1>
<main><svg width="1200" height="630" fill="none" stroke="#b6ff4a" stroke-width="3">
  <path d="M440 305C610 305 630 404 722 412M440 386C600 386 640 414 722 418M440 467C600 467 640 428 722 424M440 548C620 548 630 438 722 430" stroke-opacity=".75"/>
  <path d="M720 406l22 15-22 15z" fill="#b6ff4a" stroke="none"/>
</svg>
<div class="b me" style="left:64px;top:274px">Shorter. They read this on a phone.</div>
<div class="b me" style="left:116px;top:355px">No ticket numbers, please.</div>
<div class="b me" style="left:64px;top:436px">Skip the refactor. It's internal.</div>
<div class="b me" style="left:140px;top:517px">Put the breaking change first.</div>
<div class="file"><b>SKILL.md</b><p>- under 200 words</p><p>- no ticket numbers</p><p>- drop internal work</p><p>- urgent changes first</p></div><div class="fold"></div></main>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
const out = 'public/blog/do-it-once-then-make-it-a-skill';
await page.screenshot({ path: `${out}-preview.png` });
// The page already shows the title, so its cover is the illustration alone, centred.
await page.addStyleTag({ content: 'h1 { display: none; } main { transform: translateY(-105px) scale(1.04); }' });
await page.screenshot({ path: `${out}.png` });
await browser.close();
