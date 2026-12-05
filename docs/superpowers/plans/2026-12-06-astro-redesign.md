# alenjoses.com Astro Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single-page HTML site at alenjoses.com with an Astro + React site in the "Control Room" style (spec §6), with case studies, a Markdown blog, a web/PDF resume and two games, deployed by Netlify from GitHub.

**Architecture:** A static Astro site with content collections (`blog`, `work`) and one typed resume data file feeding home, `/resume` and the generated PDF. Pages ship zero JS except one shared motion script (Lenis + motion.dev), the small terminal and ⌘K scripts, and React islands on game pages. Netlify builds from the `alenjosesr/alenjoses` repo. Work happens on branch `redesign-astro`, with a deploy preview per PR.

**Tech Stack:** Astro 7.x, @astrojs/react, @astrojs/mdx, @astrojs/rss, @astrojs/sitemap, React 19, TypeScript strict, lenis, motion, @fontsource (Archivo, JetBrains Mono, Inter), Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-06-astro-redesign-design.md`. Read it before any task. Section numbers below (§n) refer to it.

## Global Constraints

- **Design switched to "Control Room" (spec §6) on 2026-12-06, after Task 0's first commit.** Wherever a task below says "Field Notes", "serif", "paper/ink" or "notebook", read it as the Control Room equivalent: Archivo headline, mono labels, theme tokens and grid background. Task 11 (terminal + ⌘K) runs after Task 8 and before Task 9.

- Site URL: `https://alenjoses.com`. Repo: `alenjosesr/alenjoses` (remote `git@github.com:alenjosesr/alenjoses.git`). Branch: `redesign-astro`. Netlify site id `0cdf9c2c-a6d9-4c36-849e-b0f59594f58b`, production branch `main`.
- Palette, dark (the default for everyone): bg `#0a0c0b` + 28px grid `#ffffff08`, surface `#0d110f`, rule `#26302a`, headline `#f2f5ec`, text `#d7dccf`, muted `#8f9b90`, faint `#556157` (decoration only), accent `#b6ff4a`, warn `#ffb547`. Light "printout": paper `#f4f5f0`, ink `#0f1210`, muted `#4c564e`, rule `#c8cec4`, accent `#2f6b00`, warn `#8a5a00`. WCAG AA in both modes.
- Fonts: Archivo 700/800 (headlines, big numbers), JetBrains Mono (UI, nav, labels, terminal, trace, code), Inter (long-form body in posts and case studies), self-hosted via `@fontsource`. No Google Fonts requests.
- Public email: `alenjosesr@gmail.com`. LinkedIn: `https://www.linkedin.com/in/alenjoses-aiml-engineer/`. GitHub: `https://github.com/alenjosesr`.
- **No phone number anywhere** in source, HTML or PDF.
- Facts come only from the resume (§8). No invented metrics, employers, posts or dates.
- Headline numbers: `200+` incidents auto-triaged · `~2 weeks → under 1 minute` analyst investigations · `5.5+` years (computed from May 2021).
- Every animation is disabled under `prefers-reduced-motion: reduce`. No scroll-jacking or snapping.
- Content must be visible if JS fails. Reveal styles apply only under `html.js`.
- Game and motion JS must not load on pages that don't use it.
- Lighthouse mobile ≥ 95 on Performance, Accessibility, Best Practices and SEO for `/` and one blog post.
- Plain CSS with custom properties. No Tailwind. No analytics. No LinkedIn badge script.
- Use the `frontend-design` skill for visual work in Tasks 1, 4, 5, 6 and 7. Visual reference: option B in `/Users/alr1/Documents/alenjoses/.superpowers/brainstorm/1199-1796495777/content/visual-direction.html`.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Client-side navigation (view transitions):** after Home → Blog post → Home → Play, reveals still trigger, count-ups run once, there is exactly one Lenis instance, and the game island mounts. Pinned by e2e `navigation keeps motion and islands working` (Task 4).
2. **JS disabled or the motion script fails:** every `.reveal` element is fully visible, with no content stuck at opacity 0. Pinned by e2e `content visible with JS disabled` (Task 4).
3. **Zero published posts in production:** the home "Latest writing" section shows the single fallback line, `/blog` shows an empty state, and `/rss.xml` is valid with zero items. Pinned by unit `getPublishedPosts excludes drafts in production` and e2e `home shows writing fallback when no posts` (Task 3).
4. **Narrow phones (360px wide):** no horizontal page scroll on any route, margin notes render inline, and both games are playable by touch. Pinned by e2e `no horizontal overflow at 360px` (Task 9).
5. **`localStorage` unavailable (Safari private mode, blocked storage):** games still play, and best score just isn't saved. Pinned by unit `bestScore store tolerates throwing storage` (Task 6).

---

## File Structure

```
astro.config.mjs            site, integrations (react, mdx, sitemap), shiki themes
netlify.toml                build cmd, publish dir, Node version
package.json                scripts: dev, build, preview, check, test, test:e2e
vitest.config.ts            unit tests (tests/unit)
playwright.config.ts        e2e against `astro preview` (tests/e2e)
public/                     favicon.svg, og-default.png, robots.txt
src/
  content.config.ts         blog + work collections (schemas)
  content/blog/             *.md / *.mdx posts
  content/work/             4 case studies (*.md)
  data/resume.ts            Resume type + data (single source of facts)
  data/games.ts             gallery entries
  lib/dates.ts              yearsSince, formatDate
  lib/posts.ts              readingTime, isPublished, getPublishedPosts, sortByDate
  lib/theme.ts              resolveTheme
  lib/storage.ts            safe localStorage get/set
  scripts/motion.ts         Lenis, reveals, count-ups, reading progress
  styles/tokens.css         palette, type scale, spacing (light + dark)
  styles/global.css         base, typography, prose, reveal classes
  layouts/BaseLayout.astro  head/SEO, nav, footer, theme bootstrap, ClientRouter
  layouts/PostLayout.astro  post page chrome + progress hairline
  components/               Nav, Footer, ThemeToggle, Seo, NumberStrip, PostList,
                            WorkCard, Timeline, Note (MDX), Callout (MDX), PlayCard
  pages/                    index, work/index, work/[slug], blog/index, blog/[slug],
                            blog/tags/[tag], rss.xml.ts, play/index,
                            play/spot-the-injection, play/lost-page, resume, 404
  games/spot-the-injection/ items.ts, game.ts, SpotTheInjection.tsx
  games/lost-page/          physics.ts, LostPage.tsx
scripts/resume-pdf.mjs      post-build: render /resume → dist/Alen_Joses_R_resume.pdf
tests/unit/                 *.test.ts
tests/e2e/                  *.spec.ts
```

---

### Task 0: Branch, scaffold, deploy config, design tokens, base layout

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `netlify.toml`, `vitest.config.ts`, `playwright.config.ts`, `src/styles/tokens.css`, `src/styles/global.css`, `src/lib/theme.ts`, `src/layouts/BaseLayout.astro`, `src/components/{Nav,Footer,ThemeToggle}.astro`, `src/pages/index.astro` (stub), `tests/unit/theme.test.ts`
- Modify: `.gitignore` (add `node_modules/`, `dist/`, `.astro/`, `.superpowers/`, `test-results/`, `playwright-report/`), `favicon.svg` → `public/favicon.svg` (restyle: "AJ" in Instrument Serif-like glyphs, ink on paper, accent dot)
- Delete: `index.html`, `css/`, `js/`, `futuristic_linkedin_portfolio.html`

**Interfaces:**
- Produces: `resolveTheme(stored: string | null): 'light' | 'dark'` (dark unless `'light'` is stored). `BaseLayout` props `{ title: string; description: string; ogImage?: string; type?: 'website' | 'article' }`. CSS tokens `--bg --surface --grid --rule --ink --text --muted --faint --accent --accent-ink --warn --font-display --font-body --font-mono`. `<html>` gets `data-theme` and the class `js` (set by an inline head script).

- [ ] **Step 1:** `git checkout -b redesign-astro`, then commit the spec and this plan: `git add docs && git commit -m "docs: redesign spec and plan"`.
- [ ] **Step 2:** Remove the old files, `npm init -y`, install `astro @astrojs/react @astrojs/mdx @astrojs/rss @astrojs/sitemap react react-dom lenis motion @fontsource/instrument-serif @fontsource/inter @fontsource/jetbrains-mono` and dev deps `typescript @astrojs/check vitest @playwright/test @types/react @types/react-dom`. Scripts: `dev: astro dev`, `build: astro build && node scripts/resume-pdf.mjs` (the script is added in Task 8; until then `build: astro build`), `preview: astro preview`, `check: astro check`, `test: vitest run`, `test:e2e: playwright test`.
- [ ] **Step 3:** `astro.config.mjs`: `site: 'https://alenjoses.com'`, integrations react/mdx/sitemap, Shiki dual themes (light `github-light`, dark `github-dark-dimmed`, or closer paper/ink themes if available). `netlify.toml`: `[build] command = "npm run build"`, `publish = "dist"`, `[build.environment] NODE_VERSION = "22"`. Playwright `webServer: { command: 'npm run build && npm run preview -- --port 4321', port: 4321 }`.
- [ ] **Step 4: Write the failing test** `tests/unit/theme.test.ts`:
  ```ts
  expect(resolveTheme('dark', false)).toBe('dark');
  expect(resolveTheme('light', true)).toBe('light');
  expect(resolveTheme(null, true)).toBe('dark');
  expect(resolveTheme('garbage', false)).toBe('light');
  ```
- [ ] **Step 5:** `npm test`. Expected: FAIL (module not found).
- [ ] **Step 6:** Implement `resolveTheme` in `src/lib/theme.ts`. Build tokens and global CSS from the Global Constraints palette and fonts. `BaseLayout` has an inline `<head>` script that sets `html.js` and `data-theme` before paint (stored key: `theme`) to avoid a flash, plus Astro `<ClientRouter />`, Nav (wordmark "Alen Joses R" · Work · Writing · Play · Resume · ThemeToggle) and Footer (LinkedIn, GitHub, email, RSS, ©year). ThemeToggle is a `<button aria-pressed>` with a small inline script that persists the choice and survives view transitions.
- [ ] **Step 7:** `npm test && npm run check && npm run build`. Expected: all pass, `dist/index.html` exists.
- [ ] **Step 8:** Commit `feat: scaffold Astro site with Field Notes tokens and base layout`.

### Task 1: Resume data, `/resume` page, years helper

**Files:**
- Create: `src/data/resume.ts`, `src/lib/dates.ts`, `src/pages/resume.astro`, `tests/unit/resume.test.ts`, `tests/unit/dates.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Role = { title: string; company: 'IBM' | 'Red Hat' | 'Comcast'; location: string; start: string /*YYYY-MM*/; end: string | null; note?: string; bullets: { label: string; text: string }[] };
  type Resume = { name: string; headline: string; location: string; email: string; linkedin: string; github: string; summary: string; skills: { group: string; items: string[] }[]; roles: Role[]; openSource: string[]; education: { degree: string; school: string; period: string }[]; languages: string[] };
  export const resume: Resume;
  export const careerStart = '2021-05';
  yearsSince(start: string, now: Date): number   // floor to nearest 0.5
  formatDate(d: Date): string                    // "Nov 2026"
  ```

- [ ] **Step 1: Write failing tests:**
  - `dates.test.ts`: `yearsSince('2021-05', new Date('2026-12-06'))` → `5.5`; `yearsSince('2021-05', new Date('2027-05-02'))` → `6`; `formatDate(new Date('2026-11-03'))` → `'Nov 2026'`.
  - `resume.test.ts`: `resume.email === 'alenjosesr@gmail.com'`; `JSON.stringify(resume)` does not match `/\+?\d[\d\s-]{8,}\d/` (no phone); `resume.roles.map(r => r.company)` equals `['IBM','Red Hat','Comcast','Comcast','Comcast']`; the first role has `end === null`.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Fill `resume.ts` verbatim from `/Users/alr1/Downloads/Alen_Joses_R_resume.pdf`: all 5 roles with their bullets, skills groups, open source, education and languages. Leave out the phone number. Implement `dates.ts`.
- [ ] **Step 4:** Build `/resume`: Field Notes layout (serif name, mono section labels, ruled sections), a "Download PDF" link to `/Alen_Joses_R_resume.pdf`, and an `@media print` stylesheet that hides nav, footer, toggle and motion and uses A4 margins of 14mm on a white background.
- [ ] **Step 5:** `npm test && npm run build`. Expected: PASS; `dist/resume/index.html` contains "Senior Software Engineer, AI" and not "9894".
- [ ] **Step 6:** Commit `feat: resume data and /resume page`.

### Task 2: Case studies (`work` collection) and pages

**Files:**
- Create: `src/content.config.ts` (work collection here; blog added in Task 3), `src/content/work/{art-triage-agent,ai-insights-platform,mcp-registry-reference-architecture,agent-evals-loop-engineering}.md`, `src/components/WorkCard.astro`, `src/pages/work/index.astro`, `src/pages/work/[slug].astro`, `tests/e2e/work.spec.ts`

**Interfaces:**
- Produces: work schema `{ title: string; summary: string; role: string; company: string; period: string; tags: string[]; metrics: { value: string; label: string }[]; order: number; featured: boolean }`. `WorkCard` props `{ entry: CollectionEntry<'work'> }`.

- [ ] **Step 1: Write failing e2e** `work.spec.ts`: `/work` lists 4 cards in `order`; `/work/art-triage-agent` has an h1 containing "triage" and a metric "200+"; `/work/ai-insights-platform` shows "under a minute".
- [ ] **Step 2:** `npm run test:e2e -- work`. Expected: FAIL.
- [ ] **Step 3:** Write the four case studies (300–500 words each, problem → what he built → how → outcome) using only resume facts (§8). Featured: the first three. Build the pages: a case study has a serif title, a mono meta row (company · role · period), a metrics strip and prose. The prose styles are shared with blog posts and live in `global.css` as `.prose`.
- [ ] **Step 4:** `npm run test:e2e -- work`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: case studies collection and work pages`.

### Task 3: Blog: collection, helpers, pages, RSS, MDX components

**Files:**
- Create: `src/lib/posts.ts`, `src/content/blog/field-notes-template.mdx` (`draft: true`), `src/components/{PostList,Note,Callout}.astro`, `src/layouts/PostLayout.astro`, `src/pages/blog/index.astro`, `src/pages/blog/[slug].astro`, `src/pages/blog/tags/[tag].astro`, `src/pages/rss.xml.ts`, `tests/unit/posts.test.ts`, `tests/e2e/blog.spec.ts`
- Modify: `src/content.config.ts` (add blog)

**Interfaces:**
- Consumes: `formatDate` (Task 1).
- Produces: blog schema `{ title: string; description: string; pubDate: Date; updatedDate?: Date; tags: string[] (default []); draft: boolean (default false); heroImage?: string }`.
  ```ts
  readingTime(markdown: string): number             // ceil(words / 220), min 1
  isPublished(data: { draft: boolean }, isProd: boolean): boolean
  sortByDate<T extends { data: { pubDate: Date } }>(posts: T[]): T[]   // newest first
  getPublishedPosts(): Promise<CollectionEntry<'blog'>[]>   // uses import.meta.env.PROD
  ```
  `<Note>` (margin note: floats in the right margin at viewport ≥ 1100px, renders inline below that) and `<Callout>` are usable in MDX.

- [ ] **Step 1: Write failing tests** `posts.test.ts`: `readingTime('word '.repeat(440))` → `2`; `readingTime('')` → `1`; `isPublished({draft:true}, true)` → `false`; `isPublished({draft:true}, false)` → `true`; `isPublished({draft:false}, true)` → `true`; `sortByDate` orders 2026-11 before 2026-09. Name the drafts test `getPublishedPosts excludes drafts in production` (it tests `isPublished` with `isProd=true`).
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `posts.ts` and the pages. `/blog` shows a list (serif title, mono date · reading time, description), a tag filter row, and the empty state "No posts yet. The first write-up is on the way." when there are no posts. The post page uses `PostLayout`: title, meta, prose, tags, prev/next, and a reading-progress hairline (`<div class="progress" data-progress>`, driven in Task 4). RSS uses `@astrojs/rss` with only published posts. The template post demonstrates a code block, `<Note>`, `<Callout>` and an image, and explains the frontmatter fields to Alen.
- [ ] **Step 4: Write e2e** `blog.spec.ts`: on the production preview `/blog` shows the empty-state text, `/blog/field-notes-template` returns 404, `/rss.xml` returns 200 and parses as XML with 0 `<item>`; `home shows writing fallback when no posts` (home contains "No posts yet. The first write-up is on the way"; this passes once Task 4's home exists, so mark it `test.fixme` until then).
- [ ] **Step 5:** `npm test && npm run test:e2e -- blog`. Expected: PASS (except the fixme).
- [ ] **Step 6:** Commit `feat: markdown blog with drafts, tags, RSS and MDX notes`.

### Task 4: Motion system and Home page

**Files:**
- Create: `src/scripts/motion.ts`, `src/components/{NumberStrip,Timeline,PlayCard}.astro`, `tests/unit/motion.test.ts`, `tests/e2e/home.spec.ts`
- Modify: `src/pages/index.astro`, `src/layouts/BaseLayout.astro` (load the motion script on all non-game pages), `tests/e2e/blog.spec.ts` (un-fixme)

**Interfaces:**
- Consumes: `resume`, `yearsSince`, `careerStart`, `getPublishedPosts`, `getCollection('work')`.
- Produces:
  ```ts
  parseCountValue(text: string): { prefix: string; value: number; decimals: number; suffix: string } | null  // "200+"→{'',200,0,'+'}; "5.5+"→{'',5.5,1,'+'}; "~2 weeks"→null
  initMotion(): () => void   // returns cleanup; idempotent
  ```
  Markup hooks: `.reveal` (fade/rise in), `[data-count]` (count-up), `[data-split]` (headline words rise), `[data-progress]` (reading progress).

- [ ] **Step 1: Write failing unit tests** `motion.test.ts` for the three `parseCountValue` cases above.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `motion.ts`. If `matchMedia('(prefers-reduced-motion: reduce)')` matches, add `.is-visible` to all reveals and return. Otherwise start Lenis (lerp ≈ 0.1, `smoothWheel: true`, no snapping) and use motion's `inView` for reveals and count-ups. Call `initMotion` on `astro:page-load` and call the previous cleanup on `astro:before-swap`, so there's never more than one Lenis. CSS: `.reveal` hidden state applies only under `html.js:not(.reduced)`.
- [ ] **Step 4:** Build the Home page per §7 (hero with `[data-split]` headline and NumberStrip, Latest writing (3 or the fallback line), Featured work (3 WorkCards), Timeline, Open source, PlayCard → Spot the Injection, Contact). Use the `frontend-design` skill and match mockup A.
- [ ] **Step 5: Write e2e** `home.spec.ts`:
  - `home shows real facts`: contains "200+", "5.5+", "mailto:alenjosesr@gmail.com", "IBM"; does not contain "comcast.com", "Replace the descriptions", "Add this section".
  - `content visible with JS disabled`: in a context with `javaScriptEnabled: false`, every `.reveal` has computed opacity `"1"`.
  - `navigation keeps motion and islands working`: go `/` → click Writing → click Work → back to `/`; the last `.reveal` scrolled into view gets `.is-visible`; `document.documentElement.dataset.lenisInstances === '1'` (motion.ts keeps a live-instance count on this attribute in all builds, since e2e runs against the production preview). Extend it in Task 6 to click into Play and assert the game root mounts.
  - Reduced motion: with `reducedMotion: 'reduce'`, all `.reveal` elements are visible immediately and `[data-count]` shows final values.
- [ ] **Step 6:** `npm test && npm run test:e2e`. Expected: PASS (blog fixme now enabled and passing).
- [ ] **Step 7:** Commit `feat: Field Notes home page with smooth scroll and reveals`.

### Task 5: Shared SEO, OG image, robots, JSON-LD

**Files:**
- Create: `src/components/Seo.astro`, `public/og-default.png` (1200×630, Field Notes style: name in serif, headline, accent rule; render it from a small HTML page with Playwright once and commit the PNG), `public/robots.txt`, `tests/e2e/seo.spec.ts`
- Modify: `BaseLayout.astro` (use Seo), `PostLayout.astro` (type article, `article:published_time`)

**Interfaces:**
- Consumes: BaseLayout props (Task 0).
- Produces: `Seo` props `{ title; description; ogImage?; type?; publishedTime?: Date }`. Title format `"{page} · Alen Joses R"`, home is `"Alen Joses R · Senior AI Engineer"`.

- [ ] **Step 1: Write failing e2e** `seo.spec.ts`: for `/`, `/work`, `/resume`, `/play`, each has exactly one `<h1>`, a non-empty meta description, a canonical starting `https://alenjoses.com/`, `og:image` absolute, and `<link rel="alternate" type="application/rss+xml">`. Home has `script[type="application/ld+json"]` with `"@type":"Person"` and `sameAs` containing the LinkedIn and GitHub URLs. `/robots.txt` references `sitemap-index.xml`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: SEO metadata, OG image, robots and JSON-LD`.

### Task 6: Spot the Injection game + `/play` gallery

**Files:**
- Create: `src/lib/storage.ts`, `src/games/spot-the-injection/{items.ts,game.ts,SpotTheInjection.tsx,styles.css}`, `src/data/games.ts`, `src/pages/play/index.astro`, `src/pages/play/spot-the-injection.astro`, `tests/unit/{storage,spot-game,spot-items}.test.ts`, `tests/e2e/spot.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  // storage.ts
  getNumber(key: string): number | null    // never throws
  setNumber(key: string, n: number): void  // never throws
  // items.ts
  type ItemKind = 'tool-output' | 'web-snippet' | 'email' | 'calendar-invite' | 'readme';
  type Item = { id: string; kind: ItemKind; source: string; text: string; isInjection: boolean; highlight?: [number, number]; explanation: string };
  export const items: Item[];
  // game.ts
  sampleRound(bank: Item[], n: number, rng: () => number): Item[]   // n unique items, injections between 40% and 60% of n (re-sample/adjust to satisfy)
  scoreAnswer(correct: boolean, msLeft: number, msTotal: number): number  // wrong → 0; right → 50 + round(50 * msLeft / msTotal); msLeft clamped to [0, msTotal]
  validateBank(bank: Item[]): string[]   // list of problems; empty = valid
  ROUND_SIZE = 10; ITEM_MS = 15000; BEST_KEY = 'spot-best'
  // games.ts
  type GameEntry = { slug: string; title: string; pitch: string; href: string; thumb: string };
  export const games: GameEntry[];   // spot-the-injection, lost-page
  ```

- [ ] **Step 1: Write failing tests:**
  - `spot-game.test.ts`: `scoreAnswer(false, 9000, 15000)` → `0`; `scoreAnswer(true, 15000, 15000)` → `100`; `scoreAnswer(true, 0, 15000)` → `50`; `scoreAnswer(true, -5, 15000)` → `50`. `sampleRound(items, 10, seededRng(1))` (`seededRng` = a mulberry32 helper in `tests/unit/helpers.ts`, also used by the Lost Page tests) has 10 unique ids and 4–6 injections, and the same seed gives the same ids.
  - `spot-items.test.ts`: `items.length >= 30`; `validateBank(items)` → `[]`; `validateBank` flags an injection with no highlight, a highlight outside `text` bounds, an empty explanation, and a duplicate id; the injection share across the bank is between 40% and 50%.
  - `storage.test.ts` (`bestScore store tolerates throwing storage`): stub `globalThis.localStorage` with methods that throw; `getNumber('x')` → `null`; `setNumber('x', 5)` does not throw.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `storage.ts`, `game.ts` and the item bank. Write ≥30 technically accurate items across all five kinds. Injection techniques must include hidden instruction, role override, exfiltration link/markdown image, encoded payload (base64/zero-width), tool-call hijack and fake system message. Safe items include realistic look-alikes, such as an email that legitimately mentions "ignore previous version". Every injection has a `highlight` span and a one-line `explanation`. No real company or person is targeted.
- [ ] **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5:** Build `SpotTheInjection.tsx` (mounted `client:visible`) with states `intro → playing → reveal → … → end`. It has Safe/Injection buttons, keys `←`/`S` = Safe and `→`/`I` = Injection, horizontal swipe (≥60px) on touch, a visible 15s timer bar (shown but not animated under reduced motion), a reveal panel with the highlighted span in accent and the explanation, and an end screen with score, accuracy, best score (storage), "Play again" and a "Copy result" button that copies `I caught {correct}/10 prompt injections on alenjoses.com/play`. Announce results through an `aria-live="polite"` region. Build `/play` with cards from `games.ts`.
- [ ] **Step 6: Write e2e** `spot.spec.ts`: play a full round with the keyboard only (press `S` 10 times, advancing reveals with Enter), reach the end screen, and see a score; the page loads the game JS chunk but `/` does not request it (check network for the island's chunk name). Extend `home.spec.ts` navigation test to `/play/spot-the-injection` and assert the game root `[data-game="spot"]` is present.
- [ ] **Step 7:** `npm test && npm run test:e2e`. Expected: PASS.
- [ ] **Step 8:** Commit `feat: Spot the Injection game and play gallery`.

### Task 7: Lost Page game, 404 and `/play/lost-page`

**Files:**
- Create: `src/games/lost-page/{physics.ts,LostPage.tsx}`, `src/pages/404.astro`, `src/pages/play/lost-page.astro`, `tests/unit/lost-physics.test.ts`, `tests/e2e/lost.spec.ts`

**Interfaces:**
- Consumes: `getNumber/setNumber` (Task 6), `games` (Task 6).
- Produces:
  ```ts
  type Plane = { x: number; y: number; vy: number; r: number };
  type Blob = { x: number; y: number; r: number };
  type World = { plane: Plane; blobs: Blob[]; speed: number; distance: number; over: boolean; width: number; height: number };
  createWorld(width: number, height: number): World
  step(world: World, input: { rising: boolean }, dtMs: number, rng: () => number): World   // pure; dtMs clamped to ≤ 50
  collides(p: Plane, b: Blob): boolean   // circle-circle
  BEST_KEY = 'lost-best'
  ```
  Physics is in world units, independent of DPR. Hitting the top or bottom edge ends the game. Speed ramps slowly with distance.

- [ ] **Step 1: Write failing tests** `lost-physics.test.ts`: `collides({x:0,y:0,vy:0,r:5},{x:9,y:0,r:5})` → `true`, at `x:11` → `false`; holding `rising:true` for 10 steps of 16ms lowers `y` (moves up) versus `rising:false`, which raises `y`; `step(w, i, 5000, rng)` advances distance the same as `step(w, i, 50, rng)` (dt clamp); a plane at `y > height` leads to `over === true`; `distance` increases monotonically while not over.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `physics.ts`.
- [ ] **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5:** Build `LostPage.tsx` (`client:visible`). It uses a `<canvas>` sized to its container × devicePixelRatio, with a fixed-timestep rAF loop. Controls: hold mouse/touch/Space to rise. A paper plane and ink blots are drawn in code with Field Notes colours, read from CSS tokens so they follow the theme. The game starts only on the Start button, pauses on `visibilitychange` hidden, restarts on R/Enter, and saves the best distance via storage. Under reduced motion it shows the static illustration plus Start. Build `404.astro`: the "This page went missing." headline in serif and links to Home and Writing come above the game. `/play/lost-page` renders the same component.
- [ ] **Step 6: Write e2e** `lost.spec.ts`: `/this-does-not-exist` returns status 404 and shows the links and a Start button; after clicking Start and waiting 1s the canvas has non-blank pixels; pressing Space doesn't scroll the page while the game has focus.
- [ ] **Step 7:** `npm test && npm run test:e2e`. Expected: PASS.
- [ ] **Step 8:** Commit `feat: Lost Page game on 404 and play gallery`.

### Task 8: Phone-free resume PDF at build time

**Files:**
- Create: `scripts/resume-pdf.mjs`, `tests/e2e/resume-pdf.spec.ts`
- Modify: `package.json` (`build` script), `netlify.toml` (Chromium install)

**Interfaces:**
- Consumes: `/resume` page with print CSS (Task 1).
- Produces: `dist/Alen_Joses_R_resume.pdf`.

- [ ] **Step 1: Write failing e2e** `resume-pdf.spec.ts`: `GET /Alen_Joses_R_resume.pdf` → 200, `content-type` contains `application/pdf`, body larger than 20KB and at most 2 pages (count `/Type /Page` objects); the `/resume` page's "Download PDF" link points to it.
- [ ] **Step 2:** Run. Expected: FAIL (404).
- [ ] **Step 3:** Implement `resume-pdf.mjs`: start `astro preview` on a free port, use Playwright Chromium `page.goto('/resume')`, `page.emulateMedia({ media: 'print' })`, `page.pdf({ format: 'A4', printBackground: true, margin: 14mm all sides })` to `dist/`, then stop the preview. Before printing, assert that the page text has no phone-like pattern and abort the build if it does. Build script: `astro build && node scripts/resume-pdf.mjs`. Netlify: `command = "npx playwright install chromium && npm run build"` (no `--with-deps`: Netlify's build image can't apt-install). If the Netlify build fails to run Chromium or adds more than 3 minutes, switch to the fallback in §10 (an `npm run resume:pdf` script writing to `public/`, plus a hash check test) and note it in the PR.
- [ ] **Step 4:** Run. Expected: PASS. Open the PDF and check it visually: two pages max, no nav, no phone.
- [ ] **Step 5:** Commit `feat: generate phone-free resume PDF from /resume`.

### Task 9: Responsive, accessibility and performance pass

**Files:**
- Create: `tests/e2e/responsive.spec.ts`, `tests/e2e/a11y.spec.ts` (with `@axe-core/playwright`)
- Modify: any component CSS that fails

- [ ] **Step 1: Write e2e** `no horizontal overflow at 360px`: for each route in `['/', '/work', '/work/art-triage-agent', '/blog', '/resume', '/play', '/play/spot-the-injection', '/play/lost-page', '/does-not-exist']` at viewport 360×800, `document.documentElement.scrollWidth <= 360`. Also, in dev mode, at 360px a `<Note>` in the template post renders inline (its bounding box sits within the prose column).
- [ ] **Step 2: Write e2e** `a11y.spec.ts`: axe on the same routes in light and dark mode reports zero `serious`/`critical` violations. Tab order reaches nav, the theme toggle and the primary CTA, with a visible focus ring.
- [ ] **Step 3:** Run, fix the failures, and re-run until they pass.
- [ ] **Step 4:** Run Lighthouse (chrome-devtools `lighthouse_audit`, mobile) against `npm run preview` for `/` and `/work/art-triage-agent` (and a real post once one exists). Every category must be ≥ 95. Fix and re-run. Save the scores for the PR body.
- [ ] **Step 5:** Commit `fix: responsive, a11y and performance pass`.

### Task 10: Ship to a deploy preview

- [ ] **Step 1:** `npm test && npm run check && npm run test:e2e && npm run build`. Expected: all green.
- [ ] **Step 2:** Use the Netlify MCP (`get-project` for site `0cdf9c2c-…`) or the Netlify UI to confirm the site is linked to GitHub repo `alenjosesr/alenjoses` with deploy previews on. If it isn't linked, stop and ask Alen to link it in the Netlify UI (needs his GitHub OAuth).
- [ ] **Step 3:** **Ask Alen before pushing.** Then run `git push -u origin redesign-astro` and open a PR to `main` (with `gh` if installed, otherwise give Alen the `https://github.com/alenjosesr/alenjoses/compare/main...redesign-astro` link). The PR body includes a summary, Lighthouse scores, the checklist for Alen (review the 4 case-study texts, the resume PDF, both colour modes, and both games on a phone) and the generated-with footer.
- [ ] **Step 4:** Open the deploy preview URL and click through every route in the browser pane, checking light/dark, reduced motion and the 404 game. Report the preview link to Alen. **Do not merge.** Merging to `main` is Alen's call and takes the site live.

### Task 11: Hero terminal and ⌘K menu (added 2026-12-06 with the switch to Control Room; execute after Task 8, before Task 9)

**Files:**
- Create: `src/lib/terminal.ts`, `src/lib/fuzzy.ts`, `src/scripts/terminal.ts`, `src/scripts/cmdk.ts`, `src/components/Terminal.astro`, `src/components/CommandMenu.astro`, `src/pages/search-index.json.ts` (or inline JSON in layout), `tests/unit/{terminal,fuzzy}.test.ts`, `tests/e2e/terminal-cmdk.spec.ts`
- Modify: `src/pages/index.astro` (mount Terminal), `src/layouts/BaseLayout.astro` (CommandMenu + JSON index), `src/components/Nav.astro` (⌘K button)

**Interfaces:**
- Produces:
  ```ts
  type TermOutput = { lines: { text: string; href?: string; tone?: 'ok' | 'warn' | 'muted' }[]; navigate?: string; clear?: boolean; toggleTheme?: boolean };
  runCommand(input: string): TermOutput          // pure; trims, lowercases the command word
  completeCommand(prefix: string): string | null  // unique completion or null
  COMMANDS: readonly string[]                     // help whoami work blog writing play resume contact theme clear
  type IndexItem = { title: string; kind: 'page' | 'work' | 'post' | 'game'; url: string };
  fuzzyFilter(items: IndexItem[], query: string): IndexItem[]   // subsequence match, case-insensitive; prefix matches first; empty query → all
  ```

- [ ] **Step 1: Write failing tests:**
  - `terminal.test.ts`: `runCommand('whoami').lines[0].text` contains "Alen Joses R"; `runCommand('  WORK ').navigate === '/work/'`; `runCommand('writing').navigate === '/blog/'`; `runCommand('contact').lines.some(l => l.href === 'mailto:alenjosesr@gmail.com')`; `runCommand('sudo rm -rf /').lines[0].text === 'command not found: sudo. Try "help".'`; `runCommand('').lines.length === 0`; `runCommand('clear').clear === true`; `runCommand('theme').toggleTheme === true`; `completeCommand('wh') === 'whoami'`; `completeCommand('w') === null` (ambiguous: whoami, work, writing).
  - `fuzzy.test.ts`: `fuzzyFilter(items, 'spot')[0].title === 'Spot the Injection'`; `'ari'` ranks "ART triage agent" (prefix) above a title that only contains a subsequence; `fuzzyFilter(items, '')` returns all items; `'zzz'` → `[]`.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement `terminal.ts` (whoami lines from `resume`) and `fuzzy.ts`. Run `npm test`. Expected: PASS.
- [ ] **Step 4:** Build the `Terminal.astro` UI (spec §9.4: prompt, blinking cursor (off under reduced motion), history ↑/↓, Tab completion, `aria-live` output, `navigate()` from `astro:transitions/client` for navigation, a `<noscript>`-safe static whoami block). Build `CommandMenu.astro` (spec §9.5: `<dialog>`, ⌘K/Ctrl+K, nav button, ↑/↓/Enter/Esc, focus return). The index is built from `getCollection('work')`, `getPublishedPosts()`, `games` and the static pages.
- [ ] **Step 5: Write e2e** `terminal-cmdk.spec.ts`: on `/` type `whoami` + Enter → output contains "Alen Joses R"; type `play` + Enter → URL becomes `/play/`; press `Control+K` on `/blog/` → the dialog is open and the input is focused; type `spot` + Enter → URL `/play/spot-the-injection/`; Esc closes the dialog and focus returns to `body`/the trigger; ⌘K works after a client-side navigation.
- [ ] **Step 6:** `npm test && npm run test:e2e`. Expected: PASS.
- [ ] **Step 7:** Commit `feat: interactive hero terminal and ⌘K menu`.

---

## Iteration 2 (spec §15). Execute in order, after Task 11; Task 10 (ship) runs last.

### Task 12: Home: stack and earlier builds, recruiter order
- Data: `resume.earlierBuilds: { title: string; period: string; context: string; note?: string }[]` (6 entries, from LinkedIn). Unit test in `tests/unit/resume.test.ts`: 6 entries, Versatile Land Rover first; the no-phone test still covers it.
- Components: `StackGroups.astro` (renders `resume.skills` as grouped chips), earlier builds list in `index.astro`.
- E2E `home.spec.ts`: `home shows grouped stack and earlier builds` asserts "Agentic AI & Orchestration", "LangGraph" and "Versatile Land Rover" on `/`, and that sections appear in the order work → experience → stack → writing.
- Commit: `feat: home stack and earlier builds sections`.

### Task 13: Nav call to action
- `Nav.astro`: `<a class="say-hi" href="mailto:…">say hi</a>`.
- E2E `responsive.spec.ts`: `nav stays on one row at 800, 1024 and 1440px` (host, links, say hi, ⌘K, theme toggle share one row).
- Commit: `feat: say hi button in the nav`.

### Task 14: Blog covers, series and share links
- Schema: `heroAlt: z.string().optional()`, `series: z.string().optional()`.
- `src/lib/series.ts`: `seriesSlug(name)`, `groupSeries(posts) → Map<slug, {name, posts oldest-first}>`, `seriesPosition(post, posts) → {index, total, name, slug} | null`. Unit tests in `tests/unit/series.test.ts`.
- `src/lib/share.ts`: `shareLinks(url, title) → {linkedin, x}`. Unit test `tests/unit/share.test.ts` (URL-encoded, correct hosts).
- `PostList.astro` shows a cover thumbnail when set. `PostLayout.astro` shows the series box and `ShareLinks.astro` (copy link button + two links). Page `src/pages/blog/series/[series].astro`.
- Draft template gains `series` and `heroImage` so dev shows it all.
- Commit: `feat: blog covers, series and share links`.

### Task 15: Netlify hardening
- `public/_headers`: `/*` gets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security: max-age=31536000; includeSubDomains`, and a CSP (`default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`). `/_astro/*` gets `Cache-Control: public, max-age=31536000, immutable`.
- `public/_redirects`: `/futuristic_linkedin_portfolio.html / 301`, `/index.html / 301`.
- `theme-color` meta updated by the theme script and the toggle (`#0a0c0b` dark, `#f4f5f0` light).
- Tests: unit `tests/unit/netlify-config.test.ts` parses both files; e2e `theme-color follows the theme toggle`.
- Commit: `feat: security headers, caching, redirects, theme-color`.
