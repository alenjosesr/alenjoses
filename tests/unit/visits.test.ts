import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BlobsServer } from '@netlify/blobs/server';
import type { Context } from '@netlify/functions';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import handler, { config } from '../../netlify/functions/visits.mts';

const directory = mkdtempSync(join(tmpdir(), 'visits-'));
const server = new BlobsServer({ directory, token: 'test' });
let site = 0;
let port = 0;

beforeAll(async () => { ({ port } = await server.start()); });
afterAll(async () => { await server.stop(); rmSync(directory, { recursive: true, force: true }); });
beforeEach(() => {
  const url = `http://localhost:${port}`;
  const context = { edgeURL: url, uncachedEdgeURL: url, siteID: `site-${++site}`, token: 'test' };
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify(context)).toString('base64');
});

const call = (method: string, { deploy = 'production', agent = 'Mozilla/5.0 Safari/605' } = {}) =>
  handler(
    new Request('https://alenjoses.com/api/visits', { method, headers: { 'user-agent': agent } }),
    { deploy: { context: deploy } } as unknown as Context,
  );
const body = async (...args: Parameters<typeof call>) => (await call(...args)).json();

test('a new site has no visits, and each POST adds one', async () => {
  expect(await body('GET')).toEqual({ visits: 0, show: false });
  expect((await body('POST')).visits).toBe(1);
  expect((await body('POST')).visits).toBe(2);
  expect((await body('GET')).visits).toBe(2);
});

test('visitors arriving at the same moment are all counted', async () => {
  await Promise.all(Array.from({ length: 20 }, () => call('POST')));
  expect((await body('GET')).visits).toBe(20);
});

test('the number is only shown from 100 visits on the live site', async () => {
  await Promise.all(Array.from({ length: 99 }, () => call('POST')));
  expect(await body('GET')).toEqual({ visits: 99, show: false });
  expect(await body('POST')).toEqual({ visits: 100, show: true });
});

test('deploy previews show any number but never touch the real count', async () => {
  expect(await body('POST', { deploy: 'deploy-preview' })).toEqual({ visits: 1, show: true });
  expect((await body('GET')).visits).toBe(0);
});

test('bots and link previews are not counted', async () => {
  for (const agent of ['Googlebot/2.1', 'LinkedInBot/1.0', 'Mozilla/5.0 HeadlessChrome', '']) await call('POST', { agent });
  expect((await body('GET')).visits).toBe(0);
});

test('reading the number may be cached briefly, counting never is', async () => {
  expect((await call('GET')).headers.get('Netlify-CDN-Cache-Control')).toContain('s-maxage=60');
  expect((await call('POST')).headers.get('Netlify-CDN-Cache-Control')).toBeNull();
  expect(config.path).toBe('/api/visits');
  expect(config.rateLimit).toBeDefined();
});
