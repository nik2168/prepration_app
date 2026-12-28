# preparation_app

Offline-first exam prep pages. Deployed on Vercel as static files from `public/` (no build step on Vercel).

## Interview Prep

Use **Settings → Study workspace** to open Interview Prep or choose what opens on launch. Interview Prep offers topic lessons and diagrams, an interview question bank with linked candidate reports, project walkthroughs, and local study progress.

- The generic curriculum lives in `interview/curriculum.json`. Rebuild the app from `htet/` with `python3 build.py` after editing the curriculum or frontend.
- Gemini explanations, typed mocks, and voice mocks use the existing app key (`SYNC_KEY`) and Gemini key (`GEMINI_API_KEY` or `GEMINI_KEY`). Voice requires the hosted app and microphone permission. Set `GEMINI_LIVE_MODEL` to override the default `gemini-4-live`.
- The server issues a short-lived Live token and the browser streams audio directly to Google. Study progress and feedback are saved in this browser. Interview audio and transcripts are kept out of app storage and HTET sync.
- Checks: `node --test test/interview.test.js`, `node htet/test.js`, and `node test/sync.test.js`.

## Haryana Police Constable (GD) (`police/`)
Page: `public/police.html`, built from the same `htet/src/*.js` screens as HTET with its own data (`D.exam` in `police/exam.json` holds the name, marks, time and pass mark). Open it from Settings -> Study workspace.
- **Papers** (`papers.json`, 27 of 100 questions, English): the 24 papers of 31 Oct, 1 Nov and 2 Nov 2021 (2 shifts a day, 4 different papers a shift), the 2 cancelled papers of 7 Aug 2021, and 25 Aug 2024. Each paper of 31 Oct to 2 Nov was printed as 6 shuffled booklets: a set is a question order and a key in `sets.json`, so answers are saved against the same question whichever set is open.
- **Questions** `questions/<paper>.json`, **explanations** `explain/<paper>.json`, tags in `tags.json`, topics in `syllabus.json`, Learn pages `revise/<topic>.html` (rules in `WRITING.md`; typing rules in `TYPING.md`).
- **Figures**: hard-to-redraw question figures are crops of the booklet in `figs/<paper>_<question>.webp`, made by `crop.py`; the build embeds them.
- **Keys**: HSSC's published keys, except the 2 papers of 7 Aug 2021, whose keys come from an exam website (`key: site` in `papers.json`). A key we think is wrong is kept, with a `Note:` in the explanation, and appears in Doubtful keys.
- **Storage**: progress is saved as `hpmock` in the browser and as its own document (`hp`) by `api/sync.js`, apart from HTET.
- **Build**: `cd police && python3 build.py` (`--draft` allows gaps). It fails on a missing explanation, Learn page or tag, a wrong label, or leftover HTET wording.
- **Checks**: `python3 check.py <paper>` (typed answers against the official key), `python3 lintpage.py <topic>` (Learn page rules).
- **Dated facts** (office holders, awards, repo rate, schemes) are as of 28 December 2026, mostly in `in-cur`, `in-eco`, `in-pol` and the `hr-*` pages. Refresh them before the exam.
- Booklet scans live in `police/work/` and are not committed.

## HTET PGT Computer Science mock (`htet/`)
- Page: `public/index.html` (self-contained, ~0.4 MB, questions are plain text, no paper images or PDFs). Progress is saved in the browser (localStorage), per address:
  use Settings -> Export / Import to move it between the local file and the Vercel URL.
- Tabs: Mocks, Revise, Progress, Settings. Theme matches the Family Money app (Pastel, Auto/Light/Dark). No page zoom (viewport, 16px inputs, iOS `gesturestart`).
- Revise: `htet/syllabus.json` is the official Level-III syllabus (BSEH HTET bulletin, Annexure-I), subject -> unit -> topic; every tag in `tags.py` belongs to exactly one topic (build asserts it).
  Notes: `htet/revise/<topic id>.html`, an HTML fragment (`h2`, `ul`, `table`, `pre`, `<p class="key">` for the must-know box, `<p class="src">` for sources). Rebuild after adding one.
  Hindi (14 pages, one per HIN tag) is checked against Kamta Prasad Guru, *हिंदी व्याकरण* (Hindi Wikisource, `पृष्ठ:हिंदी_व्याकरण.pdf/<page>`), the Central Hindi Directorate spelling standard and the NCF 2005 position paper on Indian languages; each page links the pages used. Where Guru differs from the school convention HTET follows, the page keeps the school version and says so in a `trap` box. Doubtful BSEH keys are flagged on the pages.
- Past questions in Learn: every topic's past-questions section shows one card per question (`pastQs`, `exq` and `pqcard` in `src/revise.js`), whichever way the note labels it (`HTET 2020 Q41` at the start of an `h3`, `p`, `.ex`, `.def`, `.trap` or `.nq`); a question the note leaves out gets its text from `explain/`.
  Tapping an option saves the answer as a practice attempt named `HTET questions: <topic>` (one per topic, day and device), so it syncs to MongoDB with the mocks and counts in Progress, spaced review and History. Answering again starts a new attempt.
- Header: `topbar` in `src/app.js` stays on screen on every page of both workspaces. Each workspace's `crumb()` gives the title and the page Back leads to; add new views there.
- Rebuild after editing `htet/src/*`, `htet/tags.py` or keys: `cd htet && uv run --with pillow python build.py`, then commit `public/index.html`.
- Checks: `node htet/test.js`; `uv run --with playwright python test/past_questions.py` (cards, saved answers, header); UI test: `htet/ui_test.py <scratch dir>`.
- Papers are named by HTET edition: "2024" was held in July 2025 (code 5321). July 2026 (code 7319) is complete but unofficial: Q1-90 (the common part) are typed into `htet/fixed/2026.json` from the PGT Hindi Set B booklet of the same shift, keyed by our own solutions in `keys.json["2026"]` (BSEH's final key needs a candidate login); Q91-150 come from the CS Set A booklet via a YouTube video (`htet/2026_questions.txt`, the video instructor's answers). Swap in the official key when it is available.
- Question text: `htet/text.json` (auto-extracted English) overridden by `htet/fixed/<year>.json` (checked/typed, incl. Hindi); 2024 Q51-60 poem in `htet/passages.json`. `htet/crops/` (page images, used only to check text) is not committed.
- 26 December 2026 (`2026d`): all 150 questions, typed in `htet/fixed/2026d.json`. The key is our own checked one (unofficial), because BSEH had not published one by 28 December 2026. It differs from the coaching site's key on Q6, Q31, Q36 and Q88; doubtful answers have a `Note:`. The key is the `a` field of each question in that file: replace it when the official key is out.
- Sets: `htet/sets.json` (made by `setkeys.py`) holds the official keys of the other sets. A set can be taken in its own question order only when its booklet was found; the rest show the key alone.
- Re-cropping questions (`seg.py`, `crop.py`) needs the source PDFs in `~/Downloads/HTET/Question_Papers/`.
- Deploy: import the repo in Vercel, framework "Other", no build command, output directory `public` (already in `vercel.json`).

## Explanations
Every question has an **Explain** button (View, practice answers, result review) that opens a side panel: a checked offline explanation, links to its Revise topic and to practise the same topic, and, when AI is on, "Explain in detail with AI" (full solution, fast exam method, why the others are wrong).
- Text: `htet/explain/<year>.json`, `{"<year>_<n>": "**Answer: C) ...**\n...\n**Fast way:** ...\n**Trap:** ..."}` (Hindi: `**उत्तर: C) ...**`, `**शीघ्र विधि:**`, `**सावधानी:**`). `**bold**`, `- ` bullets and line breaks are allowed.
- The build checks that each first line names the keyed answer, and prints how many questions still need one. Add one for every new question.
- Written from the official key, maths recomputed, and facts checked (Haryana GK: government sites; MS Office: support.microsoft.com; Hindi: the Revise notes / Kamta Prasad Guru). A `Note:`/`टिप्पणी:` marks a doubtful BSEH key.

## AI study tools (need AI on)
- **Why I lost marks** (result screen): AI reads the wrong answers and gives 5 fixes; the Revise links are worked out in the app from the topics lost.
- **Quiz me** (Revise topic): 5 new HTET-style questions as JSON, answered in the panel. AI-written, so check odd ones against the notes.
- **Today's plan** (Home): from mock accuracy, weak topics and unticked Revise topics; saved for the day (Make a new plan to redo).
- **Doubtful keys** (Progress): every `Note:`/`टिप्पणी:` in the explanations, the 2026 answer notes, and questions where "Explain in detail with AI" wrote `Doubtful key:` (saved in this browser).
- Server modes in `api/ai.js`: `explain`, `review`, `quiz` (JSON), `plan`; no mode = short answers and follow-ups. Check: `htet/ai_test.py` (stubbed API).

## Cloud sync
`api/sync.js` is a Vercel Function that merges finished mocks into MongoDB Atlas (database `htet`, collection `state`).
- Variables, in `.env` locally and in Vercel (Settings -> Environment Variables): `MONGOURL`, `SYNC_KEY` (long random string).
- Atlas -> Network Access must allow `0.0.0.0/0`, so use a long database password.
- On one device: Settings -> Cloud sync -> enter the `SYNC_KEY`, then **Copy setup link** (`/#setup=<key>`) and open it once on each other device.
- Syncs finished mocks and Revise ticks (`done`: newest tick or untick per topic wins).
- Syncs on page load, after each finished mock, on returning to the app and on reconnecting.
- Checks: `node test/sync.test.js`.

## AI help
`api/ai.js` answers "Ask AI" (under any shown answer, and on Revise topics) through Gemini `generateContent`, using the same `SYNC_KEY` for access.
- Variables: `GEMINI_API_KEY` (free at aistudio.google.com; `GEMINI_KEY` also works), optional `GEMINI_MODEL` (default `gemini-3.6-flash`).
