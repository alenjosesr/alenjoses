# Email newsletter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Readers subscribe by email (double opt-in) from articles, `/blog/` and `/subscribe/`; each new article becomes a Resend broadcast draft that Alen reviews and sends.

**Architecture:** Two Netlify functions (`subscribe`, `confirm`) talk to the Resend REST API with `fetch`; pure helpers (token, validation, confirm email) live in `src/lib/newsletter.ts`. One Astro component renders the signup form in three variants. A local Node script builds the article email and creates a broadcast draft.

**Tech Stack:** Astro 7, Netlify Functions (`.mts`), Resend REST API, Vitest, Playwright, Node 26 locally (type stripping lets `.mjs` import `.ts`).

**Spec:** `docs/superpowers/specs/2026-12-22-newsletter-design.md`

## Global Constraints
- Env vars: `RESEND_API_KEY`, `RESEND_SEGMENT_ID`, `NEWSLETTER_SECRET` (≥32 random chars). Never committed; `.env` git-ignored; `.env.example` committed with empty values.
- From: `Alen Joses R <newsletter@alenjoses.com>`. Reply-to: `info@alenjoses.com`. Site origin: `https://alenjoses.com`.
- No email address in any URL, query string, log line or error body. Functions never call `console.*` with request data.
- Non-production deploys (`context.deploy.context !== 'production'`) never call Resend; they answer as if it worked, with `preview: true`.
- Bot filter regex copied from `views.mts`: `/bot|crawl|spider|preview|headless|lighthouse|^$/i`.
- Copy: short, plain, no "powered by Resend", no phone number, no "!" in UI. Public email alenjosesr@gmail.com.
- Unsubscribe placeholder in broadcast HTML: `{{{RESEND_UNSUBSCRIBE_URL}}}`.
- The draft script never sets `send`; it only creates a draft.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. Someone subscribes twice, or after confirming → no error shown, no second contact, no confirm email if already subscribed (Task 2 test `already subscribed`).
2. Confirm link opened twice, tampered, or older than 7 days → twice is fine (still "You're in"); tampered/old goes to `/subscribe/?expired=1` with a clear note (Task 3 tests).
3. Resend down or key missing in production → box shows the error state, function returns 502 without leaking Resend's response (Task 2 test `resend fails`).
4. Bot or honeypot fill → 200 `{ok:true}` with no Resend call, so bots learn nothing (Task 2 test `honeypot`).
5. Article with quotes/`<`/`&` in title or description → email HTML is escaped (Task 6 test `escapes`).

---

### Task 1: Helpers and secrets hygiene

**Files:**
- Create: `src/lib/newsletter.ts`, `.env.example`
- Modify: `.gitignore` (add `.env` and `.env.*`, then `!.env.example`)
- Test: `tests/unit/newsletter.test.ts`

**Interfaces:**
- Produces:
  - `isEmail(value: unknown): value is string` — trimmed, ≤254 chars, one `@`, a dot in the domain, no spaces.
  - `signToken(contactId: string, secret: string, now = Date.now()): string` → `"<id>.<ts>.<hmac>"` (HMAC-SHA256 hex of `id.ts`, base64url ok).
  - `verifyToken(token: string, secret: string, now = Date.now(), maxAgeMs = 7 * 864e5): string | null` → contact id or null (timing-safe compare).
  - `confirmEmail(link: string): { subject: string; html: string; text: string }` — subject `Confirm your subscription`; light printout palette; one button "Confirm" linking `link`; line "If this wasn't you, ignore this email."
  - `SITE = 'https://alenjoses.com'`, `FROM`, `REPLY_TO`, `BOTS` constants.

- [ ] **Step 1: Write failing tests** — `isEmail` accepts `a@b.co`, rejects `''`, `'a@b'`, `'a b@c.com'`, 255-char address, non-string; `verifyToken(signToken('c1', s), s)` → `'c1'`; changed id/ts/hmac → null; wrong secret → null; `now` 8 days later → null; `confirmEmail(link).html` contains `link` and not `RESEND`; `.gitignore` test: `.gitignore` contains a line `.env`.
- [ ] **Step 2:** `npx vitest run tests/unit/newsletter.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement with `node:crypto` (`createHmac`, `timingSafeEqual`). Add `.gitignore` lines and `.env.example` with the three keys empty.
- [ ] **Step 4:** Tests PASS.
- [ ] **Step 5:** Commit `Newsletter helpers: email check, signed confirm token, confirm email`.

### Task 2: `subscribe` function

**Files:**
- Create: `netlify/functions/subscribe.mts`
- Test: `tests/unit/subscribe.test.ts`

**Interfaces:**
- Consumes: Task 1 helpers.
- Produces: `POST /api/subscribe` with JSON `{ email: string, website?: string }` (`website` is the honeypot) → `200 {ok:true[, preview:true]}` | `400 {error:'Check the address and try again.'}` | `502 {error:'That didn\'t work. Try again in a minute.'}` | `405`.
- Config: `path: '/api/subscribe'`, `method: ['POST']`, `rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ['ip', 'domain'] }`.

Flow (production): validate → `POST https://api.resend.com/contacts` `{email, unsubscribed: true, segments: [{id: RESEND_SEGMENT_ID}]}`. If the contact exists (check Resend's docs for the exact status/body and look it up by email: `GET /contacts/{email}`; pin what you find in the test's fake), use its id; if it is already `unsubscribed: false`, return ok with no email. Then `POST https://api.resend.com/emails` `{from: FROM, to: [email], reply_to: REPLY_TO, ...confirmEmail(\`${SITE}/api/confirm?t=${signToken(id, secret)}\`)}`. All requests `Authorization: Bearer ${RESEND_API_KEY}`.

- [ ] **Step 1: Failing tests** (call the default export with `new Request(...)` and a fake context `{ deploy: { context: 'production' }, params: {} }`; `vi.stubGlobal('fetch', vi.fn())`; `vi.stubEnv` for the three vars; spy all `console` methods):
  - `new subscriber` → 2 fetch calls: contacts body has `unsubscribed: true` and the segment id; emails body `to` = the address, html contains `/api/confirm?t=`, and that URL does not contain the address. Response 200 `{ok:true}`.
  - `invalid email` → 400, no fetch.
  - `honeypot` (`website: 'x'`) and `bot user-agent` → 200 `{ok:true}`, no fetch.
  - `preview deploy` (`deploy.context: 'deploy-preview'`) → 200 `{ok:true, preview:true}`, no fetch.
  - `already subscribed` → no emails call, 200.
  - `existing but unconfirmed` → confirm email sent again.
  - `resend fails` (contacts 500) and `missing key` → 502 with the fixed error text only.
  - `GET` → 405.
  - Every test: no `console` spy received the address.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `subscribe.mts` (no body logging; catch everything → 502).
- [ ] **Step 4:** PASS. Add `subscribe` + `confirm` paths to `tests/unit/netlify-config.test.ts` only if that test lists functions (otherwise skip).
- [ ] **Step 5:** Commit `Subscribe function: adds the reader to Resend unconfirmed and sends a confirm link`.

### Task 3: `confirm` function

**Files:**
- Create: `netlify/functions/confirm.mts`
- Test: `tests/unit/confirm.test.ts`

**Interfaces:**
- Consumes: `verifyToken`, `SITE`.
- Produces: `GET /api/confirm?t=<token>` → `303 Location: /newsletter/confirmed/` on success; `303 Location: /subscribe/?expired=1` on bad/expired token or Resend error. Preview deploys: valid token → redirect without calling Resend.
- Config: `path: '/api/confirm'`, `method: ['GET']`, `rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] }`.

Flow: verify → `PATCH https://api.resend.com/contacts/{id}` `{ unsubscribed: false }` (check the update-contact doc page for the exact path; pin in the fake).

- [ ] **Step 1: Failing tests:** `valid token` → one PATCH with `unsubscribed:false` to the id, 303 to confirmed; `clicked twice` → both 303 confirmed; `tampered`, `expired` (stub `Date.now`), `missing t` → 303 to `/subscribe/?expired=1`, no fetch; `resend fails` → 303 expired page; `preview` → no fetch.
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `Confirm function: the emailed link makes the reader a subscriber`.

### Task 4: Signup component and pages

**Files:**
- Create: `src/components/Subscribe.astro`, `src/pages/subscribe.astro`, `src/pages/newsletter/confirmed.astro`
- Modify: `src/layouts/PostLayout.astro` (box after `<ShareLinks url={url} title={title} />`, before the pager), `src/pages/blog/index.astro` (replace "Subscribe via RSS" sentence with `<Subscribe variant="strip" />`; RSS stays as a small link in the strip)
- Test: `tests/e2e/subscribe.spec.ts`

**Interfaces:**
- Produces: `<Subscribe variant="box" | "strip" | "page" />`. Root `form[data-subscribe]` with `data-state="idle|sending|done|error"`, `input[type=email][name=email][required]`, hidden honeypot `input[name=website][tabindex=-1][autocomplete=off]` inside a `.visually-hidden` wrapper with `aria-hidden="true"`, `button[type=submit]`, status `p[data-subscribe-msg][role=status][aria-live=polite]`.
- Behaviour: `fetch('/api/subscribe', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({email, website})})`. Sending: button text `sending_` and disabled. Done: replace the form fields with `✓ check your inbox` / `Click the link I sent to confirm.` Error: message from response `error` or fallback `That didn't work. Try again in a minute.`, form stays. Bind on `astro:page-load` like `Terminal.astro` (view transitions).
- Copy (box): label line `$ subscribe --to writing`, heading `Get the next article by email`, line `One email when I publish. No spam, no tracking. Leave with one click.`, small line `free · unsubscribe anytime`. Strip: `new posts by email` + field + `subscribe` + `· rss`. Page: same as box, larger, plus "What you'll get" with the 3 latest posts (`getPublishedPosts().slice(0,3)`), and when `?expired=1` a note `That link expired or didn't work. Enter your email again and I'll send a fresh one.` (read with a tiny inline script; page stays static).
- `/newsletter/confirmed/`: crumb `~/newsletter/confirmed`, h1 `You're in.`, line `The next article lands in your inbox the day it's published. Meanwhile, here's where to start:`, links to latest post and to `/blog/`. `noindex` via `Seo` if it supports it (check `Seo.astro`), otherwise a `<meta name="robots" content="noindex">` in the page.
- Styles: Control Room tokens only (`--surface`, `--rule`, `--accent`, `.btn`, `.mono`), works in both themes and at 375px.

- [ ] **Step 1: Failing e2e tests** (mock with `page.route('**/api/subscribe', ...)`, like `views.spec.ts`):
  - `article box: success` → fill, submit, request body has the email and empty website, box shows `check your inbox`.
  - `article box: server error` → 502 mock → shows the error text, field still there with the value.
  - `browser blocks an invalid address` → `not-an-email` submit → no request made.
  - `blog strip subscribes` on `/blog/`; RSS link still present.
  - `/subscribe/ lists three latest posts`; `/subscribe/?expired=1` shows the expired note.
  - `/newsletter/confirmed/` shows `You're in.` and has `noindex`.
  - `no email in the URL` after submitting (page URL unchanged).
  - Add `/subscribe/` and `/newsletter/confirmed/` to `tests/e2e/routes.ts` so a11y/responsive/csp specs cover them.
- [ ] **Step 2:** `npx playwright test tests/e2e/subscribe.spec.ts` → FAIL.
- [ ] **Step 3:** Build component and pages.
- [ ] **Step 4:** Spec PASS; `npx playwright test tests/e2e/a11y.spec.ts tests/e2e/responsive.spec.ts tests/e2e/csp.spec.ts` PASS.
- [ ] **Step 5:** Commit `Signup box at the end of articles, on /blog/ and /subscribe/, and the confirmed page`.

### Task 5: Promotion links

**Files:**
- Modify: `src/pages/index.astro` (`<Subscribe variant="strip" />` right under the featured post card), `src/components/Terminal.astro` (greeting gets a line after the help hint: `new: type <code>subscribe</code> to get articles by email`, tone accent), `src/layouts/PostLayout.astro` (box gets `id="subscribe"`; root gets `data-minutes={minutes}`; inline script: when minutes ≥ 6 and `.prose` has ≥ 2 `h2`, insert `<p class="nudge"><a href="#subscribe">Enjoying this? Get the next one by email ↓</a></p>` before the `h2` nearest the middle of the article, once, on `astro:page-load`; styled like a callout: left accent rule, mono, small)
- Modify: `src/components/Footer.astro` (`<li><a href="/subscribe/">newsletter</a></li>` before rss), `src/components/CommandMenu.astro` (`{ title: 'Subscribe by email', kind: 'page', url: '/subscribe/' }` after Resume), `src/lib/terminal.ts` (`subscribe` in `COMMANDS`, `ROUTES.subscribe = ['/subscribe/', 'opening ./subscribe …']`, help line `  subscribe new articles by email`)
- Test: `tests/unit/terminal.test.ts`, `tests/e2e/subscribe.spec.ts`

- [ ] **Step 1: Failing tests:** e2e `home page has the strip under the featured post`, `home terminal greeting mentions subscribe`, `long article shows one nudge linking to #subscribe` (use the longest post in `tests/e2e/posts.ts`), `short article has no nudge` (find or note one under 6 min; skip with reason if none); unit `runCommand('subscribe')` → `navigate: '/subscribe/'`, `help` lists `subscribe`; e2e `footer has a newsletter link to /subscribe/`, `⌘K finds Subscribe by email` (follow `terminal-cmdk.spec.ts`).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `Newsletter on the home page, mid-article nudge, footer, ⌘K and the terminal`.

### Task 6: Article email and draft script

**Files:**
- Create: `scripts/newsletter-email.mjs`, `scripts/newsletter-draft.mjs`
- Modify: `package.json` (devDependency `yaml`; script `"newsletter:draft": "node --env-file-if-exists=.env scripts/newsletter-draft.mjs"`)
- Test: `tests/unit/newsletter-draft.test.ts`

**Interfaces:**
- `buildArticleEmail({ slug, title, description, tags, minutes }): { subject: string; html: string; text: string }` in `newsletter-email.mjs`. Subject = title. HTML: table layout, inline styles, light palette (`#f4f5f0` bg, `#c8cec4` rules, `#0f1210` title, `#1d231f` body, `#2f6b00` button, `#5f6a62` small), header `alenjoses.com / writing` + `new post`, `<img src="https://alenjoses.com/blog/<slug>.png" width="520" alt="<title>">`, title, description, button `Read it →` to `https://alenjoses.com/blog/<slug>/`, line `<minutes> min read · #tag #tag`, footer `You get this because you subscribed at alenjoses.com. <a href="{{{RESEND_UNSUBSCRIBE_URL}}}">Unsubscribe</a> · Alen Joses R`. Text version has the same parts and the unsubscribe placeholder.
- `readArticle(slug, root = process.cwd()): { slug, title, description, tags, minutes }` and `createDraft(article, { apiKey, segmentId, fetchImpl = fetch }): Promise<{ id: string }>` exported from `newsletter-draft.mjs`; CLI runs only when the file is the entry point (`import.meta.url === pathToFileURL(process.argv[1]).href`).
- `readArticle`: finds `src/content/blog/<slug>.mdx|.md`, parses frontmatter with `yaml`, `minutes` via `readingTime` from `src/lib/posts.ts`; throws `No article called <slug>` / `Missing cover: public/blog/<slug>.png` / `<slug> is still a draft`.
- `createDraft`: `POST https://api.resend.com/broadcasts` `{ segment_id, from: FROM, reply_to: REPLY_TO, subject, html, text, name: \`article: <slug>\` }` — no `send`. CLI prints `Draft ready: https://resend.com/broadcasts/<id>` and reminds `Review it in Resend and press send yourself.` Exits 1 with a clear message if `RESEND_API_KEY`/`RESEND_SEGMENT_ID` missing or the article URL isn't live (`HEAD https://alenjoses.com/blog/<slug>/` not 200).

- [ ] **Step 1: Failing tests:** `builds email` (image URL absolute on alenjoses.com, Read link, unsubscribe placeholder in html and text, no `<script>`); `escapes` (title `A <b> & "c"` → `&lt;b&gt; &amp; &quot;c&quot;`); `reads a real article` (`mcp-registry-and-gateway` → title/description match frontmatter, minutes > 0); `unknown slug` / `draft article` throw; `createDraft` with fake fetch → one POST, body has `segment_id`, no `send` key, returns id; non-2xx → throws with status only.
- [ ] **Step 2:** FAIL. **Step 3:** `npm i -D yaml`, implement. **Step 4:** PASS.
- [ ] **Step 5:** Commit `Draft script: turns an article into a Resend broadcast draft for review`.

### Task 7: Skill step, full checks, preview, PR

**Files:**
- Modify (outside repo, not committed): `~/.claude/skills/write-article/SKILL.md` step 7 — after "After merging, confirm…" add: run `npm run newsletter:draft -- <slug>` in the repo, share the Resend draft link, and say "The newsletter draft is ready to review in Resend. I won't send it; press send when you're happy." Never send without Alen's yes. `references/linkedin.md`: end each post with `Get the next one by email: alenjoses.com/subscribe`.

- [ ] **Step 1:** `npm run check` → 0 errors.
- [ ] **Step 2:** `npm test` → all pass.
- [ ] **Step 3:** `npm run test:e2e` → all pass.
- [ ] **Step 4:** Local preview (`npm run build && npm run preview`), screenshots: article box dark + light, phone width, states (mocked), `/blog/` strip, `/subscribe/`, `/newsletter/confirmed/`, and the article email HTML rendered from `buildArticleEmail` for the newest article. Send to Alen.
- [ ] **Step 5:** Edit the skill files. Push branch `newsletter`, open PR (body ends with the Claude Code line). Merge only on Alen's yes.

**Alen's part (after the preview):** create Resend account, add domain `alenjoses.com`, add Resend's DNS records in Cloudflare (Claude checks them), create a segment "Newsletter", turn tracking off, create an API key; put `RESEND_API_KEY`, `RESEND_SEGMENT_ID`, `NEWSLETTER_SECRET` in `.env` and Netlify env vars. Add a Cloudflare Email Routing rule `newsletter@` → Gmail so mail to the sender address is not lost. After the first real broadcast, check Gmail "Show original" for `List-Unsubscribe`.

---

**Ruling after the final review (2026-12-22):** Tasks 1 to 3 were reworked as described in the spec's "Changed after review" section: random confirm token plus Netlify Blobs instead of a signed contact id, contact created only on confirm, a per-address cooldown and a daily cap, and a POST-only confirm behind a button on `/newsletter/confirm/`. Review Focus item 1 changes to: a repeat signup gets at most one confirm email an hour and never a second contact. The write-article skill now says Claude never sends or schedules a newsletter.
