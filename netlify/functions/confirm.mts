import { getStore } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';
import { WEEK, tokenAge } from '../../src/lib/newsletter';

// The Confirm button on /newsletter/confirm/ posts here. Only then does the reader join the list.
// It's a POST, so mail scanners that open every link in an email can't subscribe anyone.

const CONFIRMED = '/newsletter/confirmed/';
const EXPIRED = '/subscribe/?expired=1';
const go = (to: string) => new Response(null, { status: 303, headers: { Location: to } });

export default async (req: Request, context: Context) => {
  if (req.method !== 'POST') return Response.json({ error: 'use POST' }, { status: 405 });

  const form = await req.formData().catch(() => null);
  const token = String(form?.get('t') ?? '');
  const age = tokenAge(token);
  if (age === null || age > WEEK) return go(EXPIRED);
  if (context.deploy.context !== 'production') return go(CONFIRMED);

  const { RESEND_API_KEY: key, RESEND_SEGMENT_ID: segment } = process.env;
  if (!key || !segment) return go(EXPIRED);

  try {
    const store = getStore({ name: 'newsletter', consistency: 'strong' });
    const signup = (await store.get(`pending/${token}`, { type: 'json' })) as { email?: string; done?: boolean } | null;
    if (!signup) return go(EXPIRED);
    if (signup.done) return go(CONFIRMED);
    if (!signup.email || !(await addToList(signup.email, key, segment))) return go(EXPIRED);
    // Keep a marker so a second press still says "You're in", but drop the address.
    await store.setJSON(`pending/${token}`, { done: true });
    return go(CONFIRMED);
  } catch {
    return go(EXPIRED);
  }
};

/** Adds the address to the segment as subscribed, whether or not Resend already knows it. */
async function addToList(email: string, key: string, segment: string): Promise<boolean> {
  const api = (method: string, path: string, json?: object) =>
    fetch(`https://api.resend.com${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: json ? JSON.stringify(json) : undefined,
    });

  if ((await api('POST', '/contacts', { email, unsubscribed: false, segments: [{ id: segment }] })).ok) return true;

  // Already a contact (signed up before, or unsubscribed and came back): resubscribe it.
  const found = await api('GET', `/contacts/${encodeURIComponent(email)}`);
  if (!found.ok) return false;
  const { id } = (await found.json()) as { id: string };
  if (!(await api('PATCH', `/contacts/${id}`, { unsubscribed: false })).ok) return false;
  // Fails harmlessly when the contact is already in the segment.
  await api('POST', `/contacts/${id}/segments/${segment}`);
  return true;
}

export const config: Config = {
  path: '/api/confirm',
  method: ['POST'],
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
