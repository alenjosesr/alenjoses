# Design guide: the Control Room look

A calm terminal: near-black surfaces, thin rules, one phosphor green. Light mode is the same page as a printout. The source of truth is `src/styles/tokens.css`; read it if something here looks out of date.

## Colour

In components, always use the variables, never hex. That is what makes light mode work.

| Use | Variable | Dark | Light |
|---|---|---|---|
| Page | `--bg` | #0a0c0b | #f4f5f0 |
| Boxes | `--surface` / `--surface-2` | #0d110f / #121813 | #ffffff / #eceee6 |
| Box borders | `--rule` | #26302a | #c8cec4 |
| Labels in boxes | `--ink` | #f2f5ec | #0f1210 |
| Body text | `--text` | #d7dccf | #1d231f |
| Captions, plain arrows | `--muted` | #8f9b90 | #4c564e |
| The one thing that matters | `--accent`, text on it `--on-accent` | #b6ff4a | #2f6b00 |
| Accent as small text | `--accent-ink` | #b6ff4a | #2f6b00 |
| A decision or a pitfall | `--warn` | #ffb547 | #8a5a00 |

Fill one element per diagram with the accent: the thing the reader should remember. If everything is green, nothing is.

## Type

- `--font-display` Archivo 700/800: headings and the cover headline
- `--font-mono` JetBrains Mono 400/500: diagram labels, captions, code
- `--font-body` Inter 400/600: article text

Only those weights are loaded. Sentence case everywhere, no all-caps labels.

## Diagrams

Good examples to copy from, in `src/components/post/`:

- `SkillLoop.astro`: a flow with a decision and loops. Separate wide and tall SVGs, swapped at 640px.
- `Corrections.astro`: before/after pairs. A real table that stacks on phones.
- `SkillLayers.astro`: layers or amounts. Plain HTML bars, no SVG.
- `Prompt.astro`: wraps a fenced code block with a copy button.

Pick the shape from the content. A process becomes a flow, a change becomes pairs, a structure becomes nested or stacked boxes, numbers become a chart. Don't reuse the flow for every article.

Rules that came from real mistakes:

- Wrap it in `<figure>` with a `<figcaption>` that states the takeaway.
- Give each SVG `role="img"` and an `aria-label` that tells the whole story in words. Use real HTML (table, list) when the content is text.
- SVG text is set in viewBox units, so it shrinks on phones. Draw a second, tall version instead of scaling a wide one down. Nothing below 11px on screen.
- `marker-end` only draws on the last part of a path. Give each arrow its own `<path>`.
- Marker ids are global to the page. Make them unique to the component.
- `global.css` styles table cells and code blocks inside `.prose`. Reset borders and backgrounds you don't want.
- Only animate to show direction, such as a moving dash on a loop. Reduced motion is already handled globally.
- The site's security policy blocks outside images, fonts and scripts. Everything lives in the repo.

## Cover

The fragment is HTML for a 1200x630 canvas. `cover.mjs` supplies the background grid, the fonts and these classes:

- `<h1>`: the headline. Up to two lines of about 22 characters, a shorter version of the title.
- `<main>`: the picture. Place things with inline `position:absolute`, below y=250 so they clear the headline.
- `.chip`: a soft grey bubble, for messages, inputs or steps
- `.box`: an outlined mono panel
- `.hero`: a solid green panel, for the one thing that matters. Use it once.
- `.line`: for SVG paths, green and 3px

Covers are always dark, so link previews look the same everywhere. Draw the article's idea, not its topic: for "make a skill from your corrections", the cover shows corrections flowing into a file, not a robot. Check that it still reads as a thumbnail 190px wide. 
Covers sit in one list, so a new one needs a different composition from the last few, not just different words. Open the recent covers first, then pick a layout they don't use:

- **Many to one, or one to many:** lines between chips and a panel. Already used by `do-it-once-then-make-it-a-skill`, so leave it for a while.
- **Before and after:** two halves, the left one dull, the right one lit.
- **One of many:** a grid of grey boxes with a single green one.
- **Stack:** layers, with the important one pulled out to the side.
- **Scale:** one huge number, word or symbol, with a small note beside it.
- **Cutaway:** a terminal, file or message with one line highlighted.

Minimal fragment:

```html
<h1>Short version<br>of the title.</h1>
<main>
  <div class="box" style="left:64px;top:280px;width:1070px;height:260px">$ a terminal<br>a dull line<br><br><br>another dull line</div>
  <div class="hero" style="left:64px;top:372px;width:1070px;height:60px;padding:12px 24px">the line that matters</div>
</main>
```

`heroAlt` describes what the cover shows, in one sentence.
