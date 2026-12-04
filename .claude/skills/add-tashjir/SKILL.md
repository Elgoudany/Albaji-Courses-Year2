---
name: add-tashjir
description: Add a tashjir (تشجير, a tree diagram / mind map of one lesson) to the Albaji Courses Year 2 app. Use when the user says "add a tashjir", sends lesson notes, a transcript, a screenshot, a photo or a PDF of a course, or asks which tashjirs are missing. Reads the input first and reports what it understood (subject, lesson, title) for confirmation, then builds the tree, inserts it in index.html, and verifies it is displayed.
---

# add-tashjir

**What a tashjir is:** a tree diagram of one lesson (root = lesson title, branches = headings, leaves = points, examples marked separately). In English: *tree diagram* / *mind map*.

The app is a single static page, `index.html`. All data lives in the `SUBJECTS` array:
`{id, name, weeks:[...], tashjirs:{ <lessonNo>:{title, tree:[...]} }}`.
A lesson shows as "تم التشجير" as soon as `tashjirs[lessonNo]` exists. Nothing else to wire.

## Unlock schedule (how lessons appear in the app)

A new lesson per subject appears every week, **at midnight on that subject's weekday** (`SCHEDULE_DAY` in `index.html`):
Mon مصطلح الحديث (mustalah), Tue التجويد (tajwid), Wed التوحيد والعقيدة (tawhid), Thu النحو (nahw), Fri التزكية والأخلاق (tazkiya), Sat الفقه (fiqh), Sun أصول الفقه (usul).
Weeks start on Monday. A lesson that is not unlocked yet is not in the app and is **not counted as missing**; `status.js` lists it separately with its unlock date. If a lesson is built before it unlocks, it is stored but only displays on its day.

## Step 1: show the state

```bash
node .claude/skills/add-tashjir/status.js
```

Show the user the missing lessons (subject, lesson number, week), and the lessons still locked with their unlock day. `status.js --date YYYY-MM-DD` simulates another day. If they already named the lesson, skip to step 2.

## Step 2: take the content, read it, and confirm before building

The user's first message may be just the content (screenshot, photo, PDF, notes, transcript) with no other detail. Do not ask for the fields up front. **Read the content first**, then infer everything you can from it.

Fields to determine:
1. **Subject**: one of `usul` (أصول الفقه), `mustalah` (مصطلح الحديث), `tajwid` (التجويد), `tawhid` (التوحيد والعقيدة), `nahw` (النحو), `tazkiya` (التزكية والأخلاق), `fiqh` (الفقه).
2. **Lesson number**: the app's number (from the status list), not the week number. If the content shows a lesson/week number or date, map it with `status.js` (it prints lesson number and week for each missing lesson). If several lessons are missing for that subject and the content doesn't say which, that is a gap.
3. **Lesson title** in Arabic. Take it from the content if shown; otherwise propose one derived from the content and mark it "proposed".
4. **Content**: what you read, summarised.
5. **Replace or new**: whether a tashjir already exists for that lesson (check `status.js`); if it does, flag it and ask whether to replace.

Then reply with a **reading report**, before building anything, in this shape:

- **Read from your input**: what the input is (type, pages/images count, language), and how legible it was. Quote anything you were unsure of (blurry words, cut-off lines) instead of guessing.
- **Detected**: subject, lesson number, title, each with where it came from (e.g. "title: top of the page") and a status: ✅ read directly, 🟡 inferred / proposed, ❌ not found.
- **Outline preview**: the main headings you found (top-level branches only), so the user can see you understood the structure.
- **Summary plan**: say that the build will include both versions (full tree + one-page summary), or that the lesson is short enough for the summary to be the same file as the full lesson (decided with `fit.js` after the full tree is built).
- **Verdict**: if every field is ✅ or an acceptable 🟡 and nothing is unreadable, say plainly "We're good" and ask only for a go-ahead (a bare "yes" is enough). Otherwise list exactly what is missing or unclear, as short numbered questions, so the user can answer in one reply.

Then **stop and wait**. Do not build the tree, write files or call `insert.js` until the user confirms or completes the missing fields. If their reply still leaves a gap, report again what is left, briefly. Never guess the subject or lesson number.

## Step 3: build the tree (only after the user confirmed step 2)

Write the tree to a scratch JSON file (outside the repo), `{"title": "...", "tree": [...], "summary": [...]}`. Both trees use the same node format. `summary` is required unless the full tree already fits one readable page (see "The one-page summary" below).

Node format, same as the existing data: `["النص", kind, children]`
- `["نص"]`: plain leaf or point.
- `["نص","h",[...]]`: heading with children (kind `h`).
- `["نص","x"]`: example (kind `x`), always a leaf.

Rules, to match the existing tashjirs (open one of them in `index.html` for the style, e.g. `usul` lesson 3):
- Arabic only, the user's own vocabulary from the source. Never add content the source does not contain.
- Top-level branches = the lesson's main headings (they get the 5 branch colors automatically). Usually 3 to 8.
- One idea per node, short; keep a definition as one node, with its sub-points as children.
- Quran verses as ﴿...﴾, hadith as «...», keep the source wording.
- Put examples in `"x"` nodes right after the point they illustrate.
- End with a summary branch (خلاصة ...) when the lesson has one.
- Depth rarely beyond 5.

### The summary (`summary`) and the two modes of the app

The app has two modes, chosen on the front page: **الملخصات** (summaries) and **الدروس المفصلة** (full lessons). Each lesson has two PDFs, from the lesson page, the subject page, "تحديد وتحميل" and "تحميل الكل" (all show pages and approximate MB before downloading).
- Full mode shows/exports `tree`.
- Summary mode shows/exports `summary` when the lesson has one; **otherwise it is the same file as the full lesson** (the app labels it "الملخص = الدرس نفسه"). Nothing is cut automatically.

So for each new lesson decide whether it needs a written summary: run `node .claude/skills/add-tashjir/fit.js <subject-id> <lesson-no>` after inserting the full tree. If it says "OK une page" (62% or more), no summary is needed. If "TROP PETIT", write one:
- Same node format as `tree`, about **25 to 45 nodes**, depth 3 at most, no `"x"` example nodes (a short verse or phrase may stay inside a leaf).
- Keep: definitions, the lists and categories, the rulings with their key condition, the main disagreement and the chosen view, and the mnemonic or the summary line of the lesson.
- Shorten each leaf to a short phrase (aim under about 12 words); drop explanations, I'rab details, long hadiths and anecdotes.
- Same Arabic wording as the full tree, never new content.
- Check with `fit.js` that the summary gives 62% or more, and with `outline.js <subject-id> <lesson-no>` that it is stored (the title line shows "a déjà un résumé").
- To add or replace the summary of an existing lesson: `node .claude/skills/add-tashjir/set-summary.js <subject-id> <lesson-no> <summary.json>` (the file holds just the summary array).

## Step 4: insert

```bash
node .claude/skills/add-tashjir/insert.js <subject-id> <lesson-no> <file.json>            # new
node .claude/skills/add-tashjir/insert.js <subject-id> <lesson-no> <file.json> --replace  # overwrite existing
```

The script validates the JSON, stores the optional `summary` next to the tree, refuses to overwrite without `--replace`, inserts at the right place in the right subject, and checks that the page script still evaluates and contains the lesson. Add `--dry` to test without writing.

## Step 5: verify it is displayed in its place

```bash
node .claude/skills/add-tashjir/status.js    # the lesson must no longer be listed as missing
```

Then render it with Playwright (preinstalled) and look at the screenshot (also open the lesson in both modes, click "تحميل الملخص PDF" and check that it gives one readable page):

```js
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1100,height:900}});
await p.goto('file:///home/user/Albaji-Courses-Year2/index.html#<subject-id>-<lesson-no>');
await p.waitForTimeout(800);await p.screenshot({path:'<scratchpad>/check.png',fullPage:true});await b.close();})();
```

Confirm: the subject page shows "تم التشجير" on that lesson, the tree opens, and nothing is cut off. Fix and re-run with `--replace` if not.

## Step 6: deliver (always to main)

The user's standing instruction: **after building, always push the tashjir to `main`** (the app is published from main with GitHub Pages, so this is what makes it live). Do not wait to be asked and do not open a PR.

1. Commit with a message like `Add tashjir: <subject>, lesson <n>`.
2. `git fetch origin main`, then bring main's latest into the working branch (`git merge --no-edit origin/main`; never force-push, never rewrite history). Re-run `status.js` if a merge touched `index.html`.
3. Push: `git push origin HEAD:main` (retry network errors up to 4 times with backoff), and also push the working branch.
4. Tell the user which lesson is now live, whether it got a written summary or the summary is the same file as the full lesson (with the `fit.js` percentages), and which lessons are still missing.

The service worker is network-first, so no cache bump is needed.
