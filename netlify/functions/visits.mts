import { randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';

// Visits to the whole site, shown in the footer. GET reads the number, POST adds one visit.
// A visit starts when a browser opens a page after 30 minutes or more away (src/lib/visit.ts).
// To see the real number, open /api/visits in a browser.

/** Below this the live site keeps the number hidden. */
const SHOW_FROM = 100;
const BOTS = /bot|crawl|spider|preview|headless|lighthouse|^$/i;

export default async (req: Request, context: Context) => {
  // Storage is shared by every deploy, so previews get their own store.
  const live = context.deploy.context === 'production';
  const store = getStore({ name: live ? 'visits' : 'visits-preview', consistency: 'strong' });

  // One empty entry per visit, as in views.mts: a single stored number would lose visits that arrive together.
  const counted = req.method === 'POST' && !BOTS.test(req.headers.get('user-agent') ?? '');
  if (counted) await store.set(`visit/${randomUUID()}`, '1');

  // shortcut: lists every entry (1,000 per request), and GETs are cached for a minute.
  // Fine into the tens of thousands of visits; past that, roll old entries up into a daily total.
  let visits = 0;
  for await (const page of store.list({ prefix: 'visit/', paginate: true })) visits += page.blobs.length;

  const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
  if (req.method === 'GET') headers['Netlify-CDN-Cache-Control'] = 'public, s-maxage=60';
  return Response.json({ visits, show: visits >= (live ? SHOW_FROM : 1) }, { headers });
};

export const config: Config = {
  path: '/api/visits',
  method: ['GET', 'POST'],
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
