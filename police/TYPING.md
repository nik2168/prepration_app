# How to type a police paper

The scan is in `work/pages/<paper id>/p01.png ...` (bilingual booklet, English column left). A page may be missing, doubled, rotated or out of order: go by question numbers. Read each page image once, at full size, and crop only what you cannot read. If the English is cut off or missing, translate the Hindi column and set `note` to "English partly missing in the scan; completed from the Hindi."
The 2024 booklet prints a fifth option, (E) Not attempted, under every question: leave it out.

You turn one shift's booklet into two files. English only, except Hindi-language questions (kept in Hindi). Digits are always 0-9, never Devanagari digits.

## questions/<paper id>.json
`{"1": {"s": "question", "o": ["opt A","opt B","opt C","opt D"], "t": "R.ran", "a": [4]}, ... "100": {...}}`
- `s`, `o`: the English text as printed in the booklet, in the booklet's own question and option order. Keep printed mistakes. Emphasised words: `[[not]]`. Maths: `x^2`, `√(3)`, `1/2`, `15C3`, `H₂SO₄`. Blank: `______`. Line breaks `\n` for statements and lists. Directions shared by several questions are repeated in each.
- `t`: one tag from tags.json (`top`). A Haryana-specific question gets an `H.` tag, whatever the subject.
- `a`: right option numbers (1 = A) **for this option order**, or `"*"` if everyone got the mark.
- `f` (optional): the question's figure as inline `<svg viewBox="...">`. Redraw it exactly: count lines, positions and orientation. Classes only, no colours: `bx` box, `ab` highlighted box, `ln` grey line, `al` accent line, `a` accent text, `m` muted text; plain `<text>` is ink. For outline shapes use `class="ln" fill="none"`. No `href`, `<script>` or `<style>`.
- `of` (optional): four small svgs when the options are figures; `o` then holds short plain descriptions of each.
- `note` (optional): one line when something is wrong with the question (unreadable word, misprint, translated text).

## Key
For the October and November 2021 papers `a` is **HSSC's official key**: `python3 -I key.py <paper id>` prints it. The Hindi column of the scan also has HSSC's answer shaded grey; ticks and pen marks are a candidate's guesses, ignore them.
Your job is to explain why that answer is right. Work every maths and reasoning question out. If your result differs, first re-read the question and the options (a misread digit is the usual cause), then look for the rule the setter had in mind.
- If the key is really wrong or a second option is as good, keep `a` as the key and add `**Note:** ...` with what is actually right and why.
- If the shaded option and key.py differ, say so in your report.

## explain/<paper id>.json
`{"<paper id>_1": "**Answer: D) 17th**\n**Why:** ...\n**Fast way:** ...\n**Trap:** ..."}`
- The first line names exactly the keyed letters: `**Answer: B or C) ...**` if two. Hindi questions: `**उत्तर: C) ...**`, `**शीघ्र विधि:**`, `**सावधानी:**`, `**टिप्पणी:**`.
- **Why**: teach the fact or method in simple words, with full working for maths and reasoning (every step, as `- ` bullets). For a fact, add one or two linked facts the exam could ask next.
- **Fast way**: the exam trick or memory hook. **Trap**: the tempting wrong option and why. 60 to 130 words in all.
- Laws: the papers use IPC, CrPC and the Evidence Act. Also give the matching section of the new laws (BNS, BNSS, BSA, in force since 1 July 2024), only when you are certain of it.
- Time-bound facts (office holders, ranks, records): explain the answer as of 2021 and say if it has changed.
