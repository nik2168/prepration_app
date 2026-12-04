# Revise page spec v3

A note page is `htet/revise/<topic-id>.html`: an HTML fragment (no `<html>` or `<body>`, no `<style>` or `<script>`). `build.py` inlines it into the app, and `src/revise.js` lays it out:
- The leading `<figure class="cover">` becomes the page banner.
- Every top-level `<h2>` becomes a numbered, collapsible section and a contents entry.

## Content (unchanged from v2)
- **Authentic sources only.** Use NCERT, NIOS, official syllabi and standard textbooks, downloaded locally first. Coaching blogs don't count, and neither does memory. Cite exact pages in `<p class="src">`.
- **Teach in this order:**
  1. a `key` box saying what HTET asked
  2. introduction with a `def` box
  3. the core idea before the rules
  4. every type with worked `steps`
  5. an MCQ method
  6. look-alike pairs
  7. every past question solved, labelled `HTET <year> Q<n>`
  8. a `recap`
  9. 10 `quiz` MCQs
- There is no size cap; typical pages run 50 to 90 KB.
- Keep the school convention HTET uses. Put a doubtful official key in a `trap` box; never change `questions.json`.
- **English digits (0-9) only, also in Hindi text.** `build.py` fails on ०-९.

## Components (styled in `src/styles.css`; use no other classes and no inline colours)
All colours come from tokens in `src/theme.css`, so a theme change never touches a page. Never write a hex colour in a page or a diagram.
| Markup | Use |
|---|---|
| `<p class="key">` | what HTET asks, at the very top |
| `<div class="def"><b>Definition</b> …</div>` | definitions; the first `<b>` is the label |
| `<div class="ex">` / `<div class="trap">` | worked example / common mistake |
| `<div class="cards"><div><h3>…</h3><p>…</p></div>…</div>` | side-by-side types |
| `<p class="eq"><span>a</span> + <span>b</span> = <b>c</b></p>` | formula chips |
| `<ol class="steps">` | numbered method |
| `<div class="easy"><b>In simple words</b> …</div>` | plain-language why plus a warm-up example, before an exam-level example |
| `<figure class="inl"><svg …>…</svg><figcaption>…</figcaption></figure>` | a figure inside the explanation it illustrates (same SVG classes as Diagrams) |
| `<figure class="photo">…</figure>` (from `commons.py pic`), `<div class="pics">` of 2 to 3 of them | a real photo of what a fact is about, beside that fact; the caption starts with the fact in bold |
| `sqrt(x)`, `√(a + b)`, `√3`, `x^2`, `2^(1/2)` in text | drawn as a root bar over exactly the radicand and as superscripts (`C.mth` in `src/core.js`); not inside `<svg>` |
| `<div class="recap">` | summary |
| `<details class="quiz"><summary>Q</summary><p>Answer…</p></details>` | practice MCQ |
| `<table>`, `<pre><code>` | tables, code |

## Cover image (every page)
```
python3 -I commons.py find "query"            # pick CC0, public domain, CC BY or CC BY-SA, landscape, ≥1000px wide
python3 -I commons.py get "File title" <topic-id> [top 0..1]
```
The script writes `public/revise/img/<topic-id>.webp` (a 1200×420 banner, ≤130 KB) and prints the `<figure class="cover">`. Paste that as the **first line** of the page and fill in `alt` and `CAPTION` (one line saying what the photo shows). The photo must relate to the topic. Look at the result before keeping it.

## Diagrams section (every page where a picture helps)
One `<h2>`: Hindi pages use `चित्रों में समझें (Diagrams)`, other pages use `Diagrams`. Give it one line of intro, then `<div class="figs">` holding 1 to 4 figures:
```html
<figure class="wide"><svg viewBox="0 0 760 300" role="img" aria-label="…">…</svg><figcaption>Figure 1. …</figcaption></figure>
```
- `wide` spans both columns. Without it, figures sit two per row on desktop. Phones show one column, and wide ones scroll sideways.
- **Colour only through these classes**, so the figure follows light and dark themes. No `fill` or `stroke` colours.
  - `bx`: plain box (ice fill, line stroke)
  - `ab`: highlighted box (accent tint and accent stroke)
  - `ln`: grey line
  - `al`: accent line or arrow
  - `a`: accent text or fill
  - `m`: muted text
  - `on`: surface-coloured fill
  - `<text>` is ink-coloured, 14px, in the app font. Set `font-size` and `text-anchor` as attributes.
- Draw flows, trees, timelines, stage ladders, layered stacks, grids, number lines and Venn diagrams. Every label must be correct and sourced; a diagram is content too.
- Generate repetitive SVG (grids, tables) with a small script instead of typing coordinates.

## Numericals section (only topics with calculation or tracing)
Examples: number systems, binary arithmetic, Boolean algebra, data structure traces, SQL output, networking (subnet, bandwidth), Quant, Reasoning. Use one `<h2>Numericals</h2>`, then:
```html
<div class="nqs">
 <div class="nq"><p class="q">Convert (156)₁₀ to binary.</p>
  <dl><dt>Given</dt><dd>…</dd><dt>Find</dt><dd>…</dd></dl>
  <ol class="steps"><li>…</li></ol>
  <p class="ans">Answer: (10011100)₂</p></div>
</div>
```
Questions are numbered Q1, Q2 and so on automatically. Go from easy to exam level, include every past numerical asked, and show the fast exam method after the full working.

## Checks before handing in
- `python3 build.py` passes.
- There are no Devanagari digits.
- The cover file exists and is ≤130 KB.
- Each SVG uses only the classes above.

## Highlights and widgets (added 4 Dec 2026)
- `<span class="fx">formula</span>`: a key formula, rule or shortcut a student must memorise. It is styled as an accent chip and collected, with its paragraph, into Learn > Quick glance > "Formulas and key facts". Existing `.eq` lines are collected too.
- `<mark class="hi">fact</mark>`: a key GK fact (date, first, name, place, count). Mark the short fact phrase, not the sentence. Same collection.
- Neither goes inside svg, headings, `.ex` past-question blocks or quizzes.
- `<div class="viz" data-viz="sort|stack|queue|tree|base|gates|pytrace"></div>`: an interactive widget from `src/viz.js`, put at the end of the section it illustrates.
- Flashcards are built from each topic's `.quiz` items and `.def` terms, so new quizzes and definitions become cards automatically.
