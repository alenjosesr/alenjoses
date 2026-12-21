import { createHash } from 'node:crypto';
import type { Context } from '@netlify/functions';
import { getStore } from '@netlify/blobs';
import { buildArticleEmail, createBroadcast, sendEmail } from '../../scripts/newsletter-email.mjs';
import { MAX_AUTO_SEND, SITE, isArticleList, isEmail, type Article } from '../../src/lib/newsletter';

// Netlify runs this after every successful deploy (the file name is the trigger).
//
// Deploy preview: a new article is emailed to Alen only (NEWSLETTER_PREVIEW_TO), marked [preview].
// Production:     a new article is sent to the newsletter list, once, when NEWSLETTER_AUTO_SEND is "true".
//                 While it's off, new articles are only recorded, so they're never sent later.
//
// "New" means: in the article list the build writes (/newsletter/articles.json) and never sent
// before. UI changes and edits to an article that was already sent never email anyone.
// The request body isn't trusted for anything that matters: the context and deploy id come from
// Netlify's runtime, and the articles come from the site itself.

const NETLIFY_SITE = 'alenjoses';
const MANIFEST = '/newsletter/articles.json';
const store = () => getStore({ name: 'newsletter-articles', consistency: 'strong' });

async function readArticles(base: string): Promise<Article[] | null> {
  try {
    const res = await fetch(`${base}${MANIFEST}`, { headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) return null;
    const list: unknown = await res.json();
    return isArticleList(list) ? list : null;
  } catch {
    return null;
  }
}

/** The PR number, only to label the preview email. */
async function prNumber(req: Request): Promise<number | null> {
  try {
    const n = (await req.json())?.payload?.review_id;
    return Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

async function production() {
  const { RESEND_API_KEY: apiKey, RESEND_SEGMENT_ID: segmentId, NEWSLETTER_AUTO_SEND: on } = process.env;

  // The live site, not the deploy: an article only goes out once readers can open it.
  const live = await readArticles(SITE);
  if (!live) return { error: `could not read ${SITE}${MANIFEST}` };

  const s = store();
  const at = new Date().toISOString();
  // Switched off, or the first run ever: record what's published and send nothing. Doing this on
  // every deploy while off means turning it on later never mails articles from before, and never
  // swallows the next new one (changing a setting in Netlify doesn't redeploy the site).
  if (on !== 'true' || !(await s.get('seeded'))) {
    let marked = 0;
    for (const a of live) if ((await s.setJSON(`sent/${a.slug}`, { status: 'not sent: auto-send was off', at }, { onlyIfNew: true })).modified) marked++;
    await s.setJSON('seeded', { at });
    return { skipped: on === 'true' ? 'first run: recorded the published articles' : 'NEWSLETTER_AUTO_SEND is not "true"', marked };
  }
  if (!apiKey || !segmentId) return { error: 'RESEND_API_KEY or RESEND_SEGMENT_ID is missing' };

  const { blobs } = await s.list({ prefix: 'sent/' });
  const done = new Set(blobs.map((b) => b.key.slice('sent/'.length)));
  const fresh = live.filter((a) => a.newsletter && !done.has(a.slug));
  if (!fresh.length) return { sent: [] };

  const held = fresh.length > MAX_AUTO_SEND;
  const out: Record<string, string> = {};
  for (const a of fresh) {
    // Claim the article first. If another run got here before, it isn't sent twice.
    const claim = await s.setJSON(`sent/${a.slug}`, { status: held ? 'held' : 'sending', at }, { onlyIfNew: true });
    if (!claim.modified) continue;
    try {
      const { id } = await createBroadcast(a, { apiKey, segmentId, send: !held });
      await s.setJSON(`sent/${a.slug}`, { status: held ? 'held' : 'sent', id, at });
      out[a.slug] = held ? 'draft' : 'sent';
    } catch (e) {
      // Not retried on its own: Resend may have sent it anyway. Send it by hand from a draft.
      await s.setJSON(`sent/${a.slug}`, { status: 'failed', at });
      out[a.slug] = `failed: ${(e as Error).message}`;
    }
  }
  return held ? { held: out, why: `more than ${MAX_AUTO_SEND} new articles in one deploy` } : { sent: out };
}

async function preview(deployId: string, pr: number | null) {
  const { RESEND_PREVIEW_API_KEY: apiKey, NEWSLETTER_PREVIEW_TO: to } = process.env;
  if (!apiKey || !isEmail(to)) return { skipped: 'preview emails are not set up' };
  if (!/^[0-9a-f]{24}$/.test(deployId)) return { error: 'unexpected deploy id' };

  const base = `https://${deployId}--${NETLIFY_SITE}.netlify.app`;
  const [mine, live] = await Promise.all([readArticles(base), readArticles(SITE)]);
  if (!mine) return { error: `could not read ${base}${MANIFEST}` };
  if (!live) return { error: `could not read ${SITE}${MANIFEST}` };

  const published = new Set(live.map((a) => a.slug));
  const fresh = mine.filter((a) => a.newsletter && !published.has(a.slug));
  const s = store();
  const out: Record<string, string> = {};
  for (const a of fresh.slice(0, MAX_AUTO_SEND)) {
    // Only when the email itself changed, so ten pushes to a PR aren't ten emails.
    const plain = buildArticleEmail(a);
    const hash = createHash('sha256').update(JSON.stringify([plain.subject, plain.html, fresh.length])).digest('hex');
    if ((await s.get(`preview/${a.slug}`, { type: 'text' })) === hash) { out[a.slug] = 'unchanged'; continue; }
    try {
      await sendEmail(to, buildArticleEmail(a, { base, preview: { pr, total: fresh.length } }), { apiKey });
      await s.set(`preview/${a.slug}`, hash);
      out[a.slug] = 'previewed';
    } catch (e) {
      out[a.slug] = `failed: ${(e as Error).message}`;
    }
  }
  return { preview: out, new: fresh.length };
}

export default async (req: Request, context: Context) => {
  const kind = context.deploy?.context;
  const result = kind === 'production' ? await production()
    : kind === 'deploy-preview' ? await preview(context.deploy.id, await prNumber(req))
    : { skipped: `nothing to do in ${kind ?? 'this'} context` };
  console.log(`newsletter: ${JSON.stringify(result)}`);
  return Response.json(result);
};
