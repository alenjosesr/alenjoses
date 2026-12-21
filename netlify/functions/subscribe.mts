import type { Config, Context } from '@netlify/functions';
import { BOTS, FROM, REPLY_TO, SITE, confirmEmail, isEmail, signToken } from '../../src/lib/newsletter';

// Newsletter signup. Adds the reader to Resend as unsubscribed and emails a confirm link;
// /api/confirm makes them a subscriber. Never logs or echoes the address.

const BAD = Response.json({ error: 'Check the address and try again.' }, { status: 400 });
const OK = (extra = {}) => Response.json({ ok: true, ...extra });
const FAILED = () => Response.json({ error: "That didn't work. Try again in a minute." }, { status: 502 });

export default async (req: Request, context: Context) => {
  if (req.method !== 'POST') return Response.json({ error: 'use POST' }, { status: 405 });

  let body: { email?: unknown; website?: unknown };
  try { body = await req.json(); } catch { return BAD.clone(); }
  if (!isEmail(body.email)) return BAD.clone();
  const email = body.email.trim();

  // Bots get the same answer as people, so they learn nothing.
  if (body.website || BOTS.test(req.headers.get('user-agent') ?? '')) return OK();
  // Previews share nothing with the live list.
  if (context.deploy.context !== 'production') return OK({ preview: true });

  const { RESEND_API_KEY: key, RESEND_SEGMENT_ID: segment, NEWSLETTER_SECRET: secret } = process.env;
  if (!key || !segment || !secret) return FAILED();

  const api = (method: string, path: string, json?: object) =>
    fetch(`https://api.resend.com${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: json ? JSON.stringify(json) : undefined,
    });

  try {
    // Resend doesn't document what creating an existing contact does, so look first.
    const found = await api('GET', `/contacts/${encodeURIComponent(email)}`);
    let id: string;
    if (found.ok) {
      const contact = (await found.json()) as { id: string; unsubscribed: boolean };
      if (!contact.unsubscribed) return OK();
      id = contact.id;
      if (!(await api('POST', `/contacts/${id}/segments/${segment}`)).ok) return FAILED();
    } else if (found.status === 404) {
      const created = await api('POST', '/contacts', { email, unsubscribed: true, segments: [{ id: segment }] });
      if (!created.ok) return FAILED();
      id = ((await created.json()) as { id: string }).id;
    } else return FAILED();

    const mail = confirmEmail(`${SITE}/api/confirm?t=${signToken(id, secret)}`);
    const sent = await api('POST', '/emails', { from: FROM, to: [email], reply_to: REPLY_TO, ...mail });
    return sent.ok ? OK() : FAILED();
  } catch {
    return FAILED();
  }
};

export const config: Config = {
  path: '/api/subscribe',
  // Each signup can send an email, so this is tighter than the view counter.
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
