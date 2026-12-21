import { getStore } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';
import { BOTS, COOLDOWN, DAILY_CAP, FROM, REPLY_TO, SITE, WEEK, addressKey, confirmEmail, isEmail, newToken, normalizeEmail, tokenAge } from '../../src/lib/newsletter';

// Newsletter signup. Emails a confirm link and remembers the address under a random token.
// Nothing reaches Resend's list until the reader presses confirm (see confirm.mts).
// Never logs or echoes the address.

type Answer = { status: number; json: Record<string, unknown> };
const OK = (extra = {}): Answer => ({ status: 200, json: { ok: true, ...extra } });
const BAD: Answer = { status: 400, json: { error: 'Check the address and try again.' } };
const FULL: Answer = { status: 429, json: { error: 'Too many signups today. Try again tomorrow.' } };
const FAILED: Answer = { status: 502, json: { error: "That didn't work. Try again in a minute." } };

export default async (req: Request, context: Context) => {
  if (req.method !== 'POST') return Response.json({ error: 'use POST' }, { status: 405 });

  // A plain form post (script not loaded yet) gets a page back, not JSON.
  const isForm = !(req.headers.get('content-type') ?? '').includes('application/json');
  const reply = (a: Answer) =>
    isForm ? new Response(null, { status: 303, headers: { Location: a.status === 200 ? '/subscribe/?sent=1' : '/subscribe/?failed=1' } }) : Response.json(a.json, { status: a.status });

  let body: Record<string, unknown>;
  try { body = isForm ? Object.fromEntries(await req.formData()) : await req.json(); } catch { return reply(BAD); }
  if (!isEmail(body.email)) return reply(BAD);
  const email = normalizeEmail(body.email);

  // Bots get the same answer as people, so they learn nothing.
  if (body.hp || BOTS.test(req.headers.get('user-agent') ?? '')) return reply(OK());
  // Previews share nothing with the live list.
  if (context.deploy.context !== 'production') return reply(OK({ preview: true }));

  const { RESEND_API_KEY: key, RESEND_SEGMENT_ID: segment, NEWSLETTER_SECRET: secret } = process.env;
  if (!key || !segment || !secret) return reply(FAILED);

  try {
    const store = getStore({ name: 'newsletter', consistency: 'strong' });
    const now = Date.now();
    const today = new Date(now).toISOString().slice(0, 10);
    await tidy(store, now, today);

    // One email per address per hour. The answer looks the same, so nobody learns who signed up.
    const sentKey = `sent/${addressKey(email, secret)}`;
    const last = Number(await store.get(sentKey));
    if (last && now - last < COOLDOWN) return reply(OK());

    // A daily cap keeps the free plan's email quota for real readers.
    if ((await store.list({ prefix: `day/${today}/` })).blobs.length >= DAILY_CAP) return reply(FULL);

    const token = newToken(now);
    await store.setJSON(`pending/${token}`, { email });
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to: [email], reply_to: REPLY_TO, ...confirmEmail(`${SITE}/newsletter/confirm/?t=${token}`) }),
    });
    if (!sent.ok) {
      await store.delete(`pending/${token}`);
      return reply(FAILED);
    }
    await Promise.all([store.set(sentKey, String(now)), store.set(`day/${today}/${token}`, '1')]);
    return reply(OK());
  } catch {
    return reply(FAILED);
  }
};

type Store = ReturnType<typeof getStore>;

/** Drops links older than a week (and the addresses in them) and counts from earlier days. */
async function tidy(store: Store, now: number, today: string) {
  const [pending, days] = await Promise.all([store.list({ prefix: 'pending/' }), store.list({ prefix: 'day/' })]);
  const stale = [
    ...pending.blobs.filter((b) => (tokenAge(b.key.slice('pending/'.length), now) ?? Infinity) > WEEK),
    ...days.blobs.filter((b) => !b.key.startsWith(`day/${today}/`)),
  ];
  await Promise.all(stale.map((b) => store.delete(b.key)));
}

export const config: Config = {
  path: '/api/subscribe',
  method: ['POST'],
  // Each signup can send an email, so this is tighter than the view counter.
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
