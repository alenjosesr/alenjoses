import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getStore } from '@netlify/blobs';
import { BlobsServer } from '@netlify/blobs/server';
import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from 'vitest';

// Shared by the subscribe and confirm tests: real Netlify Blobs on a local server, a fake Resend.

export const EMAIL = 'reader@example.com';
export const SECRET = 'a-test-secret-that-is-long-enough-123';
export type Call = { method: string; path: string; body: any; auth: string | null };
export type Routes = Record<string, [number, object]>;

export const state = { calls: [] as Call[], logs: [] as string[] };
const realFetch = globalThis.fetch;

/** Fake Resend: `routes` maps "METHOD path" to [status, body]. Unknown routes answer 500. Blobs traffic goes through. */
export function resend(routes: Routes) {
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    if (url.hostname !== 'api.resend.com') return realFetch(input, init);
    const method = init.method ?? 'GET';
    const headers = new Headers(init.headers);
    state.calls.push({ method, path: url.pathname, body: init.body ? JSON.parse(String(init.body)) : undefined, auth: headers.get('Authorization') });
    const [status, body] = routes[`${method} ${url.pathname}`] ?? [500, { message: 'internal secret detail' }];
    return Response.json(body, { status });
  }));
}

export const store = () => getStore({ name: 'newsletter', consistency: 'strong' });

/** Starts the local Blobs server, gives each test a fresh site, stubs env and catches every console line. */
export function useNewsletterEnv() {
  const directory = mkdtempSync(join(tmpdir(), 'newsletter-'));
  const server = new BlobsServer({ directory, token: 'test' });
  let port = 0;
  let site = 0;

  beforeAll(async () => { ({ port } = await server.start()); });
  afterAll(async () => { await server.stop(); rmSync(directory, { recursive: true, force: true }); });
  beforeEach(() => {
    const url = `http://localhost:${port}`;
    process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: url, uncachedEdgeURL: url, siteID: `site-${++site}`, token: 'test' })).toString('base64');
    state.calls = [];
    state.logs = [];
    vi.stubEnv('RESEND_API_KEY', 're_test');
    vi.stubEnv('RESEND_SEGMENT_ID', 'seg_1');
    vi.stubEnv('NEWSLETTER_SECRET', SECRET);
    for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, level).mockImplementation((...a: unknown[]) => { state.logs.push(a.map(String).join(' ')); });
    }
  });
  afterEach(() => {
    expect(state.logs.join('\n')).not.toContain(EMAIL);
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
}
