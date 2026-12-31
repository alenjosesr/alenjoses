---
name: write-article
description: Writes and publishes a new article on alenjoses.com about any topic, in Alen's voice and the site's Control Room design, with a cover image, theme-matched diagrams, a LinkedIn link preview and a pull request. Use whenever Alen wants a new article, blog post, write-up, tutorial or "something for my website" on any subject, wants to turn an experience or idea into a post, or asks for a cover, diagram or LinkedIn post for one of the site's articles, even if only a topic is named.
---

# Write an article for alenjoses.com

Repo: this one, alenjosesr/alenjoses (Astro), wherever it is cloned. Merging to `main` publishes to the live site through Netlify. Run every command below from the repo root. `SKILL` means this skill's folder.

The finished job is an article Alen would put his name on: it says something Alen actually thinks, the pictures explain rather than decorate, and the shared link looks good.

## 1. Get Alen's angle

The article is signed by Alen, so the experience has to come from Alen. Look in the request first. If it has a topic but no first-hand experience, ask for it once, in one short message:

- What do you actually do, step by step?
- What went wrong, or surprised you?
- Who is it for?

If the answer is "just write it", write an explainer that makes no claims about what Alen did. Never invent an anecdote, number, employer detail or quote. A made-up example is fine when the text calls it an example. Leave out anything internal to Alen's employers that isn't already on the site.

Check facts that can go stale (product behaviour, limits, commands) against official docs, and link the best source in the article.

## 2. Find the one idea

Before writing, finish this sentence: "After reading, they will ___ instead of ___." That gives you the title, the cover and the structure. If you can't finish it, the topic is too wide: narrow it and say how.

- **Title:** the idea itself, in plain words. "Do the task once by hand, then make it a skill", not "A guide to skills".
- **Slug:** short, lowercase, hyphenated. It becomes the URL and can't change after sharing.
- **Description:** one sentence under 160 characters. It shows in lists, search and link previews.

## 3. Start from the live code

```bash
git fetch origin && git switch -c post-<slug> origin/main --no-track
```

Check `git status` first. If there is unfinished work, ask before moving it. If you use a separate worktree, run `npm ci` in it: Astro can't build from linked `node_modules`.

Read `src/content/blog/field-notes-template.mdx` (every frontmatter field and component) and the newest published post (the quality bar). Then read `references/design.md` before making anything visual.

## 4. Write it

File: `src/content/blog/<slug>.mdx`. Aim for 4 to 6 minutes of reading.

- Open with the point. No "In today's world", no history of the topic.
- Short paragraphs, everyday words, first person where it's really Alen's experience. Explain a term the first time it appears.
- Headings that make sense when skimmed. Number them only if the reader does them in order.
- Include one thing to take away and use: a prompt, command, checklist or snippet. Wrap prompts in `<Prompt>` so they get a copy button. (`Note` and `Callout` work without an import; anything in `components/post/` needs one.)
- At most one `<Callout>` per section, for a real pitfall.
- End with the smallest next step the reader can take, not a summary.

Many readers don't have English as a first language, and Alen asks for writing that sounds human. So avoid hype words, em dashes, stacked metaphors and paragraphs that announce what comes next.

## 5. Make the pictures

Plan two or three diagrams, each answering a question the text raises. If a sentence does the job, skip the picture. If a diagram shows the steps, don't list the same steps again under it: use the text for what the picture can't say, such as why, or what goes wrong. Build each as an Astro component in `src/components/post/` so it follows the dark and light themes and has a phone layout. Patterns are in `references/design.md`.

For the cover, write a small HTML fragment showing the article's one idea, save it as `scripts/covers/<slug>.html`, and render it:

```bash
node SKILL/scripts/cover.mjs <slug>
```

This writes `public/blog/<slug>.png` (picture only, because the page already shows the title) and `public/blog/<slug>-preview.png` (with the title, for link previews). Set `heroImage` to the first and `ogImage` to the second. Look at both, next to the covers already in `public/blog/`.

## 6. Check it

```bash
npm run check && npm test && npm run test:e2e
```

The browser tests find published posts by themselves and check the listing, RSS, link preview, accessibility and phone width. If `tests/e2e/routes.ts` still lists posts by hand, add the new URL there.

Then look at it, because tests don't see ugly:

```bash
npm run build && (npm run preview -- --port 4321 --ignore-lock &)
node SKILL/scripts/shots.mjs <slug> <output-folder>
```

Open the images it lists and fix what it warns about. Look for labels touching lines, missing arrowheads, unreadable text on phones, and a diagram that only works in dark mode. Stop the preview server when done.

## 7. Let Alen read it

Commit, push the branch and open a pull request. Share the Netlify preview link for the article (`https://deploy-preview-<PR number>--alenjoses.netlify.app/blog/<slug>/`) once it loads. Point out any sentence that claims something about Alen that Alen didn't tell you, so it can be checked.

The deploy preview also emails Alen the newsletter for the new article, with **[preview]** in the subject (only to him, never to subscribers). Ask him to check it in Gmail: cover, title, description and the Read button. If the article shouldn't go to subscribers at all, add `newsletter: false` to its front matter.

Merging publishes it **and emails it to every newsletter subscriber**, so wait for a clear yes. Say so every time you ask, for example: "Merging publishes the article and emails it to the newsletter list. Merge?" (Leave the email part out only if the article has `newsletter: false`.) The newest article becomes the featured one at the top of the home page by itself, so check that its title and cover look right in that card too. After merging, confirm that the article, both images, `/blog/` and the home page card are right on alenjoses.com, then share the live link and the LinkedIn share link.

After the merge, the newsletter goes out by itself: once the production deploy is live, the site's `deploy-succeeded` function sends each new article to the list, once. Check it in Resend (Broadcasts: a broadcast named `article: <slug>`, sent) and tell Alen it went out. If Resend shows a draft instead of a sent broadcast (more than 2 new articles in one deploy, or a failure), say so and point Alen to the Send button in Resend; don't send it yourself.

Claude never sends a newsletter any other way: never call Resend's send or schedule endpoints, never pass `send` or `scheduled_at`, never run anything that emails the list, even after a yes. The only path to subscribers is Alen's yes to merging. `npm run newsletter:draft -- <slug>` still makes a draft by hand (for example when `NEWSLETTER_AUTO_SEND` is switched off in Netlify); Alen sends that one himself.

## 8. LinkedIn, if wanted

Read `references/linkedin.md`. It has the format Alen settled on and the traps in LinkedIn's post box. Posting is public: show the text and get a yes first.
