# Email newsletter — design

**Why:** readers who finish an article should be able to get the next one by email, and Alen should be able to send a good-looking email for each new article with one review step and no manual HTML.

## Goals
- Signup box at the end of every article, a slim strip on `/blog/`, a shareable `/subscribe/` page.
- Double opt-in: a confirm email first; only a clicked link makes someone a subscriber.
- `/newsletter/confirmed/` landing page after the link.
- `scripts/newsletter-draft.mjs <slug>` creates a Resend broadcast **draft** for an article. Alen reviews and sends it himself in Resend.
- Promotion (picked by Alen 2026-12-22: options 1, 2, 3): a strip under the featured post on the home page, a line in the home terminal greeting (`new: type subscribe to get articles by email`), and a one-line nudge halfway through articles of 6+ minutes that jumps to the signup box. Plus footer link, ⌘K item, `subscribe` terminal command, and a closing line in each LinkedIn post (write-article skill).

## Non-goals
- No popups, sticky bars, exit-intent boxes, slide-in cards (option 4 declined for now).
- No automatic sending. Nothing goes to subscribers without Alen pressing send.
- No own subscriber database; Resend holds the list.
- No open/click tracking (Resend's tracking stays off; the copy promises it).

## Constraints
- Resend free marketing plan: 1,000 contacts, unlimited broadcasts. Transactional (the confirm emails): 100/day, 3,000/month.
- Resend API: contacts `POST /contacts` (`email`, `unsubscribed`, `segments: [{id}]`), broadcasts `POST /broadcasts` with `segment_id` ("audiences" are now "segments"), no `send` = draft. Unsubscribe link placeholder `{{{RESEND_UNSUBSCRIBE_URL}}}`; Resend marks the contact unsubscribed itself. Resend has no built-in double opt-in, so we build it.
- Gmail's own "Unsubscribe" button needs `List-Unsubscribe` headers. Resend's docs don't confirm it adds them to broadcasts; we check the first real send ("Show original" in Gmail). The visible footer link works either way.
- No email address in URLs or logs. The confirm link carries the Resend contact id, a timestamp and an HMAC, not the email.
- Same function pattern as `netlify/functions/views.mts`: Netlify rate limit, bot filter, previews never touch the live list.
- CSP stays as is (`connect-src 'self'`, `form-action 'self'`): the form posts to our own function.
- API key only in Netlify env vars and a git-ignored `.env`. Site copy rules: no phone number, public email alenjosesr@gmail.com, short human copy, no "powered by Resend".
- Sender `Alen Joses R <newsletter@alenjoses.com>`, reply-to `info@alenjoses.com` (forwards to Gmail via Cloudflare Email Routing).
- Email uses the site's light "printout" palette (dark emails break in Gmail/Outlook); site boxes use the Control Room tokens.

## Approaches
1. **Resend + our two Netlify functions + draft script (picked).** Free to 1,000, API for drafts, list and unsubscribes handled by Resend; we only add double opt-in.
2. Buttondown: nicer built-in double opt-in, but its API needs the $9/month plan.
3. Cloudflare Email Sending: needs Workers Paid and a hand-built list and unsubscribe flow.

Alen picked Resend.

## Decided with Alen
- Mockups (box, states, strip, confirmed page, email) as shown on 2026-12-21; "powered by Resend" removed.
- Unsubscribe via Resend's link and Gmail's button; no own unsubscribe page.
- Human review: draft only; Alen sends.

## Left to the builder
- Exact copy within the mockups' meaning, kept short.
- Rate-limit numbers for subscribe (tighter than views because each call can send an email).

## Changed after review (2026-12-22)

A fresh review before the PR found ways to abuse the first version. The flow is now:

1. **Signup** (`POST /api/subscribe`, JSON or a plain form post) stores `{ email }` in Netlify Blobs under a random token (`<time>-<uuid>`) and emails a link to `/newsletter/confirm/?t=<token>`. Nothing is added to Resend yet, so junk signups can't fill the 1,000-contact limit.
2. **Limits:** one confirm email per address per hour (keyed by an HMAC of the address with `NEWSLETTER_SECRET`, never the address itself) and at most 80 confirm emails a day, under the free plan's 100. Past the cap the box says "Too many signups today. Try again tomorrow."
3. **Confirm** is a page with a button that POSTs the token to `/api/confirm`. Opening the link alone does nothing, so mail scanners that open every link can't subscribe anyone. Pressing it creates the contact (`unsubscribed: false`, in the segment) or, for a returning contact, resubscribes it and adds it to the segment, ignoring "already in the segment". The stored address is then replaced by a `{ done: true }` marker, so a second press still says "You're in" and an old link can't undo a later unsubscribe.
4. **Housekeeping:** each signup deletes links older than a week (with the addresses in them) and earlier days' counters.
5. **Trade-off:** someone already subscribed who signs up again gets another confirm email (at most one an hour). Pressing it just says "You're in". In return, signup never looks the address up in Resend.
6. Addresses are lowercased. The honeypot field is `hp`. A form post without the script redirects to `/subscribe/?sent=1` or `?failed=1`.

## Automatic sending (2026-12-22, after launch)

Alen asked for the newsletter to go out when an article reaches `main`, with a preview in the PR first. This replaces "Alen presses Send in Resend" for new articles.

- `netlify/functions/deploy-succeeded.mts` runs after every successful deploy. It compares `/newsletter/articles.json` (written by the build: published articles only) with what it already handled, in the `newsletter-articles` Blobs store.
- **Deploy preview:** each new article (in the preview, not on the live site) is emailed to `NEWSLETTER_PREVIEW_TO` only, with `RESEND_PREVIEW_API_KEY` (a send-only key), subject `[preview] …`, a note on top, links to the deploy preview, and no unsubscribe placeholder. It emails again only when the email changed.
- **Production:** only while `NEWSLETTER_AUTO_SEND` is `true`. While it's off (and on the very first run) every deploy just records the published articles as not to be sent, so turning it on never mails old articles and never swallows the next new one: changing a Netlify setting doesn't redeploy. After that each new article becomes a broadcast with `send: true`, once: it's claimed first with an `onlyIfNew` write. It reads the live site's list, so an article is only sent once readers can open it.
- Safety: more than 2 new articles in one deploy become drafts instead. `newsletter: false` in front matter skips an article. A Resend failure marks it `failed` and isn't retried on its own, since Resend may have sent it anyway. Branch deploys do nothing.
- Netlify settings: the list key, segment ID and secret exist only in Production; the preview key and address only in Deploy Previews. So a preview can't reach subscribers even with a bug.
- Not covered: renaming an article's slug makes it new again. The request body isn't trusted (context and deploy id come from Netlify's runtime), so a forged call can at most trigger what a deploy would.
