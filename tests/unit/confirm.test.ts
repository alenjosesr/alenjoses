import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import confirm from '../../netlify/functions/confirm.mts';
import { signToken } from '../../src/lib/newsletter';

const SECRET = 'a-test-secret-that-is-long-enough-123';
let calls: { method: string; url: string; body: any }[];

function resend(status = 200) {
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    calls.push({ method: init.method ?? 'GET', url, body: init.body ? JSON.parse(String(init.body)) : undefined });
    return Response.json({ object: 'contact', id: 'c1' }, { status });
  }));
}

const open = (query: string, context = 'production') =>
  confirm(new Request(`https://alenjoses.com/api/confirm${query}`), { deploy: { context }, params: {} } as any);

beforeEach(() => {
  calls = [];
  vi.stubEnv('RESEND_API_KEY', 're_test');
  vi.stubEnv('NEWSLETTER_SECRET', SECRET);
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });

const CONFIRMED = '/newsletter/confirmed/';
const EXPIRED = '/subscribe/?expired=1';

test('a valid link makes the contact a subscriber and opens the confirmed page', async () => {
  resend();
  const res = await open(`?t=${signToken('c1', SECRET)}`);
  expect(res.status).toBe(303);
  expect(res.headers.get('location')).toBe(CONFIRMED);
  expect(calls).toEqual([{ method: 'PATCH', url: 'https://api.resend.com/contacts/c1', body: { unsubscribed: false } }]);
});

test('clicking the link twice is fine', async () => {
  resend();
  const t = signToken('c1', SECRET);
  expect((await open(`?t=${t}`)).headers.get('location')).toBe(CONFIRMED);
  expect((await open(`?t=${t}`)).headers.get('location')).toBe(CONFIRMED);
});

test('a tampered, missing or old link goes to the signup page with a note, without calling Resend', async () => {
  resend();
  const t = signToken('c1', SECRET);
  for (const q of [`?t=c2${t.slice(2)}`, '', '?t=']) {
    const res = await open(q);
    expect(res.status, q).toBe(303);
    expect(res.headers.get('location'), q).toBe(EXPIRED);
  }
  vi.useFakeTimers({ now: Date.now() + 8 * 864e5 });
  expect((await open(`?t=${t}`)).headers.get('location')).toBe(EXPIRED);
  expect(calls).toHaveLength(0);
});

test('if Resend fails the reader can try again', async () => {
  resend(500);
  expect((await open(`?t=${signToken('c1', SECRET)}`)).headers.get('location')).toBe(EXPIRED);
});

test('a preview deploy confirms without touching the live list', async () => {
  resend();
  expect((await open(`?t=${signToken('c1', SECRET)}`, 'deploy-preview')).headers.get('location')).toBe(CONFIRMED);
  expect(calls).toHaveLength(0);
});
