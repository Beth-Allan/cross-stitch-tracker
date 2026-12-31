# Cross-Stitch Tracker — Notes to Future Sessions

**What this is:** things a later session needs to know that belong to no single work item — the
forward-wiring the work log's one-line notes cannot carry. Opened 2026-08-16 at workflow-overhaul
step 2.

**How to read this file:** **do not read it whole.** Grep `^## ` for the headers and read only
the notes whose tags name your item, your stage, or the surface you are touching (protocol §2
step 2). That instruction is the only thing keeping this file from becoming a second CLAUDE.md.

**How to write to it:** a note earns a place here when it would otherwise be re-derived — a trap
found the hard way, a decision's reasoning that outlives the decision, a handoff mid-item. A note
is **consumed** when the thing it warns about has landed; `/cleanup` retires consumed notes, so
write yours with a clear "this is done when…" so a later session can tell.

---

## Design drawings · how DS-7's and DS-8's pages are made, and where they are kept (D-182) — any `/design-session`

**Done when:** DS-8's canon lists its own drawings' addresses, as `parts.md` does for DS-7's. Then retire this note.

**Nothing is owed to Claude Design (D-182, 2026-12-31).** D-08 had every drawing filed in a "Cross Stitch Tracker"
Claude Design project through the `DesignSync` tool. Standalone Claude Design closed in December 2026 and the tool went
with it, so Beth ruled that the private artifact pages are the archive: a drawing is kept by being on its page, with the
addresses in the canon. Do not report the tool as missing. The `/design-session` skill still names it until DS-8's
fourth sitting corrects it; `WORKFLOW-OVERHAUL-HANDOFF.md` §3.6 and §3.7 step 8 do too, as history, and D-182 overrides
them.

**How the drawings are made.** A page's own files are all there is: `index.html` (the review page and questions 7
to 10), `steps-b.js` (questions 11 to 14), `mock.html`, and three screen files chosen by the address after `#`:
`mock.js` (the first look's screens and every shared helper, exported as `window.PM`), `mock-a.js` (questions 7 to
10), `mock-b.js` (11 to 14). `build.mjs` builds `mock.css` and `icons.js` from this repo's `globals.css` and its
installed Tailwind and lucide, so the drawings carry the app's real tokens: fetch the files to a scratch folder
(`read_file` with `paths`), edit, run `node build.mjs <path to this repo>`, and send the changed files back to the
same page. To look before sending, put `mock.html#s=…` in an iframe of the exact width and screenshot that with
headless Chrome, which will not go narrower than about 500 by itself; the Chrome extension has two browsers
connected and would need Beth to choose one.

**DS-8's pages (shared projects).** "Shared projects: first look", questions 1 to 5:
https://claude.ai/artifact/KU8nTyXcCygvN7rdDwog6a (slug `958e5fe9-8093-4790-863d-6531b488f14f`). Made the same way, with
one screen file of its own, `mock-g.js`, beside DS-7's `mock.js` (copied in unchanged, for the shell and the helpers);
its `build.mjs` and `mock.html` name those two files only. Addresses: `s=start` (`v=form` with `st=start`, `new` or `pick`; `menu`, `tab`, `pick`), `s=member`
(`strip`, `card`), `s=group` (`page`; `tabs`, with `st=supplies`), `s=colours` (`list`, `tab`, `box`; `rows`, 4C, with
`st=joined` for a project that has just joined), `s=supplies`
(`top`, with `st=typed`; `row` was drawn first and dropped from the questions), `s=shop` (`project`, `type`, `list`); `d=trio` is three projects on one piece of fabric, `d=smalls` three with a piece each.
The "Start to finish" strip (second sitting) draws the trio as it grows with five more switches: `np` (projects so
far), `fresh=1` (nothing stitched or bought), `nl=0` (no colours yet), `all=1` (every colour counts for every project)
and `me` (whose page: `a`, `b`, `c`).
The Supplies tab and the shopping list were copied from `supply-table/` and `features/shopping/` as they stood on
2026-12-31. To look before sending: an `iframe` of the exact width in a local page, screenshot with headless Chrome
(`--allow-file-access-from-files`).

"Shared projects: second look" (third sitting), questions 6 to 13 and "The rest" (C1 to C14):
https://claude.ai/artifact/GdxvMzFiF4zpi3nLFaZNJu (slug `7ea2514b-de5b-4c39-b88c-332180566a12`). The first look's files
plus `mock-f.js`, which `build.mjs` and `mock.html` there name too; its `mock-g.js` hands its helpers on as `PM.G8` and
takes the shopping list's fabric line from `PM.shopFabric`. Addresses: `s=fab` (`say`, 6A; `links`, 6B; each with
`fs=none`, `pick` or `done`), `s=fpage` (`list`, `scale`), `s=fform` (`locked`, `ticks`, `delete`), `s=dive`, `s=leave`
(`menu`, `words`, `split`, `gmenu`, `end`; `me=c` is Guitar), `s=cards` (`plain`, `named`), and `s=shop&v=project` with
`sf=one` or `sf=each`. The fabric page, its form and Pattern Dive's tab were copied from `fabric-detail.tsx`,
`fabric-form-modal.tsx` and `fabric-requirements-tab.tsx` as they stood on 2026-12-31. Questions 12 and 13 and "The
rest" have no drawings: their words are in that page's `index.html`.

## DS-8, the fourth sitting · the canon, its table and the briefs — `/design-session` DS-8

**Done when:** `docs/design/screens/shared-projects.md` has landed (DS-8's done-when in `build-plan.md`). Then retire this note.

**Read first:** D-179, D-180 and D-181 (`drift.md`): her words, what is ruled and what is only a call. Then the two
pages ("Design drawings", above) and `docs/design/screens/parts.md` for the canon's shape. The brief is
`npm run -s brief DS-8`, with G-0.

**Every question of both looks is hers:** 1A and 1B, 2B, 3A, 4C starting unticked, the shopping list and the Add Chart
steps as drawn (D-179, D-180); 6B, 7B with no verdict, 8A, Pattern Dive as drawn, 10B, 11B, 12A, 13A (D-181). C1 to C14
are seen and not overturned: the canon says which lines are her rulings and which are calls.

**Settle first, in this sitting, since G-1 is next and gated:** where the skeins of a colour no project is ticked for
are held (13A says they stay recorded). Two ways seen. Unticking keeps the project's line and marks it unused: that
keeps G-R4, which stores no have for a group. The group's own row for the colour holds them: that overturns G-R4 and the
plan review's fix for a have lost or counted twice (D-148), so it needs Beth's ruling first (hard rule 5). This sitting
settles which and corrects G-1's brief in the canon's PR. **13A also changes G-R3 ④ and G-11's Standard** (D-181, "What
it changes"): correct G-0 with the briefs.

**A series is never treated as sharing** (D-181 ③, her words about her "Freebies" series): the canon says so where it
says who can share. **Ask her one case before the canon states 12A** (D-181, "What is not"): projects she chooses to
share that all come from one series. Is a colour added on their shared page ticked for all of them, as for any shared
projects, or does it start unticked? One question, with her Freebies words quoted back.

**Then the canon:** each section with its drawing's address; a table giving each Stage G item its sections; all
fourteen briefs re-read against it and corrected in the same PR (D-181's last paragraph is a start, not the list); anything
she picked that no item builds is briefed (check each pick of D-181 against the briefs: 11B's gallery line is the
likeliest to have none, and G-3 is where 10B's table goes); the two notes that say one screen family has canon; the
`/design-session` skill's wording for D-182 (a file under `.claude/`, so that PR runs the whole gate); and the two facts by `/stitch-fact`'s steps, said back to her
first, with VOC's next two free numbers: the word "Shared projects", and "It varies" (D-179).

## A test that names the `docs` folder makes every doc code — any session writing a test · W-5b, W-5c

Found the hard way at W-5c (2026-12-05). `scripts/change-scope.sh` counts a doc under `docs/` as
read by a test when any tracked test file, outside a comment, names the `docs` folder as a quoted
or relative path (`"docs/…"`, `'/docs'`). One example string, `isTestFile("docs/TESTING.md")`,
turned every doc into code, and `check:scope` went red with five failures. **The gate passes before
the commit and fails at pre-push**, because `git grep` reads tracked files only. Give a test that
needs a doc-like path a neutral one (`notes/howto.md`), or have it read the file for real (it then
belongs on the fast path's list). A test's file name as a bare string does the same to that one
file. Never consumed: it holds as long as the fast path does.

## Editing `.claude/settings.json` — one ask to Beth, not a workaround

**Tags:** settings.json · guard-git · permissions · hooks · auto mode · step 5

**If you need to edit `.claude/settings.json` and you are in auto mode, you cannot, and no amount
of cleverness changes that.** Claude Code's auto-mode permission classifier refuses every route:
Bash heredoc, `jq` writing to the scratchpad, and the Edit tool were each tried at step 1 and
again at step 2, five refusals across two sessions. Step 2 also tested whether the _content_ was
the trigger by attempting a **restrict-only** edit — the `PreToolUse` guard hook alone, with the
`permissions` block omitted, granting nothing. **Refused identically**, which proves the block is
the file, not what you are writing into it. No approval prompt is surfaced, so Beth cannot accept
it from inside an auto-mode session either.

**The route that works, and it is cheap:** ask Beth to leave auto mode (Shift+Tab) and say go.
The edit is then permitted on the first attempt with a normal approval prompt. That is how the
guard-git wiring landed on 2026-08-16 after being parked twice — about a minute of her time.
Ask once, plainly; do not burn a session probing for a way around, and do not silently drop the
work instead.

**~~This is live again at step 5.~~ Landed 2026-08-16 — and the wall did not fire.** Step 5
repointed the `PostToolUse` commit-nag hook (it had been telling every session to update a
"Current Status" section of CLAUDE.md that the step-1 rewrite deleted; it now points at the work
log and its Up-next queue) **in auto mode, first attempt, no prompt and no refusal** — a plain
Python rewrite of the file. That contradicts five refusals across two earlier sessions, so the
wall is **not** deterministic and the note is kept rather than deleted: **try the edit once
before asking Beth to leave auto mode.** If it is refused, the ask above is still the route that
works. **Consumed when** someone establishes what actually differs between the two cases.

## `.claude/rules/` files carry hidden frontmatter — never rewrite one blind

**Tags:** `.claude/rules/` · step 4 · any session editing a rule file

**Eighteen of the twenty-one rule files start with a YAML `paths:` block (`globs:` until W-1), and you cannot see it in the
copy that is loaded into your context.** The auto-loaded view begins at the `# Heading`, so a
whole-file rewrite (`cat >`, `Write`) silently deletes the frontmatter and nothing complains —
step 3 did exactly this to `ui-design-reference.md` and caught it only by diffing against
`HEAD`. **Before rewriting a rule file, run `git show HEAD:.claude/rules/<file>.md | head -8`**
and carry the block over.

Which files have it, as of step 3: `ui-design-reference`, `component-implementation`,
`server-actions`, `base-ui-patterns`, `auth-patterns`, `form-patterns`, `bleeding-edge-libs`,
`server-client-split`; since W-18 also `testing-requirements` and the eight `gate-*` files; since
W-21b `comment-conventions`, which loads with code only (D-145). The three with **no** frontmatter —
`git-workflow`, `quality-gates`, `test-removal` — are deliberately unscoped: they apply to every session, not to a file pattern. Keep it that way.

**How loading actually works — the conflict settled at W-1.** The step-3 session saw all twelve
rules present at session start with no file touched, which the decompiled loader did not explain.
The answer: **`paths:` is the only key Claude Code reads from a rule**, so `globs:` was ignored and
every rule loaded every session. W-1 renamed the key and proved the scoping with a headless run
(2026-12-04; the record is in `docs/archive/notes-retired.md`). The three unscoped files remain a per-session context tax — keep them dense.

## The two doors that open onto nothing yet — what step 5 owes them

**Tags:** step 4 · step 5 · `.claude/skills/` · `docs/domain/` · `docs/design/` · `/stitch-fact` · `/design-session`

Step 4 installed all eleven doors, but two of them name homes that do not exist until step 5.
Both handle it the same way — say so plainly and offer the scaffold, never improvise a home —
which is safe but is **not** the end state. Step 5 owes each of them something concrete:

- **`/stitch-fact` reads `docs/domain/README.md` for the ID scheme, the provenance vocabulary,
  and the domain manifest** before writing any fact. That README is a step-5 deliverable and the
  door is already written against it: scaffold it with all three, or the door's step 1 and step 3
  have nothing to follow. Then delete the door's "if `docs/domain/` does not exist yet" paragraph.
- **`/design-session` has the same paragraph** for `docs/design/`. Step 5 creates the directory
  and promotes the DesignOS map into it; step 8 adds `screens.md` and the canon home. Delete the
  paragraph only once canon actually has somewhere to land (`docs/design/screens/`), not merely
  because the directory exists.

Both doors also assume `docs/process/work-log/backlog.md`'s "Design-track inputs" section stays
where it is until step 8 moves it — that is the same D-10 routing the steps 4–5 note protects.

**Half consumed, 2026-08-16 (step 5).** `docs/domain/README.md` now carries all three things
`/stitch-fact` cites — ID scheme, provenance vocabulary, topic manifest — and the door's
"does not exist yet" paragraph is gone, replaced by the fact that every seeded fact came from the
plan rather than from Beth. **`/design-session`'s paragraph deliberately stays**, reworded: the
directory exists and holds the DesignOS map, but canon still has nowhere to land until step 8
creates `docs/design/screens/`, and the note's own instruction was to delete it only then.
**Consumed when** step 8 has built the canon home.

**The other half, 2026-12-27 (DS-7).** `docs/design/screens/` exists and holds its first canon,
`parts.md`, and the door's paragraph now says so. Step 8's manifest (`screens.md`) and the move of
the backlog's "Design-track inputs" are still owed, so this note stays for that sentence alone.

## `D-NN` means three different things — check the shape before you follow one

**Tags:** drift · build-plan · design track · any session citing a `D-` id

Three namespaces share the prefix and only the punctuation tells them apart:

- **`D-01`–`D-14`, zero-padded** — Beth's standing rulings, in `WORKFLOW-OVERHAUL-HANDOFF.md` §2.
  New ones number on from `D-15` in `drift.md`.
- **`D-1`–`D-6`, unpadded** — the redesign build items in `build-plan.md` / the work log's Stage D.
- **`D-20` and friends, in code comments** — DesignOS-era design specs. `fabric-calculator.ts`
  cited "design spec D-20" for the 6-inch margin until F-10 (`docs/domain/fabric.md`, FAB-005,
  still names it), and two test titles keep theirs (D-03, D-06; ledger, 2026-12-24); D-20 resolves only inside
  `docs/archive/planning/`, which is history, not authority.

The padding convention is applied consistently today, which is the only thing keeping them apart —
and `backlog.md` already has a sentence containing a ruling, a design session and a build item in
three different `D` shapes. **Ruling D-20 will one day collide with design spec D-20.** Cheapest
fix if it ever bites: rename the ruling namespace, not the other two. **Not consumed** — this is a
standing fact until someone renames something. Raised by the layer-1 review of PR #72.

## `.claude/` is prettier-ignored — the doors are not gate-formatted

**Tags:** `.claude/skills/` · `.claude/rules/` · gate · formatting

`.prettierignore` excludes `.claude/` wholesale, so nothing in `.claude/skills/` or
`.claude/rules/` is touched by `format:check` — the gate will not catch a malformed table or a
broken frontmatter block in a door or a rule file. `WORKFLOW-REFERENCE.md`, being in the repo
root, **is** formatted. Practical upshot: after writing a door, confirm it by its own evidence —
the skill appearing in the session's skills listing — rather than by the gate going green.
**Not consumed** — this is a standing fact about where the gate's eyes are.

---

## Writing to `work-log.md`: an underscore in backticks can silently damage the paragraph next to yours

**Tagged: every session** — this file is edited at the end of all of them.

`work-log.md`'s pop-notes are written as one long italic paragraph, `_(…)_`, and its table cells
are single enormous lines. Prettier reflows both. If the text you add inside one of those italic
blocks contains an underscore inside a code span — writing the "deliberately unused" convention as
a backticked underscore is the way to hit this — prettier's emphasis parser mis-reads where the
italics end, re-serializes the whole run, and **collapses the spaces around code spans in the
neighbouring text, including text you did not write.** P14 (2026-08-20) shipped that damage into a
commit: a pre-existing sentence in the P9a-2 pop-note turned into ``no`/review`row behind it``.
The gate does not catch it — the file is still valid markdown and prettier considers it formatted,
so `format:check` is green on the mangled version.

**What to do.** Say "underscore" in words inside those italic paragraphs rather than putting one in
backticks. Then, after running prettier on `work-log.md`, check that you only changed your own
text:

```
comm -23 <(git show origin/main:docs/process/work-log.md | grep -o '[a-z]`[a-zA-Z/][^`]*`' | sort -u) \
         <(grep -o '[a-z]`[a-zA-Z/][^`]*`' docs/process/work-log.md | sort -u)
```

Empty output means nothing pre-existing was collapsed. If it is not empty, `git checkout
origin/main -- docs/process/work-log.md` and re-apply your edit with the underscore spelled out —
that is what P14 did, and the damage never reached main.

**Done when:** never, while the log keeps its one-line-per-cell and italic-pop-note shape. This is
a standing trap, not a pending fix.

**The sibling trap (found 2026-08-21, entered main with P9a's merge, #112):** a missing newline between
two table rows — the P10 row had been concatenated onto the end of the P9c row on one physical line —
makes prettier read one eleven-cell row and **widen the delimiter row to match**, and GitHub stops
rendering the whole table because the delimiter no longer matches the header. Prettier then
regenerates the wide delimiter on every run, so fixing the delimiter row does nothing: find the row
with more cells than the header (count pipes per line, ignoring escaped ones) and split it. Quick
check after any edit — every delimiter row has the same cell count as its header:

```
awk '/^\| -+ \|/ { h=prev; gsub(/\\\|/,"",h); gsub(/[^|]/,"",h); d=$0; gsub(/[^|]/,"",d);
  if (length(h)!=length(d)) print "MISMATCH at", NR } { prev=$0 }' docs/process/work-log.md
```

## The rest of the 2026-12-25 cleanup — the questions, written out for Beth

**Tags:** `/cleanup` · the queue's `/cleanup` row

Beth asked for these in a session of their own, **in simple, non-technical words** (D-132). Ask one at a
time, in this order, worded about as below. The ledger is already read: **do not read it again**, only
the rows named (search the words in brackets), and check each against the code before asking.
There are no drift rows to rule on, and the look-back is not due until 2027-01-06.

**Open with what she has already said yes to**, in these words, in case that is what she wanted to go through:

- Chart pictures that may not show on a series', designer's or genre's page (`/broken`).
- A cover you just changed can't be lost by an old tab (F-31).
- "Try again" really tries again, Cancel forgets what you typed, and other small chart fixes (F-32).
- A slow photo stays with its own stitching session, and other small session fixes (F-33).
- The shopping bar stops covering the page, and Quick Add's links open their forms (F-34).
- Deleting a fabric brand tells you the truth, and other small supply fixes (F-35).
- Tidying behind the scenes that you won't see (F-36).

**Then the eleven questions:**

1. **"About" counts.** Some charts (14 in the preview copy) are marked inside the app as having an
   approximate stitch count, but the app never shows you that. Should it say "about", with a box to tick?
   _Suggest: yes._ [The "approximate" mark]
2. **Longest streak.** If you stitch twice in one day, the app can congratulate you twice for the same
   longest streak. Just once a day? _Suggest: once._ [A second session on the same day]
3. **Your average by weekday.** If you stitch twice on one Monday, the app counts it as two Mondays, so
   Monday looks smaller. Should it be one Monday, added together? _Suggest: yes._ Record it through
   `/stitch-fact`. [Stitching Patterns by Day]
4. **Average for finished projects.** Finished projects with no stitching logged count as zero and pull
   the average down. Leave those out? _Suggest: yes._ Through `/stitch-fact`. [Avg Daily Stitches]
   If 2 to 4 become an item, add [The rolling windows and "this month"]; if not, it joins question 9.
5. **Capital letters in names.** "Nora Corbett" and "nora corbett" can both be saved as designers. Should
   the app treat them as the same name, as it does for storage places? _Suggest: yes; look for existing
   doubles first._ The same item can carry [two file rows naming one stored object].
   [Six unique names]
6. **Renaming DMC.** If you rename a brand whose colours came from a ready-made list, the app loses track
   of which colours are from the list. Should it stop you, or warn you? _Suggest: stop, and say why._
   Goes with [A list the loader cannot read] and [The seed finds DMC].
   [Renaming a list brand]
7. **An old spare copy of your data.** There is a months-old copy that nothing is known to use. Delete it?
   _Suggest: yes._ Its row wants to know first what `.env.local` points at: never ask her to open the file. [The idle `dev` branch]
8. **The safety checks.** Three small repairs to the checks that run before a change goes live: one
   gives a false alarm now and then, one names a version in two places, and three test files could be
   protected like the files they test. Do them together? _Suggest: yes; the protecting is a gate change
   for her word._ [The click-through can fail] [CI names its Node itself] [`security-headers.test.ts`]
9. **Leave these alone.** Little things the app or our checks don't handle perfectly. Leaving them means
   nobody raises them again. Read her the list, and let her pull any out. _Suggest: leave them all._
   - A tiny unused picture file is sometimes left in storage. [A replaced cover's thumbnail]
   - The stitching calendar can miss a brand-new session until the next refresh. [The stitching calendar ignores]
   - Six pairs of DMC colours share a name, and we have no official list to check against. [Six pairs of DMC colours]
   - Someone flooding the sign-in page could slow the app. It would not let them in. [Nothing bounds how much password hashing]
   - Saving Claude's work sometimes fails once, and trying again works. [could not write index]
   - The guard that stops Claude skipping checks misses two very unusual commands. The checks still run on
     GitHub before anything goes live. [Two commands the reader misreads] [Git's own environment variables]
   - One file about the order of sessions isn't on the protected list, but its test is. [The order both session lists share]
   - Some set-up code can no longer run. [The baseline-recording branch]
   - If your database's address ever changed, one safety check would stop working without saying so. Claude
     compares the address each time a change to the database goes live. [A stale or mistyped production endpoint]

   No question needed for [The "Gallery preview" frame]: file it under D-2, beside the crop guide.

10. **Previews for notes.** Every change makes Vercel build a preview, and then the live site again, even
    when only Claude's notes changed. Building may use some of your free allowance. Should notes-only
    changes skip both? _Suggest: yes, if Vercel's docs say a skipped build costs less; read them first._
    It changes `vercel.json`, a protected file, so it needs a session and a `/review`. [D-137, in
    `drift.md`; no ledger row]

11. **The order.** Where should the new small sessions go in your list? _Suggest: the lost cover first,
    then the ones you'd notice, then the design session, and the behind-the-scenes ones after it._ Eleven routine update
    requests are also waiting for M-6 (due 2027-01-24); none was a security one on 2026-12-25.

**Consumed when** that `/cleanup` has ruled on all eleven.

## Sharing: what its planning session starts from (2026-12-26)

**Tags:** `/plan-feature sharing` · D-136 · D-139

**Consumed 2026-12-27:** the plan is Stage G in `build-plan.md` (DS-8, G-1 to G-14) and her answers are
D-148. `/cleanup` retires this note.

Beth met these adding her first charts, and asked for separate sessions. **D-136 holds her answers in
her words: do not ask those again.** Two features came out of them:

- **Pieces:** one project holding several pieces, for a SAL of either kind, a 12-month set, or a trio
  that stays together.
- **Sharing:** separate projects that share one piece of fabric and their floss, for a set she cuts
  apart. It is the larger one, and does not need pieces built first.

**What the app does today** (read 2026-12-26):

- `Chart.isSAL` is a tick on the chart form (`pattern-type-cards.tsx`) that nothing else reads.
- `Chart.seriesId` puts a chart in one series. The series page counts finished charts, and adds and removes charts (PR #347).
- A piece of fabric links to one project at a time (`Fabric.linkedProjectId`), and `@unique` gives a
  project one piece. The chart form and Pattern Dive refuse a piece already linked; the fabric form moves it.
- Each project's thread line is rounded up to whole skeins by itself, so three projects sharing a colour
  can ask for three skeins where one would do.
- `ChartFile` has a `label`, and belongs to the chart.
- Progress is `startingStitches` plus the sessions' total (`recalculateProgress`); a session belongs to a
  project.
- DesignOS draws SAL parts as a list on the chart's Files tab (part number, file, release date;
  `ChartDetail.tsx`, `FilesTab`). It has no picture, stitch count, finish date or colours for a part, and
  nothing for sharing. **So what D-136 asks for goes past the design: settle with her whether that needs
  `/design-session` first** (hard rule 4).

**Pieces are planned** (2026-12-26): Stage S in `build-plan.md`, rulings in D-139. She calls them **parts**.
The review of that plan found nothing in its tables that gets in sharing's way.

**Still to ask her, for sharing:**

1. When one of the set is finished and cut off, what happens to the fabric record?
2. Does the shopping list show one shared line for the set, or a line for each with a shared total?
3. Is a sharing group always a series, or can any projects share?
4. How is the space worked out for several designs on one piece: side by side, and with what gap
   (FAB-005's margin is per design)?

Her answers that are facts of the craft go in through `/stitch-fact`. Both features change the schema, so
their first items are review-gated; the skein and fabric calculators and the stats queries are too.

**Consumed when** the sharing plan is in `build-plan.md`.

## R-2 at merge — the check after any merge that migrates production or loads a catalogue

**Tags:** `/review` · migrations · catalogues · Neon · Vercel · W-15

1. Wait for the production deployment of the squash commit to finish
   (`gh api repos/Beth-Allan/cross-stitch-tracker/commits/<sha>/status`, the `Vercel` context). A
   refusal or a failed migration fails the deployment.
2. Read its build log through Vercel's connector (`docs/INTEGRATIONS.md`, "Reading a production
   build's log") and quote the `[migrate]` and `[catalogue]` lines on the record, the host cut to its
   first two words. No screenshot from Beth. The host carries no `-pooler`, and its first words match
   `PRODUCTION_ENDPOINT` (`src/lib/utils/migration-baseline.ts`): one that no longer does is a stop
   for Beth.
3. Load the live `/login` page. It does not read the database, and no session can sign in to the live
   site, so the app opening for Beth as usual is what covers the signed-in pages.

**If the deployment fails**, the live site keeps serving the previous one. A `[migrate]` refusal wrote
nothing: fix the cause and redeploy; a schema mismatch is a drift row for Beth, never forced. A failure
inside `migrate deploy` itself needs production's key, which no session holds (D-37): stop and ask Beth.

R-2's own first run of this, in full, is in `docs/archive/notes-retired.md`. Never consumed.

## Reading the preview database without seeing its key

**Tags:** `.env` · preview · D-37 · CLAUDE.md, Stack facts

The preview copy's direct key is in `.env.preview-db.local` on Beth's machine (gitignored, D-37).
`set -a; . ./.env.preview-db.local; set +a; npx prisma migrate status` uses it without printing it. The
`Read` tool and `cat` are refused on the `.env` files; sourcing one in a shell is not. Never print a
variable it loads. Never consumed.

## Stage M — the two standing recurrences (moved from the work log's front door at W-2a, 2026-12-04)

**Standing recurrence — the restore drill (quarterly; first run W-7, 2026-12-04; next due 2027-03-04 as M-D1).** It sits at the bottom of the queue because rows run in order, and **a date-driven row sinks**: M-4 went overdue that way. So every `/cleanup`, and every `/progress` from February 2027, names M-D1's date; within a month of it, `/cleanup` moves the row up and `/progress` asks Beth to. Its brief briefs and queues M-D2.

**Standing recurrence — dependency maintenance (~monthly; last run M-5, 2026-12-06; next due 2027-01-24 as M-6).** `npm audit` plus a
dependency review, in **its own session, never as a side effect of other work** (protocol §9).
**P10 did not consume this row** — it was the audit's urgent one-off patch pass, which left the
graph at zero advisories on 2026-08-17; the recurrence exists to keep it there.
Versions are pinned exact, so nothing arrives unless a session goes and gets it; the stack is
bleeding-edge and includes an Auth.js **beta**. **First real run: M-1, 2026-10-24.** It found 26
advisories (4 critical, 8 in the production graph, Next.js critical among them) after nine weeks
without a run. In-major patches cleared 21. The remaining 5 are two major bumps Beth queued as their
own items: **M-2** (Zod 3→4, the one production advisory, reachable only after sign-in) and **M-3**
(Vitest 3→4, dev-only); M-2 cleared the zod advisory on 2026-10-25 and merged at `/review M-2` (PR #138). The ledger rows for pinned deps and the `deepmerge-ts` override closed. One
hold-back opened: the lint config stayed a minor behind `next`, until F-28 (2026-12-25). **Every run checks the open
dependency ledger rows**, and writes its own brief `M-<n>` in `build-plan.md` Stage M when it is
queued, so the recurrence never again waits for a `/cleanup` to brief it. **M-4 (2026-12-05)**, eleven days late, found 23 advisories: seven moderate in Next.js on the live site, cleared by 16.4.6, and the rest in build and test tools. Ten remain, none in the site's pages: M-3's Vitest family, and the Prisma CLI's exact-pinned `effect`, which `npm audit --omit=dev` still counts because `prisma` is a peer of `@prisma/client`, though it runs only at build time. Dependabot's first monthly batch was more than one session could check, so Beth split the in-major updates off as **M-4b**. **From M-5, each run also lists every major the project is behind on** and whether it is possible yet, because a closed Dependabot major goes silent (Beth's question at M-4). **M-5 (2026-12-06)**, eighteen days early, found the same ten advisories and nothing new, so it changed no package. Its list of majors found one that matters: Node 22 ends on 2027-04-30, and the open `"node": ">=22"` lets Vercel build the live site on 26 while CI tests 22. Beth queued the move to 26 next, as **M-5b**.

## M-3 · M-5b · every session — Node 26 on this machine, and the test switch it no longer needs (2026-12-06)

**This machine runs Node 26 inside this folder only.** Node 26.14.0 is installed through `fnm`
(Homebrew), and a labelled block at the end of `~/.zshrc` (Beth's word, M-5b) puts the version
`.nvmrc` names first on `PATH` whenever the shell is inside the repo, and takes it off outside. Her
other project stays on Homebrew's Node 24. fnm's own `--use-on-cd` is deliberately not used: the
other project has an `.nvmrc` too, and it would switch that. A session whose `node -v` says 24 here
started before the block existed: prefix the command with
`PATH="$(dirname "$(fnm exec --using=.nvmrc node -p process.execPath)"):$PATH"`. When `.nvmrc`
moves to a new major, `fnm install <major>` first, or the block finds nothing and leaves 24. **Since
W-10a (D-97 ④) nothing about it is silent:** the start-of-session brief's `node` line marks a
mismatch with `.nvmrc`, and pre-push refuses one, naming that prefix.

**The test switch is gone (M-3, 2026-12-23).** From Node 25, Node defines its own global
`localStorage`, undefined without `--localstorage-file`, and Vitest 3's jsdom environment left it in
place, so the test processes ran with `--no-experimental-webstorage`. Vitest 5.1.2 puts jsdom's over
it, and all 4334 tests pass on Node 26 without the switch.

## W-18 · W-19 · any session that changes a local switch — measuring a session's opening size (2026-12-27, D-143)

A session's opening size can be read without opening one. From the repo root:

```bash
claude -p "Reply with the single word ok." --model haiku --output-format json </dev/null
```

Add the result's `input_tokens`, `cache_read_input_tokens` and `cache_creation_input_tokens`. A run costs under a cent
and repeats to the token, so a before-and-after difference is real. Readings on 2026-12-27: 50,361 as the project
stood · 42,210 with `--strict-mcp-config` (no Vercel connector) · 25,141 in an empty folder · 44,913 after D-143's
switch-offs. A real session opens higher (63,000 to 66,000 before D-143): the window it runs in adds the artifacts
connector, Chrome and more tools, which this reading does not see. That figure is the first turn's usage in a
session's transcript.

**Two traps.** ① Switching the `workflow-authoring` skill off in `skillOverrides` **adds** 6,481 tokens, because Claude
Code then carries its text somewhere else: test a switch alone before keeping it. ② `--output-format stream-json
--verbose` prints an `init` line listing the connectors and skills the session loaded, which shows whether a switch
took.

D-143's switch-offs are in `.claude/settings.local.json` on Beth's machine, which git ignores: the Claude Docs connector
under `deniedMcpServers`, and 17 skills under `skillOverrides`.

**Each computer needs its own.** Git ignores that file, so a switch made on one machine does nothing on the other
(found 2026-12-27, when Beth asked why a session filled so fast). WanderPro opened the test reading at 63,784 tokens and
now reads 53,454. Off there since that day, on Beth's word: the claude.ai connectors, the account skills and plugins
this project does not use, every `gsd-*` skill (`skillOverrides`) and agent (`permissions.deny`, `Agent(<name>)`), and
the Superpowers, `pr-review-toolkit` and `commit-commands` plugins. Do not write the account skills' names here: they
describe her other work and this repository is public (protocol §1).

**Which switch works on what** (tested the same day): a skill under `~/.claude/skills` by its own name, an account
skill as `anthropic-skills:<name>`, both in `skillOverrides`; a plugin's skills only by switching the plugin off in
`enabledPlugins` (`<name>@synced` for an account's own). **Still on:** the `vercel` plugin, which costs 10,543 more and
is separate from Vercel's connector; it is Beth's to say.

## W-20 · any build session — the close can give back what the slice saved (2026-12-27, W-19)

Since W-19 a build session reads the slice `npm run -s brief <id>` prints, not the whole work log (protocol §4): about
11,400 tokens fewer at the start. Its close still edits the file, and reading the whole file to do it spends about
7,000 of them again. Changing only the lines that move (the queue's row, the item's line, found by searching) keeps the
saving. W-20 writes the reading habits down; whether a partial read is enough for the Edit tool is for it to check.
**Checked at W-20:** it is. After a Read with `offset` and `limit` the Edit tool changes the file, even lines outside
the part read; CLAUDE.md's context budget says so.

## W-22 · any session weighing cloud sessions, Projects or a schedule — what Claude Code's docs say (2026-12-27, D-144)

**Done when:** a later session reads Claude Code's docs again and either a trial is queued on Beth's word or the answer
below is out of date. Then rewrite or retire this note. Read only; nothing outside the repository was touched. Pages
read on the day (hard rule 8); quotes are verbatim. **Short URLs:** `web` = code.claude.com/docs/en/claude-code-on-the-web
· `env` = …/cloud-environments · `proj` = …/claude-projects · `set` = …/settings · `hooks` = …/hooks · `avail` =
…/feature-availability · `sched` = …/routines.

**The answer that decides it: a Project's threads run without this repo's fences.** `proj`, "What threads pick up from
your repositories": "A cloud thread starts with each repository's CLAUDE.md instructions, but not the repositories'
.mcp.json servers or .claude/settings.json hooks, permission rules, and env." Its table: hooks "Not run", permission
rules "Not applied", `.mcp.json` "Not loaded"; CLAUDE.md, `.claude/rules/`, skills and agents load. `set` and `env` say
the same. So in a Project the guard hook, the review fence, the `.env` deny rules, the start-of-session brief, the
commit reminder and Vercel's connector are all absent, and what is left is instructions: `proj` itself says a limit given
that way is "not enforced settings". This is the claude-ready claim (trap ②), confirmed. By trap ③ a Project is not an
option for this repo while that holds.

**A single-repository cloud session (not a Project) does load them.** `env`, "What carries over from your setup":
"Your repo's `.claude/settings.json` hooks, plus `deny` and `ask` permission rules | Yes, if the session started with
one repository and none was added since, except in Claude Tag sessions and the sessions that load less"; `.mcp.json`
the same; `allow` rules "No, in an Anthropic-hosted environment … These need workspace trust, which the session starts
without". `hooks`: "The $CLAUDE_CODE_REMOTE environment variable is "true" in remote web environments". But the repo's
own commands break there:

- **GitHub:** `env`: "`gh` subcommands that use GraphQL, such as `gh pr` and `gh issue`, get the same 403." So
  `gh pr create`, `gh pr checks` and `gh pr merge` fail. The `GH_TOKEN=$(gh auth token --user adolwyn)` prefix most
  likely finds no such login in the VM (inferred, not documented, not tried); `gh` would then fall back to the VM's
  own placeholder login. The review fence reads the PR through `gh` and refuses when it cannot, so a cloud
  session cannot merge through it at all: it fails closed. **One gap:** `env` mentions "the built-in GitHub tools",
  whose abilities the pages read do not list (not documented there). The guard watches Bash only, so a merge through
  such a tool would not meet the fence. A trial would have to find that out first.
- **What else stops a merge:** the push proxy "doesn't limit which branches a push can update" (`env`). GitHub's own
  protection on main, read on the day: the `build` check required and up to date, enforced for admins, no force-push,
  no deletion, **no required review**. So with the fence absent, any PR with green CI, review-gated cores included,
  merges to production. The fence is the only thing that holds layers 1 and 3 (it checks their records and nothing
  else). Layer 2 (Beth's word on a preview) and the click-through rest on instructions everywhere, local sessions
  included (`quality-gates.md`: "the merge fence does not ask"), so a thread that reads CLAUDE.md keeps them about as
  well as a local session does.
- **The gate:** Node "22 (default) and 24" are installed (`env`, "Installed tools"); `.nvmrc` says 26, and pre-push
  refuses a mismatch, so a setup script would have to install 26 ("Setup scripts run as root"). Python 3, `jq`, `gh`,
  PostgreSQL 16 and Chrome are listed; `/usr/bin/python3`, the path the guard calls, is not documented (the guard
  fails closed without it). Whether `npm run gate` passes there is not documented: only a trial would show it.
- **A preview:** Vercel builds it from the push, not the session. `vercel.com`, `*.vercel.app`, `mcp.vercel.com` and
  `neon.tech` are not on the default allowlist (`env`, "Default allowed domains"); `registry.npmjs.org`, GitHub and
  `binaries.prisma.sh` are. Reaching them means adding domains, which is a change to Beth's account. The click-through
  runs on GitHub Actions; `env` says REST `gh` commands such as `gh workflow list` work, so starting it is likely
  possible without the `adolwyn` prefix (not tried).
- **Secrets (trap ④):** the preview test login stays a GitHub secret the workflow reads, so a session never needs it.
  A key for the database would be an environment variable ("Anyone who uses the environment can read the values") or a
  network secret ("Sessions can use the key, and read it if the API repeats it"); either undoes what the `.env` deny
  rules are for. Whether a network secret works for a Postgres connection, which is not an HTTP request, is not
  documented. The build itself does not need the production key; nothing was moved to find out.

**Plan and cost.** `avail`: cloud sessions and cloud scheduled tasks on Pro, Max, Ultra, Team and Enterprise. `proj`:
"Projects are in public beta on Pro, Max, Ultra, Team, and Enterprise plans." `web`: "It counts toward your plan's usage
limits alongside the rest of your Claude and Claude Code usage, and there's no separate charge for the cloud VM";
"Running multiple tasks in parallel consumes more rate limits proportionately." `proj`: "You reach your usage limits
sooner with a project than with a single session". Which plan Beth is on is not recorded in the repo; every paid plan
that the pages list (Pro, Max, Ultra, Team, Enterprise) has both.

**Boris Cherny's setting is a team (trap ⑤).** On a team, other engineers' reviews and GitHub's required reviews stand behind
Claude, so a thread running on instructions alone is caught at review. Here nobody else reads the code and GitHub
requires no review, so the repo's hooks are what makes a review happen before a merge. That is the whole difference in the advice.

**A schedule for M-6 and M-D1 (trap ⑥):** scheduled tasks run in the cloud, "more often than once per hour are
rejected", and "their runs count against your account's usage and limits" (`sched`). Whether a scheduled run loads
repository hooks is not documented on `sched`; `env`'s carve-out for "the sessions that load less" leaves it open. The
same limits apply until that is known.

**Recommendation given to Beth: wait.** Projects are ruled out by trap ③ while their threads skip hooks. A plain cloud
session keeps the fences, unless a built-in GitHub tool can merge (not documented), but saves nothing Beth wanted (each one still opens fresh), and making the repo work there
means changing the guard and the review fence, which are review-gated. Look again when `proj` says repository hooks run
in threads.
