import { getStore } from '@netlify/blobs';
import { expect, test, vi } from 'vitest';
import run from '../../netlify/functions/deploy-succeeded.mts';
import { useNewsletterEnv } from './newsletter-fakes';

useNewsletterEnv();

const DEPLOY = '6b298bac79a7418ab9e84443';
const PREVIEW_HOST = `${DEPLOY}--alenjoses.netlify.app`;
const ME = 'alen@example.com';
const post = (slug: string, extra: object = {}) => ({ slug, title: `Title ${slug}`, description: `About ${slug}.`, tags: ['mcp'], minutes: 5, newsletter: true, ...extra });
const OLD = [post('old-one'), post('old-two')];

type Sent = { path: string; body: any; auth: string | null };
const realFetch = globalThis.fetch;

/** Fakes the live site, the deploy preview and Resend. Blobs traffic goes through to the local server. */
function world({ live = OLD as object[], deploy = OLD as object[], resendStatus = 200 } = {}) {
  const sent: Sent[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    if (url.hostname === 'alenjoses.com') return Response.json(live);
    if (url.hostname === PREVIEW_HOST) return Response.json(deploy);
    if (url.hostname === 'api.resend.com') {
      sent.push({ path: url.pathname, body: JSON.parse(String(init.body)), auth: new Headers(init.headers).get('Authorization') });
      return Response.json({ id: `b_${sent.length}` }, { status: resendStatus });
    }
    return realFetch(input, init);
  }));
  return sent;
}

const store = () => getStore({ name: 'newsletter-articles', consistency: 'strong' });
const event = (context: string, body: object = { payload: { review_id: 14 } }) =>
  run(new Request('https://alenjoses.com/.netlify/functions/deploy-succeeded', { method: 'POST', body: JSON.stringify(body) }), { deploy: { context, id: DEPLOY } } as any);
const result = async (context: string, body?: object) => (await event(context, body)).json();

async function seeded(slugs = OLD.map((p) => p.slug)) {
  for (const slug of slugs) await store().setJSON(`sent/${slug}`, { status: 'existing' });
  await store().setJSON('seeded', { at: 'before' });
}

// --- production -------------------------------------------------------------------------------

test('while NEWSLETTER_AUTO_SEND is off, articles are only recorded, and never sent later', async () => {
  let sent = world({ live: [...OLD, post('while-off')] });
  expect(await result('production')).toEqual({ skipped: 'NEWSLETTER_AUTO_SEND is not "true"', marked: 3 });
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'yes');
  await result('production');
  expect(sent).toEqual([]);

  // Turned on later: nothing from before goes out, and the next new article does.
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'true');
  expect(await result('production')).toEqual({ sent: [] });
  sent = world({ live: [...OLD, post('while-off'), post('after')] });
  expect(await result('production')).toEqual({ sent: { after: 'sent' } });
  expect(sent).toHaveLength(1);
});

test('the first run ever records the published articles and emails nobody', async () => {
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'true');
  const sent = world();
  expect(await result('production')).toEqual({ skipped: 'first run: recorded the published articles', marked: 2 });
  expect(await result('production')).toEqual({ sent: [] });
  expect(sent).toEqual([]);
});

test('the article list is recorded even before the Resend settings are checked', async () => {
  vi.stubEnv('RESEND_API_KEY', '');
  const sent = world();
  expect((await result('production')).marked).toBe(2);
  expect(sent).toEqual([]);
});

test('a new article is sent to the list once, with the real unsubscribe link', async () => {
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'true');
  const sent = world({ live: [...OLD, post('new-one')] });
  await seeded();
  expect(await result('production')).toEqual({ sent: { 'new-one': 'sent' } });
  expect(sent).toHaveLength(1);
  expect(sent[0].path).toBe('/broadcasts');
  expect(sent[0].auth).toBe('Bearer re_test');
  expect(sent[0].body).toMatchObject({ segment_id: 'seg_1', send: true, subject: 'Title new-one', name: 'article: new-one' });
  expect(sent[0].body.html).toContain('{{{RESEND_UNSUBSCRIBE_URL}}}');
  expect(sent[0].body.html).toContain('https://alenjoses.com/blog/new-one/');
  expect(await store().get('sent/new-one', { type: 'json' })).toMatchObject({ status: 'sent', id: 'b_1' });

  // Later deploys (a UI change, an edit to the article) send nothing.
  expect(await result('production')).toEqual({ sent: [] });
  expect(sent).toHaveLength(1);
});

test('articles marked newsletter: false are never sent', async () => {
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'true');
  const sent = world({ live: [...OLD, post('quiet', { newsletter: false })] });
  await seeded();
  expect(await result('production')).toEqual({ sent: [] });
  expect(sent).toEqual([]);
});

test('more than two new articles in one deploy become drafts, and stay drafts', async () => {
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'true');
  const sent = world({ live: [...OLD, post('a'), post('b'), post('c')] });
  await seeded();
  const r = await result('production');
  expect(r.held).toEqual({ a: 'draft', b: 'draft', c: 'draft' });
  expect(sent).toHaveLength(3);
  for (const s of sent) expect(s.body.send).toBeUndefined();
  await result('production');
  expect(sent).toHaveLength(3);
});

// Two runs at the same instant rely on Netlify Blobs' atomic onlyIfNew write. The local test
// server doesn't lock, so that race can't be shown here; repeated runs are covered above.

test('when Resend fails the article is marked failed and not retried on its own', async () => {
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'true');
  const sent = world({ live: [...OLD, post('new-one')], resendStatus: 500 });
  await seeded();
  expect(await result('production')).toEqual({ sent: { 'new-one': 'failed: Resend answered 500' } });
  await result('production');
  expect(sent).toHaveLength(1);
  expect(await store().get('sent/new-one', { type: 'json' })).toMatchObject({ status: 'failed' });
});

test('production sends nothing when the live article list is broken', async () => {
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'true');
  const sent = world({ live: [{ slug: '../evil' }] });
  expect((await result('production')).error).toContain('could not read');
  expect(sent).toEqual([]);
});

test('production never uses the preview key and previews never use the list key', async () => {
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'true');
  vi.stubEnv('RESEND_PREVIEW_API_KEY', 're_preview');
  vi.stubEnv('NEWSLETTER_PREVIEW_TO', ME);
  const sent = world({ live: [...OLD, post('new-one')], deploy: [...OLD, post('new-one'), post('newer')] });
  await seeded();
  await result('production');
  await result('deploy-preview');
  expect(sent.map((s) => [s.path, s.auth])).toEqual([['/broadcasts', 'Bearer re_test'], ['/emails', 'Bearer re_preview']]);
});

// --- deploy previews --------------------------------------------------------------------------

function previewEnv() {
  vi.stubEnv('RESEND_PREVIEW_API_KEY', 're_preview');
  vi.stubEnv('NEWSLETTER_PREVIEW_TO', ME);
  // Previews don't have the list settings in Netlify.
  vi.stubEnv('RESEND_API_KEY', '');
  vi.stubEnv('RESEND_SEGMENT_ID', '');
}

test('a deploy preview with a new article emails only Alen, marked [preview]', async () => {
  previewEnv();
  const sent = world({ deploy: [...OLD, post('new-one')] });
  expect(await result('deploy-preview')).toEqual({ preview: { 'new-one': 'previewed' }, new: 1 });
  expect(sent).toHaveLength(1);
  const { path, body } = sent[0];
  expect(path).toBe('/emails');
  expect(body.to).toEqual([ME]);
  expect(body.subject).toBe('[preview] Title new-one');
  expect(body.html).toContain('Preview from PR #14. Merging sends this to the newsletter list.');
  expect(body.html).toContain(`https://${PREVIEW_HOST}/blog/new-one/`);
  expect(body.html).toContain(`src="https://${PREVIEW_HOST}/blog/new-one.png"`);
  expect(body.html).not.toContain('RESEND_UNSUBSCRIBE_URL');
  expect(body.text).not.toContain('RESEND_UNSUBSCRIBE_URL');
});

test('a deploy preview with no new article (a UI change) emails nobody', async () => {
  previewEnv();
  const sent = world();
  expect(await result('deploy-preview')).toEqual({ preview: {}, new: 0 });
  expect(sent).toEqual([]);
});

test('pushing again to the PR only emails again when the email changed', async () => {
  previewEnv();
  let sent = world({ deploy: [...OLD, post('new-one')] });
  await result('deploy-preview');
  expect(await result('deploy-preview')).toEqual({ preview: { 'new-one': 'unchanged' }, new: 1 });
  expect(sent).toHaveLength(1);
  sent = world({ deploy: [...OLD, post('new-one', { title: 'A better title' })] });
  expect(await result('deploy-preview')).toEqual({ preview: { 'new-one': 'previewed' }, new: 1 });
  expect(sent).toHaveLength(1);
});

test('a preview with more than two new articles warns that merging sends none', async () => {
  previewEnv();
  const sent = world({ deploy: [...OLD, post('a'), post('b'), post('c')] });
  await result('deploy-preview');
  expect(sent).toHaveLength(2);
  expect(sent[0].body.html).toContain('This PR adds 3 new articles. Merging sends none of them');
});

test('previews skip newsletter: false articles and work without a PR number', async () => {
  previewEnv();
  const sent = world({ deploy: [...OLD, post('quiet', { newsletter: false }), post('loud')] });
  await result('deploy-preview', { nonsense: true });
  expect(sent).toHaveLength(1);
  expect(sent[0].body.html).toContain('Preview from a deploy preview.');
});

test('a preview says which article list it could not read, and emails nobody', async () => {
  previewEnv();
  const sent = world({ live: { not: 'a list' } as any, deploy: [...OLD, post('new-one')] });
  expect(await result('deploy-preview')).toEqual({ error: 'could not read https://alenjoses.com/newsletter/articles.json' });
  expect(sent).toEqual([]);
});

test('previews do nothing when the preview settings are missing', async () => {
  vi.stubEnv('RESEND_PREVIEW_API_KEY', '');
  const sent = world({ deploy: [...OLD, post('new-one')] });
  expect(await result('deploy-preview')).toEqual({ skipped: 'preview emails are not set up' });
  expect(sent).toEqual([]);
});

test('branch deploys and other contexts do nothing', async () => {
  vi.stubEnv('NEWSLETTER_AUTO_SEND', 'true');
  previewEnv();
  const sent = world({ live: [...OLD, post('new-one')], deploy: [...OLD, post('new-one')] });
  expect((await result('branch-deploy')).skipped).toContain('branch-deploy');
  expect(sent).toEqual([]);
});

test('the preview address never shows up in the logs', async () => {
  previewEnv();
  world({ deploy: [...OLD, post('new-one')] });
  const logs: string[] = [];
  vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { logs.push(a.join(' ')); });
  await result('deploy-preview');
  expect(logs.join('\n')).toContain('previewed');
  expect(logs.join('\n')).not.toContain(ME);
});
