// Post-build: render dist/resume/ to dist/Alen_Joses_R_resume.pdf with headless Chromium.
// Fails the build if anything phone-number-like appears on the page.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from '@playwright/test';

const DIST = 'dist';
const OUT = join(DIST, 'Alen_Joses_R_resume.pdf');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' };

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = join(DIST, path.endsWith('/') ? join(path, 'index.html') : path);
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = server.address();

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${port}/resume/`, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready);
  const text = await page.locator('body').innerText();
  if (/\+?\d[\d\s-]{8,}\d/.test(text.replace(/\b(19|20)\d{2}\s*[–-]\s*(19|20)\d{2}\b/g, ''))) {
    throw new Error('Resume page contains something that looks like a phone number. Refusing to publish the PDF.');
  }
  await page.pdf({ path: OUT, format: 'A4', printBackground: true, margin: { top: '14mm', right: '14mm', bottom: '14mm', left: '14mm' } });
  console.log(`resume-pdf: wrote ${OUT}`);
} finally {
  await browser.close();
  server.close();
}
