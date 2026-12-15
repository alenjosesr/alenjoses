import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { getStore } from '@netlify/blobs';
import type { Config, Context } from '@netlify/functions';

// Article view counts. GET reads the number, POST adds one view and returns the new number.
// To see the real number for an article, open /api/views/<slug> in a browser.

/** Below this the live site keeps the number hidden. */
const SHOW_FROM = 100;
const BOTS = /bot|crawl|spider|preview|headless|lighthouse|^$/i;

// The posts are shipped with the function by included_files in netlify.toml.
const isPost = (slug: string) =>
  /^[a-z0-9-]{1,100}$/.test(slug) && ['mdx', 'md'].some((ext) => existsSync(resolve('src/content/blog', `${slug}.${ext}`)));

export default async (req: Request, context: Context) => {
  const slug = context.params.slug ?? '';
  if (!isPost(slug)) return Response.json({ error: 'no such article' }, { status: 404 });

  // Storage is shared by every deploy, so previews get their own store.
  const live = context.deploy.context === 'production';
  const store = getStore({ name: live ? 'views' : 'views-preview', consistency: 'strong' });

  // Each view is its own empty entry. A single stored number would lose views when two readers arrive together.
  const counted = req.method === 'POST' && !BOTS.test(req.headers.get('user-agent') ?? '');
  if (counted) await store.set(`${slug}/${randomUUID()}`, '1');

  // shortcut: lists every entry (1,000 per request). Fine into the tens of thousands of views per article;
  // past that, roll old entries up into a daily total.
  const views = (await store.list({ prefix: `${slug}/` })).blobs.length;

  const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
  if (req.method === 'GET') headers['Netlify-CDN-Cache-Control'] = 'public, s-maxage=60';
  return Response.json({ views, show: views >= (live ? SHOW_FROM : 1) }, { headers });
};

export const config: Config = {
  path: '/api/views/:slug',
  method: ['GET', 'POST'],
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
