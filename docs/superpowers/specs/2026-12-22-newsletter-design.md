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
