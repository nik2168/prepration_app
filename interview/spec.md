# Interview topic page spec v1

The reader is a **mid-level engineer (2–5 years)** preparing for AI/GenAI, backend, full-stack and cloud interviews at Indian product companies and startups. Teach so a tired person understands on the first read, then go deep enough to survive follow-ups from a senior interviewer.

Each topic has two files:
- `interview/notes/<topic-id>.html`: the page. It is an HTML fragment, with no `<html>`, `<body>`, `<style>` or `<script>`.
- `interview/questions/<topic-id>.json`: the topic's interview questions. The app renders them as the page's "Interview questions" section, so the page never lists them itself.

Topic ids, titles and one-line intros are in `interview/curriculum.json`. Use the id exactly. `interview/build.py` checks every file, and `public/iv/` is built from them.

## Page structure
Every top-level `<h2>` becomes a numbered, collapsible section with Explain-with-AI and Live-interview buttons. Use these h2s in this order. Skip a section only where it truly does not apply. For case studies and projects, use their own lists below.

0. `<p class="key">`: **what interviewers check** on this topic, in 2–3 short sentences. It is the first element, before any h2.
1. `<h2>In one minute</h2>`
   - an `easy` box with an everyday analogy;
   - a `def` box: the precise one-line definition;
   - 3–5 bullets a reader could repeat in an interview.
2. `<h2>Core ideas</h2>`
   - `cards` for the 3–6 ideas that matter, and at least one diagram;
   - plain words first, then the precise term in bold.
3. `<h2>How it works</h2>`
   - step by step (`ol.steps`) with a `seq` or `flow` diagram;
   - put a widget here if one exists (see Widgets).
4. `<h2>Hands-on</h2>`
   - real, runnable code (Python first; TypeScript or SQL where natural) with its output shown;
   - plus the commands or config people actually type;
   - keep each block under ~30 lines.
5. `<h2>In a real system</h2>`
   - where it sits in an architecture (an `arch` diagram);
   - how it scales, how it fails, and how you would monitor it;
   - **numbers to know** (a small table or `eq` chips).
6. `<h2>Design it</h2>`
   - the LLD view: interfaces and classes (`class` diagram), the data model, the API, and a short code skeleton;
   - skip it only where there is nothing to design.
7. `<h2>Trade-offs</h2>`: a comparison `<table>` (X vs Y vs Z: when to choose each, costs, limits), plus one paragraph on how to pick.
8. `<h2>Pitfalls and debugging</h2>`
   - 3–6 `trap` boxes: the mistake, why it bites, and the fix;
   - then one `mine` box (see From my projects) where a project fits.
9. `<h2>Recap</h2>`
   - a `recap` box with 6–10 bullets;
   - then exactly 10 `quiz` items (short Q, 1–3 sentence answer). These become flashcards automatically.
10. `<h2>Sources</h2>`: `<ul class="src">` with links to official docs, specs, papers and engineering blogs only. Every non-obvious fact on the page must trace to one of them.

**HLD case studies** (`hld-*`) use these h2s instead:
- In one minute
- Requirements (functional, non-functional, out of scope)
- Estimates (show the arithmetic)
- API
- Data model
- High-level design (`arch` diagram)
- Deep dives (2–4: the hard parts, each with a diagram)
- Scaling and failures
- Trade-offs
- Follow-ups interviewers ask
- Recap (with 10 quiz)
- Sources

**LLD case studies** (`lld-*`) use:
- In one minute
- Requirements
- Entities and relations (`class` diagram)
- Patterns used and why
- Code (Python, complete and runnable, ≤150 lines, split into parts)
- Concurrency
- Extensions interviewers ask
- Recap (with 10 quiz)
- Sources

**Project pages** (`interview/projects/<project-id>.html`, one per id in `curriculum.json` → `projects`) start with a `<p class="key">` (the role, the product and the headline result in one or two sentences), then use these h2s:
- In one minute (the 60-second pitch: problem, users, what I built, the result)
- Architecture (an `arch` diagram of the parts the sources name, plus the stack)
- What I built (one short block per feature, each linking the topics it uses)
- Deep dive (the one part an interviewer will dig into, with a `seq`, `flow` or `class` diagram)
- Results (numbers from the sources only, as `eq` chips or a small table)
- Decisions and trade-offs (a table: decision, why, the cost)
- What I would change
- Questions interviewers ask (8–12 `details.quiz`: the question, then how to answer it)
- Related topics (links with `data-topic`)

Project facts come only from `~/Documents/auto_job/EXPERIENCE.md` (and `DOTS_CONTEXT.md` → "Achievements and project" for NoxCart). Never invent a detail the sources do not state: which columns were indexed, team size, traffic numbers, libraries. Where an interviewer will ask for such a detail, add a box the reader fills in from memory: `<div class="ex"><b>Prepare</b> Which queries were slow, and which indexes fixed them? Have the before and after EXPLAIN plans ready.</div>`. Diagrams show only parts the sources name or that the feature cannot work without (a WhatsApp intake needs a webhook), and their caption says "Simplified". No phone numbers or email addresses.

## Writing rules
- **Plain first, then precise.**
  - Short sentences; one idea per paragraph.
  - Explain every acronym the first time.
  - Use Indian examples where natural (UPI, Aadhaar OTP, IRCTC Tatkal, Swiggy orders).
- **Correct beats long.**
  - Check every number, default, limit and API name against official docs. If unsure, leave it out.
  - Say "about" for figures that vary.
  - Name versions where behaviour changed (for example, Python 3.13's free-threaded build, or Kafka KRaft replacing ZooKeeper).
- **Mid level.** Cover what a 3-year engineer is expected to know, plus one level deeper for follow-ups. Mark the deeper parts with `<h3>Going deeper</h3>`.
- **Length:** typically 25–60 KB of HTML, and under 150 KB (the build fails over that). Use English and UTF-8; never put a hex colour anywhere.
- **Phones first.** Readers mostly use a 390 px screen.
  - Tables: at most 4 columns, with short cells.
  - Code: lines under ~70 characters.
  - Diagrams: the text diagrams below adapt by themselves.

## Components (the only classes to use; all are styled already)
| Markup | Use |
|---|---|
| `<p class="key">` | what interviewers check (top of page) |
| `<div class="easy"><b>In simple words</b> …</div>` | analogy and plain explanation |
| `<div class="def"><b>Definition</b> …</div>` | precise definition; the first `<b>` is the label |
| `<div class="cards"><div><h3>…</h3><p>…</p></div>…</div>` | side-by-side ideas |
| `<ol class="steps"><li>…</li></ol>` | numbered steps |
| `<div class="ex"><b>Example</b> …</div>` | worked example |
| `<div class="trap"><b>Pitfall: …</b> …</div>` | mistake, why, fix |
| `<div class="mine"><b>From my projects: PGRS</b> … <a data-proj="pgrs">Read the project</a></div>` | where the reader's own project used this (see below) |
| `<p class="eq"><span>a</span> × <span>b</span> = <b>c</b></p>` | formula or arithmetic chips |
| `<span class="fx">…</span>` | a rule or number worth memorising (collected into Quick glance) |
| `<table>` with `<thead>` | comparisons |
| `<pre><code class="py">` / `js` / `ts` / `sql` / `sh` / `yaml` / `json` / `lua` | code (escape `<`, `>`, `&`) |
| `<div class="recap"><ul>…</ul></div>` | summary |
| `<details class="quiz"><summary>Q</summary><p>A</p></details>` | self-test, 10 per page |
| `<ul class="src"><li><a href="…">Title</a>, publisher</li></ul>` | sources |
| `<a data-topic="kafka">Kafka</a>` | link to another topic page (ids from curriculum.json) |

## Diagrams: write text, the app draws it
Put a diagram inside the section it explains. The renderer (`htet/src/diagram.js`):
- lays the diagram out;
- flips it to top-to-bottom on phones;
- colours it from the theme in light and dark.

Never hand-draw SVG for these types. Escape `<` `>` `&` in the text (`&lt;`).
```html
<figure class="dg" data-type="flow"><pre>
User question -> Embed query -> Retriever: top-k chunks
Retriever -> LLM -> Answer
Vector DB -> Retriever
Vector DB = pgvector, HNSW index
@hi Retriever
</pre><figcaption>Figure. What one figure teaches, in one sentence.</figcaption></figure>
```
| `data-type` | Syntax (one item per line; `#` starts a comment) |
|---|---|
| `flow` | `A -> B -> C: label` (solid), `A --> B` (dashed: async or optional), `A <-> B` (both ways); `Name = small subtitle`; `@hi A, B` highlights; `@dir down` forces vertical. Cycles are fine. Keep to ≤10 boxes. |
| `arch` | Same as flow, plus tiers drawn as bands, left to right on desktop: `tier Clients: Web, Mobile` then `tier Edge: CDN, Load balancer` and so on. Every box belongs to one tier. Typical tiers are Clients, Edge, Services, Async, Data. Keep to ≤14 boxes. |
| `seq` | `participants: Client, API, Redis` (order of columns); `A -> B: message` (call), `B --> A: reply` (dashed return), `A -> A: self call`; `note A, B: text`; `== divider ==`; `@num` numbers the messages; `@hi API`. Keep to ≤5 participants and ≤14 messages. |
| `layers` | One layer per line, top first: `Name = description`; `@arrows` adds arrows between layers; `@hi Name`. |
| `tree` | Indentation, two spaces per level; `@hi node`. |
| `timeline` | `when: what`, one per line; ≤6 points read across on desktop. |
| `class` | `class Name` / `interface Name` / `abstract Name` / `enum Name`, then indented members `+ method(args): Type`, `- field: Type` (`~T~` for generics); relations `A <|-- B` (B extends A), `A <|.. B` (B implements A), `A *-- B` (A owns B), `A o-- B` (A has B), `A --> B : uses`, `A ..> B` (depends). |

Write labels short (≤4 words in boxes, ≤3 on arrows; phones have little room). Put detail in a subtitle line (`Name = subtitle`, on its own line) rather than on the arrow. In `arch`, never label an arrow between two boxes of the same tier: there is no room for it. Each figure gets a one-sentence `figcaption` that says what to notice.

**Charts** (numbers over time or across categories):
```html
<figure class="ch" data-type="line" data-x="Requests per second" data-y="Latency (ms)"><pre>
x: 100, 200, 400, 800, 1600
p50: 12, 13, 15, 22, 60
p99: 40, 45, 60, 140, 900
</pre><figcaption>Figure. p99 grows long before p50 does.</figcaption></figure>
```
- `data-type` is `line` or `bar`.
- The first row is the x values; each other row is one series (≤4).
- Only use numbers you can justify. If they are illustrative, say so in the caption ("illustrative numbers").

**Hand-drawn SVG** is only for what the types above cannot show (a B-tree page, HNSW layers, a VPC with subnets):
- use `<figure class="inl"><svg viewBox=…>`;
- use only the classes `bx ab ln al a m on` and `<text>`, with no colours.

**Widgets:** put `<div class="viz" data-viz="NAME"></div>` at the end of the section it explains. Available names:
- `ratelimit` (token bucket vs sliding window)
- `kafka` (partitions and a consumer group)
- `hashring` (consistent hashing)
- `lru` (LRU cache)
- `eventloop` (JS event loop)
- `rag` (RAG step-through)
- `idxscan` (index vs sequential scan)
- `k8sroll` (rolling update)

## From my projects
The reader's real work is in `~/Documents/auto_job/EXPERIENCE.md`. It may be published. Never include phone numbers or email addresses.

Where a topic genuinely appears in a project, add one `mine` box in "Pitfalls and debugging" or "In a real system":
- what was built;
- the decision and its trade-off;
- the measurable result (only numbers that appear in EXPERIENCE.md);
- one line on how to say it in an interview;
- end with `<a data-proj="<project-id>">Read the project</a>`.

Project ids: `pgrs`, `voicelens`, `vision-intel`, `homekeyy`, `toolkits`, `codespark`, `brihat`, `noxcart`.

Never invent metrics or features.

## Question bank: `interview/questions/<topic-id>.json`
A JSON array, most asked first, with **8–15 questions** per topic: concept, scenario, design and debugging, plus coding where natural.
```json
[{"id":"rate-limiting-01","q":"How would you rate-limit an API across 20 servers?","kind":"design-hld","level":"mid",
  "sec":5,"short":"Two to four sentences: the answer you give first.",
  "long":"<p>The full model answer, in the page's components (p, ul, ol, pre, table, figure.dg).</p>",
  "followups":["What if Redis is down?"],"mistakes":["Counting per server instead of globally"],
  "sources":[{"label":"system-design-primer","url":"https://…","company":"","year":null,"reported":false}],"freq":3}]
```
- **`kind`:** `concept`, `scenario`, `design-hld`, `design-lld`, `coding`, `debug` or `behavioural`.
- **`level`:** `junior`, `mid` or `senior`. Most questions are `mid`.
- **`sec`:** the 0-based index of the page's h2 that teaches the answer.
- **`short`:** what to say in the first 30 seconds.
- **`long`:** what a strong mid-level candidate says when pushed. Use 150–400 words, plus code or a diagram if it helps.
- **Sources and honesty:**
  - Use questions from `interview/research/*.jsonl` first. Each line there has the page `url`, `site`, and `company`/`evidence` when the page itself says where it was asked.
  - Merge near-duplicates. `freq` is the number of distinct URLs that list the question.
  - `reported: true` and `company` only when that research line has a company and evidence saying the question was asked there. Never infer a company.
  - A question you add yourself (to cover the topic) has `sources: []` and `freq: 0`. Keep these under half the list.
- Answers must be correct for current versions. The build fails on a question without `short` and `long`.

## Checks before handing in
- `python3 -I interview/build.py --check <topic-id>` passes.
- Each figure has a caption, and every diagram line uses the syntax above.
- There are no hex colours, no inline `style`, no `<script>`, and no images.
- Facts are checked against the Sources list, and project facts against EXPERIENCE.md.
