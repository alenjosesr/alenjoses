import { expect, test, vi } from 'vitest';
import subscribe from '../../netlify/functions/subscribe.mts';
import { DAILY_CAP, addressKey } from '../../src/lib/newsletter';
import { EMAIL, type Routes, SECRET, resend, state, store, useNewsletterEnv } from './newsletter-fakes';

useNewsletterEnv();

const MAIL_OK: Routes = { 'POST /emails': [200, { id: 'e1' }] };

function post(body: object, { ua = 'Mozilla/5.0', context = 'production' } = {}) {
  const req = new Request('https://alenjoses.com/api/subscribe', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': ua }, body: JSON.stringify(body) });
  return subscribe(req, { deploy: { context }, params: {} } as any);
}

function postForm(fields: Record<string, string>) {
  const req = new Request('https://alenjoses.com/api/subscribe', { method: 'POST', headers: { 'user-agent': 'Mozilla/5.0' }, body: new URLSearchParams(fields) });
  return subscribe(req, { deploy: { context: 'production' }, params: {} } as any);
}

const confirmLink = () => {
  const mail = state.calls.find((c) => c.path === '/emails')!;
  return mail.body.html.match(/https:\/\/alenjoses\.com\/newsletter\/confirm\/\?t=[^"]+/)![0] as string;
};

test('new address: one confirm email, and nothing is added to Resend until the link is clicked', async () => {
  resend(MAIL_OK);
  const res = await post({ email: EMAIL, hp: '' });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });

  expect(state.calls.map((c) => `${c.method} ${c.path}`)).toEqual(['POST /emails']);
  const mail = state.calls[0];
  expect(mail.auth).toBe('Bearer re_test');
  expect(mail.body.to).toEqual([EMAIL]);
  expect(mail.body.from).toBe('Alen Joses R <newsletter@alenjoses.com>');
  expect(mail.body.reply_to).toBe('info@alenjoses.com');
  expect(mail.body.text).toContain(confirmLink());

  const link = confirmLink();
  expect(link).not.toContain('reader');
  const token = new URL(link).searchParams.get('t')!;
  expect(await store().get(`pending/${token}`, { type: 'json' })).toEqual({ email: EMAIL });
});

test('the address is stored lowercase, so Reader@ and reader@ are one person', async () => {
  resend(MAIL_OK);
  await post({ email: '  Reader@Example.COM ' });
  expect(state.calls[0].body.to).toEqual([EMAIL]);
  state.calls = [];
  await post({ email: EMAIL });
  expect(state.calls).toHaveLength(0);
});

test('asking again within the hour sends nothing new, and looks the same to the visitor', async () => {
  resend(MAIL_OK);
  await post({ email: EMAIL });
  const again = await post({ email: EMAIL });
  expect(again.status).toBe(200);
  expect(await again.json()).toEqual({ ok: true });
  expect(state.calls.filter((c) => c.path === '/emails')).toHaveLength(1);
});

test('after the hour a fresh link can be sent', async () => {
  resend(MAIL_OK);
  await post({ email: EMAIL });
  await store().set(`sent/${addressKey(EMAIL, SECRET)}`, String(Date.now() - 61 * 60_000));
  await post({ email: EMAIL });
  expect(state.calls.filter((c) => c.path === '/emails')).toHaveLength(2);
});

test('once the daily cap is reached, signups pause with a clear message and no email', async () => {
  resend(MAIL_OK);
  const day = new Date().toISOString().slice(0, 10);
  await Promise.all(Array.from({ length: DAILY_CAP }, (_, i) => store().set(`day/${day}/x${i}`, '1')));
  const res = await post({ email: EMAIL });
  expect(res.status).toBe(429);
  expect(await res.json()).toEqual({ error: 'Too many signups today. Try again tomorrow.' });
  expect(state.calls).toHaveLength(0);
});

test('links older than a week and earlier days are cleared out on the next signup', async () => {
  resend(MAIL_OK);
  const old = `${(Date.now() - 8 * 864e5).toString(36)}-00000000-0000-4000-8000-000000000000`;
  await store().setJSON(`pending/${old}`, { email: 'old@example.com' });
  await store().set('day/2020-01-01/x', '1');
  await post({ email: EMAIL });
  expect(await store().get(`pending/${old}`)).toBeNull();
  expect(await store().get('day/2020-01-01/x')).toBeNull();
});

test('invalid email: 400 and Resend is never called', async () => {
  resend(MAIL_OK);
  const res = await post({ email: 'not-an-email' });
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: 'Check the address and try again.' });
  expect(state.calls).toHaveLength(0);
});

test('honeypot filled: looks fine, does nothing', async () => {
  resend(MAIL_OK);
  expect(await (await post({ email: EMAIL, hp: 'http://spam' })).json()).toEqual({ ok: true });
  expect(state.calls).toHaveLength(0);
});

test('bot user-agent: looks fine, does nothing', async () => {
  resend(MAIL_OK);
  expect(await (await post({ email: EMAIL }, { ua: 'Googlebot/2.1' })).json()).toEqual({ ok: true });
  expect(state.calls).toHaveLength(0);
});

test('preview deploy never sends and stores nothing', async () => {
  resend(MAIL_OK);
  expect(await (await post({ email: EMAIL }, { context: 'deploy-preview' })).json()).toEqual({ ok: true, preview: true });
  expect(state.calls).toHaveLength(0);
  expect((await store().list()).blobs).toHaveLength(0);
});

test('Resend fails: 502 with a plain message, the link is dropped and the address can try again at once', async () => {
  resend({ 'POST /emails': [500, { message: 'internal secret detail' }] });
  const res = await post({ email: EMAIL });
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: "That didn't work. Try again in a minute." });
  expect((await store().list({ prefix: 'pending/' })).blobs).toHaveLength(0);
  resend(MAIL_OK);
  await post({ email: EMAIL });
  expect(state.calls.filter((c) => c.path === '/emails')).toHaveLength(2);
});

test('missing settings in production: 502 and no calls', async () => {
  vi.stubEnv('RESEND_API_KEY', '');
  resend(MAIL_OK);
  expect((await post({ email: EMAIL })).status).toBe(502);
  expect(state.calls).toHaveLength(0);
});

test('a plain form post (before the script loads) goes to the subscribe page with a note, not raw JSON', async () => {
  resend(MAIL_OK);
  const ok = await postForm({ email: EMAIL, hp: '' });
  expect(ok.status).toBe(303);
  expect(ok.headers.get('location')).toBe('/subscribe/?sent=1');
  const bad = await postForm({ email: 'nope' });
  expect(bad.headers.get('location')).toBe('/subscribe/?failed=1');
  expect(bad.headers.get('location')).not.toContain('nope');
});

test('a broken body: 400', async () => {
  const req = new Request('https://alenjoses.com/api/subscribe', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0' }, body: '{oops' });
  expect((await subscribe(req, { deploy: { context: 'production' }, params: {} } as any)).status).toBe(400);
});

test('GET is not allowed', async () => {
  const res = await subscribe(new Request('https://alenjoses.com/api/subscribe'), { deploy: { context: 'production' }, params: {} } as any);
  expect(res.status).toBe(405);
});
