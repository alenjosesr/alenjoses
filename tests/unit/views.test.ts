import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BlobsServer } from '@netlify/blobs/server';
import type { Context } from '@netlify/functions';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import handler, { config } from '../../netlify/functions/views.mts';

// Runs the real function against Netlify's own local storage server.
const SLUG = 'do-it-once-then-make-it-a-skill';
const directory = mkdtempSync(join(tmpdir(), 'views-'));
const server = new BlobsServer({ directory, token: 'test' });
let site = 0;
let port = 0;

beforeAll(async () => { ({ port } = await server.start()); });
afterAll(async () => { await server.stop(); rmSync(directory, { recursive: true, force: true }); });
beforeEach(() => {
  // Edge URLs, like a deployed function gets. The local server breaks list({ prefix }) when used through apiURL.
  const url = `http://localhost:${port}`;
  const context = { edgeURL: url, uncachedEdgeURL: url, siteID: `site-${++site}`, token: 'test' };
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify(context)).toString('base64');
});

const call = (method: string, { slug = SLUG, deploy = 'production', agent = 'Mozilla/5.0 Safari/605' } = {}) =>
  handler(
    new Request(`https://alenjoses.com/api/views/${slug}`, { method, headers: { 'user-agent': agent } }),
    { params: { slug }, deploy: { context: deploy } } as unknown as Context,
  );
const views = async (...args: Parameters<typeof call>) => (await (await call(...args)).json()).views;

test('a new article has no views, and each POST adds one', async () => {
  expect(await views('GET')).toBe(0);
  expect(await views('POST')).toBe(1);
  expect(await views('POST')).toBe(2);
  expect(await views('GET')).toBe(2);
});

test('readers arriving at the same moment are all counted', async () => {
  await Promise.all(Array.from({ length: 25 }, () => call('POST')));
  expect(await views('GET')).toBe(25);
});

test('the number is only shown from 100 views on the live site', async () => {
  await Promise.all(Array.from({ length: 99 }, () => call('POST')));
  expect(await (await call('GET')).json()).toEqual({ views: 99, show: false });
  expect(await (await call('POST')).json()).toEqual({ views: 100, show: true });
});

test('deploy previews show any number but never touch the real count', async () => {
  expect(await (await call('POST', { deploy: 'deploy-preview' })).json()).toEqual({ views: 1, show: true });
  expect(await views('GET')).toBe(0);
});

test('bots and link previews are not counted', async () => {
  for (const agent of ['LinkedInBot/1.0', 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'HeadlessChrome/140', '']) await call('POST', { agent });
  expect(await views('GET')).toBe(0);
});

test('only real articles can be counted', async () => {
  for (const slug of ['no-such-post', '../../package', '', 'a'.repeat(700)]) expect((await call('POST', { slug })).status).toBe(404);
});

const total = (method = 'GET', deploy = 'production') =>
  handler(new Request('https://alenjoses.com/api/views', { method }), { params: {}, deploy: { context: deploy } } as unknown as Context);

test('the total adds up the views of every article', async () => {
  expect(await (await total()).json()).toEqual({ views: 0, show: false });
  await Promise.all([...Array.from({ length: 3 }, () => call('POST')), call('POST', { slug: 'mcp-registry-and-gateway' })]);
  expect((await (await total()).json()).views).toBe(4);
});

test('the total is only shown from 100 views on the live site, and previews keep their own', async () => {
  await Promise.all(Array.from({ length: 100 }, () => call('POST')));
  expect(await (await total()).json()).toEqual({ views: 100, show: true });
  expect((await (await total('GET', 'deploy-preview')).json()).views).toBe(0);
});

test('the total can only be read, and only briefly cached', async () => {
  expect((await total('POST')).status).toBe(405);
  expect((await total()).headers.get('Netlify-CDN-Cache-Control')).toContain('s-maxage=60');
  expect(config.path).toEqual(['/api/views/:slug', '/api/views']);
});
