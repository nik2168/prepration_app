# How to write a police Learn page

`revise/<topic id>.html` is an HTML fragment. Components, diagram classes and checks are in `../htet/revise-spec.md`: use only those, no colours, no `<style>` or `<script>`. The build adds the past-question cards, so do not solve past questions one by one.

**Reader:** a Class 12 pass candidate for Haryana Police Constable, reading on a phone. Plain, short English (Hindi terms in brackets where students know those better). Every fact in the page should be something the exam could ask.

**First run** `python3 -I topic.py <topic id>`: these are the real questions. The page must teach what each one needs, and the neighbouring facts an examiner would ask next.

## Page order
1. `<figure class="cover">` (see below)
2. `<p class="key">`: what the 27 papers (26 from 2021, one from 2024) asked on this topic, in 2 or 3 sentences: the sub-topics that come most, and roughly how many questions a paper (questions printed by topic.py ÷ papers typed). No exact totals: papers are still being added
3. `<h2>Start here: in simple words</h2>`: the idea from zero, with `.easy` and `.def` boxes
4. The topic itself, 5 to 12 `<h2>` sections with `<h3>` parts, tables, `.cards`, `.ex`, `.trap`, `<ol class="steps">`. Mark must-learn facts `<mark class="hi">short fact</mark>` and formulas `<span class="fx">formula</span>`
5. `<h2>Diagrams</h2>`: 3 or more labelled SVG figures (`<div class="figs">`). Also put small `figure.inl` drawings inside the sections they explain
6. `<h2>Numericals</h2>` if the topic has any calculation
7. `<h2>Look-alike pairs</h2>`, `<h2>MCQ method</h2>` (how to eliminate options fast)
8. `<h2>Haryana Police past questions</h2>` followed by exactly `<p>Every question asked on this topic in the 2021 and 2024 papers. Tap an option to answer; the solution opens.</p>`
9. `<h2>Recap</h2>` (`.recap`) and `<h2>Practice MCQs</h2>`: 10 or more `<details class="quiz">`, all new questions, not copies of past ones

Size: 45 to 90 KB for a new page. Depth, not padding: no sentence that teaches nothing.

## Facts
- Write from what you know. Search the web only for facts you are unsure of or that may have changed (office holders, records, counts of districts, scheme amounts, current affairs). Give the date for anything time-bound ("as of Dec 2026"). If you cannot confirm it, leave it out.
- Where a published key looks wrong (shown as Note by topic.py), teach the right fact and mention the key in a `.trap` box.
- Refer to a past question as `HP 31 Oct 2021 S1 Q12` (the label topic.py prints).
- `<p class="src">` at the end: the books or official pages the facts belong to (NCERT class and chapter, an Act, an official site). Only real ones that you used or know cover it.
- Digits 0-9 only, also in Hindi text. The word HTET must not appear in the text.

## Cover
Run from `../htet`: `python3 -I commons.py find "query"`, choose a free landscape photo at least 1000 px wide, then `python3 -I commons.py get "File title" <topic id>`. Paste the printed figure as the first line and fill in alt and caption. Look at the picture once. Add 1 to 3 more real photos with `commons.py pic` where a photo teaches something (a monument, a breed, a crop, a device). Pages made from an older page keep their cover.

If `cwebp` is missing, put `/private/tmp/claude-501/s/436399083398/scratchpad/shim` first in PATH.

## Finish
`python3 -I lintpage.py <topic id>` must print ok.
