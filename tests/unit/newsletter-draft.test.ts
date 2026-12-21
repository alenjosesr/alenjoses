import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import { buildArticleEmail } from '../../scripts/newsletter-email.mjs';
import { createDraft, readArticle } from '../../scripts/newsletter-draft.mjs';

const article = { slug: 'my-post', title: 'Agents in prod', description: 'What broke and why.', tags: ['agents', 'mcp'], minutes: 8 };

test('the email has the cover by absolute URL, a Read link and the unsubscribe link', () => {
  const { subject, html, text } = buildArticleEmail(article);
  expect(subject).toBe('Agents in prod');
  expect(html).toContain('src="https://alenjoses.com/blog/my-post.png"');
  expect(html).toContain('href="https://alenjoses.com/blog/my-post/"');
  expect(html).toContain('Read it');
  expect(html).toContain('href="{{{RESEND_UNSUBSCRIBE_URL}}}"');
  expect(html).toContain('8 min read · #agents #mcp');
  expect(html).not.toContain('<script');
  expect(html).toContain('Alen&nbsp;Joses&nbsp;R');
  expect(text).toContain('https://alenjoses.com/blog/my-post/');
  expect(text).toContain('{{{RESEND_UNSUBSCRIBE_URL}}}');
});

test('titles and descriptions are escaped', () => {
  const { html } = buildArticleEmail({ ...article, title: 'A <b> & "c"', description: "it's <i>" });
  expect(html).toContain('A &lt;b&gt; &amp; &quot;c&quot;');
  expect(html).toContain('it&#39;s &lt;i&gt;');
  expect(html).not.toContain('<b>');
});

test('reads a real article from its frontmatter', () => {
  const a = readArticle('mcp-registry-and-gateway');
  expect(a.slug).toBe('mcp-registry-and-gateway');
  expect(a.title.length).toBeGreaterThan(5);
  expect(a.description.length).toBeGreaterThan(10);
  expect(Array.isArray(a.tags)).toBe(true);
  expect(a.minutes).toBeGreaterThan(0);
});

function fakeSite(frontmatter: string, cover = true) {
  const root = mkdtempSync(join(tmpdir(), 'nl-'));
  mkdirSync(join(root, 'src/content/blog'), { recursive: true });
  mkdirSync(join(root, 'public/blog'), { recursive: true });
  writeFileSync(join(root, 'src/content/blog/x.mdx'), `---\n${frontmatter}\n---\n\nBody text.\n`);
  if (cover) writeFileSync(join(root, 'public/blog/x.png'), '');
  return root;
}

test('unknown articles, drafts and missing covers are refused', () => {
  expect(() => readArticle('no-such-post')).toThrow('No article called no-such-post');
  expect(() => readArticle('x', fakeSite('title: X\ndescription: Y\ndraft: true'))).toThrow('x is still a draft');
  expect(() => readArticle('x', fakeSite('title: X\ndescription: Y', false))).toThrow('Missing cover: public/blog/x.png');
  expect(() => readArticle('x', fakeSite('description: Y'))).toThrow('x has no title');
  expect(() => readArticle('x', fakeSite('title: X'))).toThrow('x has no description');
  expect(readArticle('x', fakeSite("title: 'X: \"quoted\"'\ndescription: Y\ntags: [a, b]")).title).toBe('X: "quoted"');
});

test('createDraft makes a draft, never a send', async () => {
  const fetchImpl = vi.fn(async () => Response.json({ id: 'b_1' }, { status: 201 }));
  const out = await createDraft(article, { apiKey: 're_test', segmentId: 'seg_1', fetchImpl });
  expect(out).toEqual({ id: 'b_1' });
  expect(fetchImpl).toHaveBeenCalledTimes(1);
  const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe('https://api.resend.com/broadcasts');
  expect(init.method).toBe('POST');
  expect((init.headers as Record<string, string>).Authorization).toBe('Bearer re_test');
  const body = JSON.parse(String(init.body));
  expect(body.segment_id).toBe('seg_1');
  expect(body.from).toBe('Alen Joses R <newsletter@alenjoses.com>');
  expect(body.reply_to).toBe('info@alenjoses.com');
  expect(body.subject).toBe('Agents in prod');
  expect(body.name).toBe('article: my-post');
  expect(body).not.toHaveProperty('send');
  expect(body).not.toHaveProperty('scheduled_at');
});

test('a Resend error is reported by status only', async () => {
  const fetchImpl = vi.fn(async () => Response.json({ message: 'secret detail' }, { status: 422 }));
  await expect(createDraft(article, { apiKey: 'k', segmentId: 's', fetchImpl })).rejects.toThrow('Resend answered 422');
});

test('the script runs under plain Node, as npm run newsletter:draft does', () => {
  // Vitest resolves imports Node can't, so run the real command. Without a key it stops before any network call.
  const run = spawnSync(process.execPath, ['scripts/newsletter-draft.mjs', 'mcp-registry-and-gateway'], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH ?? '' },
  });
  expect(run.stderr).not.toContain('ERR_MODULE_NOT_FOUND');
  expect(run.stderr + run.stdout).toContain('Set RESEND_API_KEY and RESEND_SEGMENT_ID');
});
