// Turns a published article into a Resend broadcast DRAFT. It never sends:
// Alen reviews the draft in Resend and presses send himself.
//
//   npm run newsletter:draft -- <slug>
//
// Needs RESEND_API_KEY and RESEND_SEGMENT_ID (from .env, which git ignores).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import { FROM, REPLY_TO, SITE } from '../src/lib/newsletter.ts';
import { readingTime } from '../src/lib/posts.ts';
import { buildArticleEmail } from './newsletter-email.mjs';

export function readArticle(slug, root = process.cwd()) {
  const file = ['mdx', 'md'].map((ext) => join(root, 'src/content/blog', `${slug}.${ext}`)).find((f) => existsSync(f));
  if (!/^[a-z0-9-]+$/.test(slug) || !file) throw new Error(`No article called ${slug}`);
  const [, front = '', ...rest] = readFileSync(file, 'utf8').split(/^---\s*$/m);
  const data = parse(front) ?? {};
  if (data.draft) throw new Error(`${slug} is still a draft`);
  for (const field of ['title', 'description']) if (!data[field]) throw new Error(`${slug} has no ${field}`);
  if (!existsSync(join(root, 'public/blog', `${slug}.png`))) throw new Error(`Missing cover: public/blog/${slug}.png`);
  return { slug, title: String(data.title), description: String(data.description), tags: data.tags ?? [], minutes: readingTime(rest.join('---')) };
}

export async function createDraft(article, { apiKey, segmentId, fetchImpl = fetch }) {
  const res = await fetchImpl('https://api.resend.com/broadcasts', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ segment_id: segmentId, from: FROM, reply_to: REPLY_TO, name: `article: ${article.slug}`, ...buildArticleEmail(article) }),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}`);
  return { id: (await res.json()).id };
}

async function main() {
  const slug = process.argv[2];
  const { RESEND_API_KEY: apiKey, RESEND_SEGMENT_ID: segmentId } = process.env;
  if (!slug) throw new Error('Usage: npm run newsletter:draft -- <slug>');
  if (!apiKey || !segmentId) throw new Error('Set RESEND_API_KEY and RESEND_SEGMENT_ID in .env first.');
  const article = readArticle(slug);
  const live = await fetch(`${SITE}/blog/${slug}/`, { method: 'HEAD' });
  if (!live.ok) throw new Error(`${SITE}/blog/${slug}/ isn't live yet (${live.status}). Merge and wait for the deploy first.`);
  const { id } = await createDraft(article, { apiKey, segmentId });
  console.log(`Draft ready: https://resend.com/broadcasts/${id}`);
  console.log('Review it in Resend and press send yourself.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
