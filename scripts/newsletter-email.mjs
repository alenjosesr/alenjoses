// The email sent to subscribers for a new article. Light "printout" colours, table layout and
// inline styles, because that's what Gmail and Outlook render reliably.
import { FROM, MAIL, MAX_AUTO_SEND, REPLY_TO, SITE } from '../src/lib/newsletter.ts';

const MONO = "'JetBrains Mono',Menlo,Consolas,monospace";
const SANS = "Archivo,'Helvetica Neue',Arial,sans-serif";
const BODY = "Inter,-apple-system,'Segoe UI',Arial,sans-serif";
const UNSUBSCRIBE = '{{{RESEND_UNSUBSCRIBE_URL}}}';

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** What a preview email says above the article, so Alen knows what merging will do. */
export function previewNote({ pr, total }) {
  const from = pr ? `Preview from PR #${pr}.` : 'Preview from a deploy preview.';
  if (total > MAX_AUTO_SEND) return `${from} This PR adds ${total} new articles. Merging sends none of them: they wait as drafts in Resend.`;
  return `${from} Merging sends this to the newsletter list. Links open the deploy preview.`;
}

/**
 * @param {{ slug: string, title: string, description: string, tags: string[], minutes: number }} a
 * @param {{ base?: string, preview?: { pr: number | null, total: number } }} [options]
 *   base: where links and the cover point. preview: adds the note on top and leaves out the unsubscribe link.
 */
export function buildArticleEmail({ slug, title, description, tags, minutes }, { base = SITE, preview } = {}) {
  const url = `${base}/blog/${slug}/`;
  const meta = [`${minutes} min read`, tags.map((t) => `#${t}`).join(' ')].filter(Boolean).join(' · ');
  const unsubscribe = preview ? 'Unsubscribe (the link is added when it goes to the list)' : `<a href="${UNSUBSCRIBE}" style="color:${MAIL.small};">Unsubscribe</a>`;
  const html = `<!doctype html><html><body style="margin:0;background:${MAIL.bg};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${MAIL.bg};padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;border:1px solid ${MAIL.rule};background:${MAIL.bg};font-family:${MONO};color:${MAIL.text};">
${preview ? `<tr><td style="padding:12px 20px;background:#fff4c2;border-bottom:1px solid ${MAIL.rule};font-size:12px;line-height:1.5;color:${MAIL.ink};">${escape(previewNote(preview))}</td></tr>` : ''}
<tr><td style="padding:14px 20px;border-bottom:1px solid ${MAIL.rule};font-size:12px;color:${MAIL.small};">alenjoses.com / writing<span style="float:right;color:${MAIL.accent};">new post</span></td></tr>
<tr><td style="padding:20px 20px 0;"><a href="${url}"><img src="${base}/blog/${slug}.png" width="518" alt="${escape(title)}" style="display:block;width:100%;height:auto;border:1px solid ${MAIL.rule};"></a></td></tr>
<tr><td style="padding:18px 20px 24px;">
<h1 style="margin:0 0 10px;font-family:${SANS};font-weight:800;font-size:26px;line-height:1.15;letter-spacing:-0.02em;color:${MAIL.ink};">${escape(title)}</h1>
<p style="margin:0 0 18px;font-family:${BODY};font-size:16px;line-height:1.6;color:${MAIL.text};">${escape(description)}</p>
<a href="${url}" style="display:inline-block;background:${MAIL.accent};color:#ffffff;padding:11px 18px;font-size:14px;font-weight:500;text-decoration:none;">Read it &rarr;</a>
<p style="margin:18px 0 0;font-size:12px;color:${MAIL.small};">${escape(meta)}</p>
</td></tr>
<tr><td style="padding:14px 20px;border-top:1px dashed ${MAIL.rule};font-size:11px;line-height:1.6;color:${MAIL.small};">You get this because you subscribed at alenjoses.com. ${unsubscribe} &middot; Alen&nbsp;Joses&nbsp;R</td></tr>
</table></td></tr></table></body></html>`;
  const note = preview ? `${previewNote(preview)}\n\n` : '';
  const text = `${note}${title}\n\n${description}\n\nRead it: ${url}\n\n${meta}\n\n--\nYou get this because you subscribed at alenjoses.com.\nUnsubscribe: ${preview ? '(added when it goes to the list)' : UNSUBSCRIBE}\nAlen Joses R`;
  return { subject: preview ? `[preview] ${title}` : title, html, text };
}

const resend = (path, apiKey, body, fetchImpl) => fetchImpl(`https://api.resend.com${path}`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/** A Resend broadcast to the newsletter segment. It stays a draft unless `send` is true. */
export async function createBroadcast(article, { apiKey, segmentId, send = false, fetchImpl = fetch }) {
  const res = await resend('/broadcasts', apiKey, { segment_id: segmentId, from: FROM, reply_to: REPLY_TO, name: `article: ${article.slug}`, ...buildArticleEmail(article), ...(send ? { send: true } : {}) }, fetchImpl);
  if (!res.ok) throw new Error(`Resend answered ${res.status}`);
  return { id: (await res.json()).id };
}

/** One email to one address: used for preview emails, which only ever go to Alen. */
export async function sendEmail(to, { subject, html, text }, { apiKey, fetchImpl = fetch }) {
  const res = await resend('/emails', apiKey, { from: FROM, reply_to: REPLY_TO, to: [to], subject, html, text }, fetchImpl);
  if (!res.ok) throw new Error(`Resend answered ${res.status}`);
}
