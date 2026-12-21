import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import subscribe from '../../netlify/functions/subscribe.mts';

const EMAIL = 'reader@example.com';
type Call = { method: string; url: string; body: any };

let calls: Call[];
let logs: string[];

/** Fake Resend: `routes` maps "METHOD path" to [status, body]. Unknown routes answer 500. */
function resend(routes: Record<string, [number, object]>) {
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? 'GET';
    const path = new URL(url).pathname;
    calls.push({ method, url, body: init.body ? JSON.parse(String(init.body)) : undefined });
    const [status, body] = routes[`${method} ${path}`] ?? [500, { message: 'boom' }];
    return Response.json(body, { status });
  }));
}

const NEW = { [`GET /contacts/${encodeURIComponent(EMAIL)}`]: [404, { message: 'not found' }], 'POST /contacts': [201, { object: 'contact', id: 'c_new' }], 'POST /emails': [200, { id: 'e1' }] } as Record<string, [number, object]>;

function post(body: object, { ua = 'Mozilla/5.0', context = 'production' } = {}) {
  const req = new Request('https://alenjoses.com/api/subscribe', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': ua }, body: JSON.stringify(body) });
  return subscribe(req, { deploy: { context }, params: {} } as any);
}

beforeEach(() => {
  calls = [];
  logs = [];
  vi.stubEnv('RESEND_API_KEY', 're_test');
  vi.stubEnv('RESEND_SEGMENT_ID', 'seg_1');
  vi.stubEnv('NEWSLETTER_SECRET', 'a-test-secret-that-is-long-enough-123');
  for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, level).mockImplementation((...a: unknown[]) => { logs.push(a.map(String).join(' ')); });
  }
});

afterEach(() => {
  expect(logs.join('\n')).not.toContain(EMAIL);
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test('new subscriber: added unconfirmed, then sent a confirm link without the address in it', async () => {
  resend(NEW);
  const res = await post({ email: EMAIL, website: '' });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });

  const create = calls.find((c) => c.method === 'POST' && c.url.endsWith('/contacts'))!;
  expect(create.body).toEqual({ email: EMAIL, unsubscribed: true, segments: [{ id: 'seg_1' }] });

  const mail = calls.find((c) => c.url.endsWith('/emails'))!;
  expect(mail.body.to).toEqual([EMAIL]);
  expect(mail.body.from).toBe('Alen Joses R <newsletter@alenjoses.com>');
  expect(mail.body.reply_to).toBe('info@alenjoses.com');
  const link = mail.body.html.match(/https:\/\/alenjoses\.com\/api\/confirm\?t=[^"]+/)![0];
  expect(link).toContain('c_new.');
  expect(link).not.toContain('reader');
  expect((globalThis.fetch as any).mock.calls.every(([, i]: any) => i.headers.Authorization === 'Bearer re_test')).toBe(true);
});

test('invalid email: 400 and Resend is never called', async () => {
  resend(NEW);
  const res = await post({ email: 'not-an-email' });
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: 'Check the address and try again.' });
  expect(calls).toHaveLength(0);
});

test('honeypot filled: looks fine, does nothing', async () => {
  resend(NEW);
  const res = await post({ email: EMAIL, website: 'http://spam' });
  expect(await res.json()).toEqual({ ok: true });
  expect(calls).toHaveLength(0);
});

test('bot user-agent: looks fine, does nothing', async () => {
  resend(NEW);
  const res = await post({ email: EMAIL }, { ua: 'Googlebot/2.1' });
  expect(await res.json()).toEqual({ ok: true });
  expect(calls).toHaveLength(0);
});

test('preview deploy never touches the live list', async () => {
  resend(NEW);
  const res = await post({ email: EMAIL }, { context: 'deploy-preview' });
  expect(await res.json()).toEqual({ ok: true, preview: true });
  expect(calls).toHaveLength(0);
});

test('already subscribed: no second contact, no email', async () => {
  resend({ [`GET /contacts/${encodeURIComponent(EMAIL)}`]: [200, { object: 'contact', id: 'c_old', email: EMAIL, unsubscribed: false }] });
  const res = await post({ email: EMAIL });
  expect(await res.json()).toEqual({ ok: true });
  expect(calls.map((c) => c.method)).toEqual(['GET']);
});

test('signed up before but never confirmed: joins the list and gets a fresh link', async () => {
  resend({
    [`GET /contacts/${encodeURIComponent(EMAIL)}`]: [200, { object: 'contact', id: 'c_old', email: EMAIL, unsubscribed: true }],
    'POST /contacts/c_old/segments/seg_1': [200, { id: 'seg_1' }],
    'POST /emails': [200, { id: 'e2' }],
  });
  const res = await post({ email: EMAIL });
  expect(await res.json()).toEqual({ ok: true });
  expect(calls.some((c) => c.url.endsWith('/contacts'))).toBe(false);
  expect(calls.find((c) => c.url.endsWith('/emails'))!.body.html).toContain('c_old.');
});

test('Resend fails: 502 with a plain message, nothing from Resend leaks', async () => {
  resend({ [`GET /contacts/${encodeURIComponent(EMAIL)}`]: [404, {}], 'POST /contacts': [500, { message: 'internal secret detail' }] });
  const res = await post({ email: EMAIL });
  expect(res.status).toBe(502);
  const body = await res.json();
  expect(body).toEqual({ error: "That didn't work. Try again in a minute." });
});

test('missing API key in production: 502 and no calls', async () => {
  vi.stubEnv('RESEND_API_KEY', '');
  resend(NEW);
  const res = await post({ email: EMAIL });
  expect(res.status).toBe(502);
  expect(calls).toHaveLength(0);
});

test('a body that is not JSON: 400', async () => {
  resend(NEW);
  const req = new Request('https://alenjoses.com/api/subscribe', { method: 'POST', headers: { 'user-agent': 'Mozilla/5.0' }, body: 'email=x' });
  const res = await subscribe(req, { deploy: { context: 'production' }, params: {} } as any);
  expect(res.status).toBe(400);
});

test('GET is not allowed', async () => {
  const res = await subscribe(new Request('https://alenjoses.com/api/subscribe'), { deploy: { context: 'production' }, params: {} } as any);
  expect(res.status).toBe(405);
});
