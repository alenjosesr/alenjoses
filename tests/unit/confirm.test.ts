import { expect, test } from 'vitest';
import confirm from '../../netlify/functions/confirm.mts';
import { newToken } from '../../src/lib/newsletter';
import { EMAIL, type Routes, resend, state, store, useNewsletterEnv } from './newsletter-fakes';

useNewsletterEnv();

const CONFIRMED = '/newsletter/confirmed/';
const EXPIRED = '/subscribe/?expired=1';
const CREATED: Routes = { 'POST /contacts': [201, { object: 'contact', id: 'c_new' }] };
const enc = encodeURIComponent(EMAIL);

/** A signup waiting to be confirmed, as the subscribe function leaves it. */
async function pending(now = Date.now()) {
  const t = newToken(now);
  await store().setJSON(`pending/${t}`, { email: EMAIL });
  return t;
}

const press = (t: string | null, context = 'production') =>
  confirm(
    new Request('https://alenjoses.com/api/confirm', { method: 'POST', body: t === null ? new URLSearchParams() : new URLSearchParams({ t }) }),
    { deploy: { context }, params: {} } as any,
  );

test('pressing confirm adds the reader to the list as subscribed, then forgets the address', async () => {
  resend(CREATED);
  const t = await pending();
  const res = await press(t);
  expect(res.status).toBe(303);
  expect(res.headers.get('location')).toBe(CONFIRMED);
  expect(state.calls).toEqual([{ method: 'POST', path: '/contacts', body: { email: EMAIL, unsubscribed: false, segments: [{ id: 'seg_1' }] }, auth: 'Bearer re_test' }]);
  expect(JSON.stringify(await store().get(`pending/${t}`, { type: 'json' }))).not.toContain('reader');
});

test('pressing it twice is fine and calls Resend once', async () => {
  resend(CREATED);
  const t = await pending();
  expect((await press(t)).headers.get('location')).toBe(CONFIRMED);
  expect((await press(t)).headers.get('location')).toBe(CONFIRMED);
  expect(state.calls).toHaveLength(1);
});

test('a returning reader (already a contact, maybe unsubscribed) is resubscribed and put back on the list', async () => {
  resend({
    'POST /contacts': [409, { message: 'already exists' }],
    [`GET /contacts/${enc}`]: [200, { object: 'contact', id: 'c_old', email: EMAIL, unsubscribed: true }],
    'PATCH /contacts/c_old': [200, { object: 'contact', id: 'c_old' }],
    'POST /contacts/c_old/segments/seg_1': [200, { id: 'seg_1' }],
  });
  expect((await press(await pending())).headers.get('location')).toBe(CONFIRMED);
  expect(state.calls.find((c) => c.method === 'PATCH')!.body).toEqual({ unsubscribed: false });
});

test('a returning reader already in the segment is still confirmed', async () => {
  resend({
    'POST /contacts': [422, { message: 'already exists' }],
    [`GET /contacts/${enc}`]: [200, { object: 'contact', id: 'c_old', email: EMAIL, unsubscribed: true }],
    'PATCH /contacts/c_old': [200, { object: 'contact', id: 'c_old' }],
    'POST /contacts/c_old/segments/seg_1': [422, { message: 'already in segment' }],
  });
  expect((await press(await pending())).headers.get('location')).toBe(CONFIRMED);
});

test('an unknown, made-up, missing or week-old token goes to the signup page with a note, without calling Resend', async () => {
  resend(CREATED);
  for (const t of [newToken(), 'garbage', '', null]) {
    const res = await press(t);
    expect(res.status, String(t)).toBe(303);
    expect(res.headers.get('location'), String(t)).toBe(EXPIRED);
  }
  expect((await press(await pending(Date.now() - 8 * 864e5))).headers.get('location')).toBe(EXPIRED);
  expect(state.calls).toHaveLength(0);
});

test('if Resend fails the link still works for another try', async () => {
  resend({ 'POST /contacts': [500, {}], [`GET /contacts/${enc}`]: [500, {}] });
  const t = await pending();
  expect((await press(t)).headers.get('location')).toBe(EXPIRED);
  resend(CREATED);
  expect((await press(t)).headers.get('location')).toBe(CONFIRMED);
});

test('a preview deploy confirms without touching the live list', async () => {
  resend(CREATED);
  expect((await press(newToken(), 'deploy-preview')).headers.get('location')).toBe(CONFIRMED);
  expect(state.calls).toHaveLength(0);
});

test('opening the API link (GET, as a mail scanner would) changes nothing', async () => {
  resend(CREATED);
  const t = await pending();
  const res = await confirm(new Request(`https://alenjoses.com/api/confirm?t=${t}`), { deploy: { context: 'production' }, params: {} } as any);
  expect(res.status).toBe(405);
  expect(state.calls).toHaveLength(0);
  expect(await store().get(`pending/${t}`, { type: 'json' })).toEqual({ email: EMAIL });
});
