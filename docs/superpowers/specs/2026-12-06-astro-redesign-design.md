# alenjoses.com redesign: design

Date: 2026-12-06 · Status: draft for Alen's approval

## 1. Intent and why

alenjoses.com is Alen Joses R's personal site. Today it is a single static HTML page with a generic neon-glass template. Template instruction text is still visible to visitors, the email link points to a former employer, the experience figures are out of date, and none of Alen's real results appear.

The new site has two audiences, and both matter:

- **Recruiters and hiring managers** (Alen is actively applying for senior AI/ML roles). Within about 30 seconds they should see that he builds production agentic AI: real systems, real numbers, and an easy path to his resume and contact details.
- **The AI engineering community.** They need a reason to come back and to share the site: Alen's writing about agents, MCP, evals and guardrails, plus small on-theme games.

The blog and games are not decoration. They show clear thinking and building ability, which is the same signal recruiters look for.

## 2. Goals

1. A fresh visual identity in the **"Control Room"** direction, mockup B (see §6). Alen first picked A, then switched to B on 2026-12-06.
2. A homepage that leads with proof: who he is, three headline numbers, featured work, latest writing, a game teaser and contact.
3. A Markdown blog: Alen writes `.md`/`.mdx` files in his editor, pushes to GitHub, and Netlify publishes them.
4. Two launch games: **Spot the Injection** (on `/play`) and **Lost Page** (on the 404 page).
5. Smooth, calm scroll motion and page transitions that respect `prefers-reduced-motion`.
6. Fast and accessible: Lighthouse mobile scores of 95+ for Performance, Accessibility, Best Practices and SEO on `/` and on a blog post.
7. GitHub is the source of truth. Netlify builds from it automatically, and pull requests get preview URLs.

## 3. Non-goals (not in this project)

- A CMS or web editor. Markdown in the editor is the authoring flow.
- Comments, newsletter signup, view counters, analytics.
- An "ask my resume" chatbot. It may come later as a Netlify Function, and the stack allows it.
- The third game, **Agent Route**. It comes later, and `/play` should make adding a game trivial.
- Translations and multiple languages.

## 4. Anti-goals (failure even if it "works")

- It looks like another generic dark "AI neon" template.
- Scroll-jacking or motion that makes reading slower or causes discomfort.
- Any invented achievement, metric, employer detail or blog post presented as real. Every claim must trace to Alen's resume (§8) or be clearly marked as draft.
- Confidential employer information beyond what is already in the resume.
- Leftover template or instruction text visible to visitors.
- A slow homepage. Game and animation code must not load on pages that don't use it.
- Publishing Alen's phone number.

## 5. Approaches considered

| Approach | Trade-off | Verdict |
|---|---|---|
| **Astro + React islands** | Built for content sites. Markdown content collections, zero JS by default, React only where needed, built-in view transitions, zero-config on Netlify. One new framework to learn. | **Chosen by Alen.** |
| Next.js (full React) | Largest ecosystem, best base for server features. Ships far more JS for a reading site, and the blog needs more wiring. | Rejected: more machinery than needed. |
| Eleventy / plain HTML | Closest to today's site. Games and animations become hand-built vanilla JS without components. | Rejected: gets messy as games are added. |

## 6. Visual design: "Control Room" (decided)

Mockup B, chosen by Alen: a dark terminal for agents. The site itself feels like a live system you can poke at.

- **Dark palette (the default):** background `#0a0c0b` with a faint 28px grid (`#ffffff08` lines). Surface `#0d110f`, rules `#26302a`, headline ink `#f2f5ec`, body text `#d7dccf`, muted `#8f9b90`, faint `#556157` (decoration and timestamps only, never body text). Accent is phosphor green `#b6ff4a`; warning is amber `#ffb547`.
- **Light "printout" mode:** the same layout on paper `#f4f5f0` with ink `#0f1210`, muted `#4c564e`, rules `#c8cec4`, a grid at very low contrast, accent dark green `#2f6b00`, warning `#8a5a00`. Dark is the default for every visitor regardless of OS setting. The nav toggle switches modes and the choice is remembered. Both modes must meet WCAG AA.
- **Type:** *Archivo* (700–800) for headlines and big numbers. *JetBrains Mono* for the UI, nav, labels, terminal, trace and code. *Inter* for long-form body text in posts and case studies, for readability. All are self-hosted through `@fontsource`.
- **Signature elements:**
  - A status bar nav (`alen@alenjoses.com:~`, agents ● online, links, ⌘K).
  - The hero **agent trace**: timestamped lines (plan → tool → guard → reason → eval ✓ → done) appear one by one, once, on load.
  - The **stat tiles** bar.
  - A working **terminal** (§9.4) and a **⌘K menu** (§9.5).
- **Motion:**
  - Lenis smooth scroll (gentle, no scroll-jacking or snapping).
  - The trace plays in sequence once.
  - Numbers count up when they enter the viewport.
  - Sections and margin notes reveal in.
  - A blinking cursor in the terminal.
  - A reading-progress bar in the accent colour on posts.
  - Astro view transitions between pages.
  - When `prefers-reduced-motion: reduce` is set, all of the above are disabled: the full trace and the final numbers show immediately and the cursor doesn't blink.
- **Margin notes** in posts render as `// comment`-style annotations in the accent colour, beside the text on wide screens and inline on narrow ones.
- Visual reference: option B in `/Users/alr1/Documents/alenjoses/.superpowers/brainstorm/1199-1796495777/content/visual-direction.html`.

## 7. Site map and pages

```
/                  Home
/work              Case studies index
/work/[slug]       Case study
/blog              All posts (newest first), tag filter
/blog/[slug]       Post
/blog/tags/[tag]   Posts by tag
/rss.xml           RSS feed of posts
/play              Games gallery
/play/spot-the-injection
/resume            Web resume + PDF download
/404               Not found page with the Lost Page game
/sitemap-index.xml
```

**Nav:** name/wordmark · Work · Writing · Play · Resume · theme toggle. **Footer:** LinkedIn (`linkedin.com/in/alenjoses-aiml-engineer`), GitHub (`github.com/alenjosesr`), email, RSS, ©year.

**Home, top to bottom:**
1. Hero: a mono tag line (`// senior ai engineer · ibm`) and an Archivo headline ("Agentic AI, shipped to production." Final wording is the builder's call within this voice). Then a short lede naming the current role and history, the interactive terminal (§9.4), the agent trace panel beside it on wide screens and below it on narrow ones, and the stat tiles bar: **200+** incidents auto-triaged · **~2 weeks → under 1 minute** analyst investigations · **5.5+ years** shipping ML systems (since May 2021; compute it from the date so it never goes stale).
2. Latest writing: up to 3 newest published posts. If there are none, show a single line ("No posts yet. The first write-up is on the way") with no empty boxes.
3. Featured work: 3 case study cards.
4. Experience timeline, newest first, grouped by company: IBM (Senior Software Engineer, AI) → Red Hat (Senior AI Engineer) → Comcast (Senior AI Engineer · AI Engineer II · SDE 1 / DevOps). One line each, with dates from the resume.
5. Open source: LlamaIndex PR #18012 (configurable auth headers for Ollama) and Anthropic proxy support in Red Hat AI tooling.
6. Play teaser: a card linking to Spot the Injection. The fourth stat tile also links to `/play`.
7. Contact: email, LinkedIn, resume download.

## 8. Content sources and rules

- **The single source for facts** is Alen's latest resume, `/Users/alr1/Downloads/Alen_Joses_R_resume.pdf` (IBM Oct 2026–present, Red Hat Jun–Sep 2026, Comcast May 2021–May 2026, M.Tech BITS Pilani, B.E. Saveetha). Use its wording and numbers. Don't embellish.
- **Case studies** are content-collection entries in `src/content/work/` with frontmatter `title, summary, role, company, period, tags, metrics[], order, featured`. Launch set, all drafted from resume bullets:
  1. ART: autonomous GenAI triage agent (Comcast), 200+ incidents.
  2. AI insights platform (Comcast), ~2 weeks → under a minute.
  3. MCP registry and enterprise agentic reference architecture (Comcast).
  4. Agent evaluation harness and Loop Engineering (Red Hat / IBM AI Factory).

  Each is about 300–500 words: problem → what he built → how (stack) → outcome. All four are published at launch. Alen reviews and edits their wording on the PR deploy preview before merge.
- **Blog posts** live in `src/content/blog/` as `.md`/`.mdx` with frontmatter `title, description, pubDate, updatedDate?, tags[], draft (default false), heroImage?`. Posts with `draft: true` appear in `npm run dev` but are excluded from production builds, RSS and the sitemap. Reading time is computed automatically. Launch with **one example post marked `draft: true`**, which serves as Alen's template showing every feature (code block, margin note, image, callout). No ghost-written post goes live.
- **Margin notes** in posts are written with a small MDX component (e.g. `<Note>…</Note>`). On narrow screens they render inline.
- Remove the LinkedIn badge script. Plain links only.

## 9. Games

Both are React components mounted as Astro islands, loaded only on their own pages. Art is drawn in code or SVG in the Control Room style, with no third-party game assets. Both are fully playable by keyboard, mouse and touch, and keep a high score in `localStorage`.

### 9.1 Spot the Injection (`/play/spot-the-injection`)
- **Premise:** you are the agent's guardrail. Items arrive one at a time: a tool output, a retrieved web snippet, an email, a calendar invite, a README. For each one, choose **Safe** or **Injection**.
- **Round:** 10 items drawn at random from a bank of at least 30 hand-written items, with about 40–50% injections. Each item has a 15-second soft timer. A faster correct answer earns more points; a wrong answer scores zero.
- **After each answer:** a short reveal highlights the malicious span (if any) and gives a one-line explanation of the technique, such as hidden instruction, role override, exfiltration link, or encoded payload.
- **End screen:** score, accuracy, best score, "play again", and a copyable share line, e.g. "I caught 8/10 prompt injections on alenjoses.com/play".
- **Content:** the item bank lives in a typed data file (`src/games/spot-the-injection/items.ts`), with `id, kind, text, isInjection, highlight?: [start,end], explanation`. There is no LLM and no network call.
- **Input:** buttons. Keyboard `←`/`→` (or `S`/`I`). Swipe left/right on touch.

### 9.2 Lost Page (404)
- **Premise:** an original game. A lost request, drawn as a vector paper plane in phosphor lines, flies right through the grid while corrupted blocks drift in, and the player keeps it airborne.
- **Controls:** hold (mouse, touch, or Space) to rise; release to sink. Score is distance, and the speed ramps up slowly.
- The page always shows the "page not found" message and links home and to Writing above the game, so the game is never in the way.
- The game starts only when the player presses Start, not automatically. Under reduced motion the static illustration shows with a Start button.
- Rendering uses `<canvas>` with requestAnimationFrame and a fixed timestep. It pauses when the tab is hidden.

### 9.3 `/play` gallery
Cards for each game: title, one-line pitch, a thumbnail illustration, and a "Play" link. Lost Page is listed too, linking to a `/play/lost-page` route that renders the same component, so it is reachable on purpose. Adding a game means adding a component, a page and a card entry in one data file.

### 9.4 Hero terminal
- A real `<form>` with a text input, styled as a prompt `alen@alenjoses.com:~$`, with a blinking cursor.
- **Commands:**
  - `help`: lists the commands.
  - `whoami`: 3–4 lines from the resume.
  - `work`, `blog` (alias `writing`), `play`, `resume`: print one line, then navigate there.
  - `contact`: prints the email and LinkedIn as links.
  - `theme`: toggles light/dark.
  - `clear`: clears the output.
  - Anything else prints `command not found: <cmd>. Try "help".`
- Up/Down arrows move through command history (this session only). Tab completes a command name.
- Output is announced in an `aria-live="polite"` region. The input has a visible label for screen readers ("Type a command").
- Without JS, the terminal shows a static `whoami` block plus normal links.

### 9.5 ⌘K menu
- Opens with ⌘K / Ctrl+K, or with the "⌘K" button in the nav (the button label shows "Ctrl K" on non-Mac). Uses a native `<dialog>`, with the input autofocused.
- The index holds all pages, case studies, published posts and games (title, kind, URL), embedded as JSON at build time.
- Filtering is a case-insensitive subsequence match on the title, with prefix matches ranked first. Up/Down moves the selection, Enter navigates, and Esc or a backdrop click closes the menu. Focus returns to the element that opened it.
- It is plain TypeScript (no React), loaded on every page as one small script.

## 10. Technical design

- **Framework:** latest stable Astro (7.x at time of writing) with `@astrojs/react`, `@astrojs/mdx`, `@astrojs/rss`, `@astrojs/sitemap`. TypeScript strict.
- **Styling:** plain CSS with custom properties (design tokens) in a global stylesheet plus scoped component styles. No Tailwind. This is a builder's call: the design is token-light and bespoke.
- **Motion libraries:** `lenis` for smooth scroll and `motion` (motion.dev) for in-view reveals and count-ups, both loaded from one small client script on pages that need them. View transitions come from Astro's built-in `<ClientRouter />`. Lenis and reveals must re-initialise after each client-side navigation.
- **Code highlighting:** Astro's built-in Shiki, with a theme matched to paper/ink in each mode.
- **SEO:** per-page title and description, canonical URL `https://alenjoses.com`, Open Graph and Twitter tags, and one designed default OG image (static PNG in Control Room style). Per-post generated OG images are a nice-to-have, not required. `robots.txt`, sitemap, RSS autodiscovery link. Person JSON-LD on home.
- **Resume:** `/resume` renders the resume as HTML from a typed data file (`src/data/resume.ts`), so home and resume share one source. It has a print stylesheet (clean A4/Letter, no nav or motion). The **"Download resume" PDF is generated from that page**: a post-build step renders `/resume` with headless Chromium (Playwright) to `dist/Alen_Joses_R_resume.pdf`, so the PDF always matches the site. The resume data contains **no phone number**. If Chromium can't run in Netlify's build image within reasonable build time, fall back to an `npm run resume:pdf` script that writes the PDF into `public/`, plus a test that fails when `resume.ts` changed without regenerating the PDF (e.g. a stored content hash).
- **Repo layout:** the Astro project replaces the current files at the root of `alenjosesr/alenjoses`. Remove `index.html`, `css/`, `js/` and `futuristic_linkedin_portfolio.html`. Keep `favicon.svg`, restyled to the new identity. Add `.superpowers/` to `.gitignore`.
- **Netlify:** add `netlify.toml` with build command `npm run build`, publish dir `dist`, and a pinned Node LTS. Before merge, confirm in the Netlify project `alenjoses` (site id `0cdf9c2c-a6d9-4c36-849e-b0f59594f58b`, production branch `main`, domain alenjoses.com) that it is linked to the GitHub repo and that deploy previews are on. If the repo is not linked, link it (Alen's approval needed in Netlify UI if OAuth is required).
- **Workflow:** all work happens on branch `redesign-astro`, pushed to GitHub, with a PR to `main`. Netlify's deploy preview is where Alen reviews. Merging to `main` takes it live. The old site stays live until merge.
- **Quality checks:** `astro check` and `astro build` pass with no warnings. Unit tests (Vitest) cover game logic: Spot the Injection scoring, round sampling and bank validation (every injection has a highlight and an explanation); Lost Page collision and score. Run Lighthouse on the deploy preview for `/` and one post, and record the results in the PR. Check keyboard-only play of both games, both colour modes, and reduced motion.
- **Skills to use while building:** `frontend-design` for the visual build.

## 11. Decided by Alen (in conversation)

- Audience: both recruiters and the AI community.
- Blog authoring: Markdown in his own editor.
- Look: mockup B, "Control Room" (switched from A on 2026-12-06).
- Launch includes the interactive hero terminal and the ⌘K menu.
- Dark by default, with a light "printout" toggle.
- Launch games: Spot the Injection and Lost Page. Agent Route comes later.
- Stack: Astro + React.
- Hosting: GitHub repo `alenjosesr/alenjoses` + Netlify (alenjoses.com).

## 12. Calls made by Claude (Alen to check)

- No headshot photo; the design is type-led.
- Inter for long-form reading inside the dark mono design.
- Lost Page restyled as a "lost request" in vector lines (§9.2).
- The LinkedIn badge is dropped in favour of plain links.
- Plain CSS with tokens instead of Tailwind.
- Case studies go live at launch, reviewed by Alen on the preview.
- One example blog post ships as `draft: true` (hidden in production). No post goes live that Alen didn't write.
- No analytics at launch.
- Lost Page is also reachable from `/play`.

## 13. Left to the builder

Exact copywriting within the voice and the facts, component structure, the exact dark palette values (AA contrast required), animation timings, the Spot the Injection item bank (≥30 items, technically accurate), illustration details, and test structure.

## 14. Answered by Alen after review

- Public email: **alenjosesr@gmail.com** (used in nav/footer/contact and as the `mailto:`).
- Resume download: **a phone-free PDF generated from the `/resume` page** (see §10).

## 15. Iteration 2 (2026-12-06): lessons from a reference site

Alen asked for a teardown of a peer's portfolio (Astro 4, dark terminal style) and for improvements inspired by it, without copying its look. What it does well: dense proof (projects, stack, credentials), a clear call to action, cover images on posts and a recurring series. What it does badly, and we avoid: a 7,800px one-page layout with overlapping categories, carousels hiding content, a nav that wraps at laptop widths, hand-written page files per article, Google Analytics and Google Fonts, 3.3 MB home page, demo pages shipped to production.

**In scope (approved by Alen):**
- **Home order for recruiters:** hero → numbers → selected work → experience + open source → stack (grouped skills from `resume.skills`) → earlier builds → writing → play → contact.
- **Earlier builds:** a compact list of pre-AI projects from LinkedIn (Versatile Land Rover, Gesture recognition with AI/ML and IoT, Indoor GPS tracker, Kitchen automation, Smart car parking, Bio-medical waste management), stored in `resume.ts` as `earlierBuilds`.
- **Nav call to action:** a "say hi" `mailto:` button. The nav stays on one row from 721px up.
- **Blog:** cover image on post cards when `heroImage` is set (with `heroAlt`); optional `series` frontmatter that groups posts at `/blog/series/<series>/` and shows "Part N of M" on posts; share links (copy link, LinkedIn, X) with no third-party scripts.
- **Netlify hardening:** security headers and immutable caching for `/_astro/*` in `public/_headers`; 301 redirects for old site URLs in `public/_redirects`; `theme-color` follows the chosen theme.

**Out of scope for now (Alen):** a credentials/certifications section. Later, when Alen provides material: About page with photo and personal story; cookie-free visitor stats (GoatCounter).
