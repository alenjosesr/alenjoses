import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const headers = readFileSync('public/_headers', 'utf8');
const redirects = readFileSync('public/_redirects', 'utf8');

test('every page gets the security headers', () => {
  const all = headers.split(/\n(?=\S)/).find((b) => b.startsWith('/*\n'))!;
  for (const h of ['X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin', 'X-Frame-Options: DENY', 'Strict-Transport-Security: max-age=31536000', 'Permissions-Policy:', "Content-Security-Policy: default-src 'self'"]) {
    expect(all).toContain(h);
  }
  expect(all).toContain("frame-ancestors 'none'");
});

test('hashed build assets are cached forever', () => {
  const assets = headers.split(/\n(?=\S)/).find((b) => b.startsWith('/_astro/*\n'))!;
  expect(assets).toContain('Cache-Control: public, max-age=31536000, immutable');
});

test('old site URLs redirect home permanently', () => {
  expect(redirects).toMatch(/^\/futuristic_linkedin_portfolio\.html\s+\/\s+301$/m);
  expect(redirects).toMatch(/^\/index\.html\s+\/\s+301$/m);
});

test('the short mcp-gateway link opens the demo', () => {
  expect(redirects).toMatch(
    /^\/mcp-gateway\s+https:\/\/alenjosesr\.github\.io\/mcp-gateway\/get-started\/demo\/\s+302$/m,
  );
});
