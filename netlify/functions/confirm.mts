import type { Config, Context } from '@netlify/functions';
import { verifyToken } from '../../src/lib/newsletter';

// The link in the confirm email lands here. A good link makes the contact a subscriber;
// anything else sends the reader back to /subscribe/ to ask for a fresh one.

const go = (path: string) => new Response(null, { status: 303, headers: { Location: path, 'Cache-Control': 'no-store' } });
const CONFIRMED = '/newsletter/confirmed/';
const EXPIRED = '/subscribe/?expired=1';

export default async (req: Request, context: Context) => {
  const { RESEND_API_KEY: key, NEWSLETTER_SECRET: secret } = process.env;
  const token = new URL(req.url).searchParams.get('t') ?? '';
  const id = secret ? verifyToken(token, secret) : null;
  if (!id) return go(EXPIRED);
  if (context.deploy.context !== 'production') return go(CONFIRMED);
  if (!key) return go(EXPIRED);

  try {
    const res = await fetch(`https://api.resend.com/contacts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ unsubscribed: false }),
    });
    return go(res.ok ? CONFIRMED : EXPIRED);
  } catch {
    return go(EXPIRED);
  }
};

export const config: Config = {
  path: '/api/confirm',
  method: ['GET'],
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
