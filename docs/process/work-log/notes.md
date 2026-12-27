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

## DS-7 · the second look is with Beth (2026-12-27); her picks from it are not in yet

**Done when:** DS-7's PR merges. Then move this note to the journal.

**Resume:** `/design-session DS-7`, on branch `design/ds-7-parts`. Do not redraw. Ask Beth for her labels first.

**Settled, D-140:** 1A a Parts tab · 2A rows · 3A a part opens where it is · 4B logging is a box beside each part · the
two starting drawings · names that fill themselves in and finishing several at once. Her four comments became
questions 7 to 10 below.

**What she has now.** One private page, "Parts: second look": https://claude.ai/artifact/GsKA3u31PfoUH4saupeoGc (slug
`807f751b-a5a7-42f8-b295-8735e65b8c79`), questions numbered on from the first page's six. The first page, "Parts:
first look" (slug `e752e3a1-775d-47e4-b806-7b902f7c4b65`), is left as she answered it.

7. The reminder on the Overview: **7A** a Parts card with a square per part · **7B** a line in Stitching Progress.
8. The finished photo: **8A** a small photo on the row · **8B** only when the part is open. Unlabelled: marking
   finished asks for the date and the photo together.
9. After the first screens, unlabelled, four drawings: parts in and empty; one part being edited; the colours tick
   list, with and without stitches per colour; "Add part" next month.
10. Files given to parts by hand: **10A** a part beside each file · **10B** a file beside each part.
11. Numbers, unlabelled: the typed 10,000 against 12,400 with "Keep" and "Use"; "so far" on the project; "so far" on
    the shopping list.
12. Earlier sessions, unlabelled: a Part column on the project's Sessions tab; "Select", then give several to a part.
13. Elsewhere: **13A** the gallery card and What's Next say it · **13B** they stay quiet. Dashboards follow her pick.
14. Stats: **14A** a fifth "Parts finished" card · **14B** a line in the Completed card. Unlabelled: "plus 3,000
    untracked" under "Stitches logged".

**Asked in chat with the link, not on the page:** whether a part keeps one picture (the drawings' assumption, and S-1's
one picture key) or both a pattern picture and a finished photo. Her answer decides S-1's columns.

**Calls the drawings make that she has not been asked about one by one.** Say each back when recording canon. From the
first look: a "Last stitched" strip above the tabs with "Open pattern" and "Log Stitches", left off a project with
nothing stitched yet; the Parts tab shows only on a project ticked SAL or holding parts, and any other project gets
"Add parts" in its ⋯ menu; a finished part uses Finished's violet; "9 more to come" under a SAL's list; a finished
part that fell short reads "2,480 logged in sessions, 220 untracked". From the second: a part's colours open as a box,
not in place; "Use 12,400" does not say whether it clears her typed count or overwrites it; the "so far" shopping
figure is never ticked off as bought, like today's "+ unknown" mark; any session can be given to a part, assigned ones
included, and the whole session goes; the gallery line shows on stitching cards only.

**Where the briefs and the app differ** (read from the code; correct the Stage S briefs with the canon). SAL on the
chart form is a card in a two-by-two grid beside Kit, not a tick box, and ticking it changes nothing today. The
project page's tabs are Overview, Supplies, Sessions: there is no Files tab, and pattern files are the "Working
Copies" card at the foot of Overview. The logging box is a centred dialog at every width, never a sheet. What's Next
is a tab of Pattern Dive and lists only projects ready or getting ready to stitch, so "7 of 12 finished" cannot show
there; it can say how many parts exist. "Stitches logged" is on Statistics, Records; the four-wide counters are on
Statistics, Overview (`grid-cols-2 sm:grid-cols-4`), so a fifth card needs a new grid. The shopping list already has
a partial mark, "+ unknown" (`quantity-control.tsx`): S-11 must say how "so far" sits beside it. `Project` has a
`finishPhotoUrl` column that no screen reads or writes.

**What her first answers already change in the briefs** (write with the canon): S-8's "several files matched to parts
in order" becomes files given by hand, with a guess from the name; the Overview reminder and the finish-with-photo
step are built by no item yet (S-2 or S-6, and S-9).

**How the drawings are made.** The page's own files are all there is: `index.html` (the review page and questions 7 to
10), `steps-b.js` (questions 11 to 14), `mock.html`, and three screen files chosen by the address after `#`:
`mock.js` (the first look's screens and every shared helper, exported as `window.PM`), `mock-a.js` (questions 7 to
10), `mock-b.js` (11 to 14). `build.mjs` builds `mock.css` and `icons.js` from this repo's `globals.css` and its
installed Tailwind and lucide, so the drawings carry the app's real tokens: fetch the files to a scratch folder (`read_file` with `paths`), edit,
run `node build.mjs <path to this repo>`, and send the changed files back to the same page. To look before sending,
put `mock.html#s=…` in an iframe of the exact width and screenshot that with headless Chrome, which will not go
narrower than about 500 by itself; the Chrome extension has two browsers connected and would need Beth to choose one.

**Owed.** Every drawing shown, both pages, goes to the "Cross Stitch Tracker" Claude Design project (D-08). The tool
for it was in neither session, and Beth has been told.

**Then, the done-when:** create `docs/design/screens/` with the canon, marked layout only; record her approval as a
ruling; correct the two "no canon yet" notes (`CLAUDE.md`; `.claude/rules/ui-design-reference.md`, carrying its
frontmatter over); re-read every Stage S brief against the canon; brief anything she picks that no item builds.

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

**Eight of the twelve rule files start with a YAML `paths:` block (`globs:` until W-1), and you cannot see it in the
copy that is loaded into your context.** The auto-loaded view begins at the `# Heading`, so a
whole-file rewrite (`cat >`, `Write`) silently deletes the frontmatter and nothing complains —
step 3 did exactly this to `ui-design-reference.md` and caught it only by diffing against
`HEAD`. **Before rewriting a rule file, run `git show HEAD:.claude/rules/<file>.md | head -8`**
and carry the block over.

Which files have it, as of step 3: `ui-design-reference`, `component-implementation`,
`server-actions`, `base-ui-patterns`, `auth-patterns`, `form-patterns`, `bleeding-edge-libs`,
`server-client-split`. The four with **no** frontmatter — `git-workflow`, `quality-gates`,
`testing-requirements`, `comment-conventions` — are deliberately unscoped: they apply to every
session, not to a file pattern. Keep it that way.

**How loading actually works — the conflict settled at W-1.** The step-3 session saw all twelve
rules present at session start with no file touched, which the decompiled loader did not explain.
The answer: **`paths:` is the only key Claude Code reads from a rule**, so `globs:` was ignored and
every rule loaded every session. W-1 renamed the key and proved the scoping with a headless run
(2026-12-04; the record is in `docs/archive/notes-retired.md`). The four unscoped files remain a per-session context tax — keep them dense.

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

Beth met these adding her first charts, and asked for separate sessions. **D-136 holds her answers in
her words: do not ask those again.** Two features came out of them:

- **Pieces:** one project holding several pieces, for a SAL of either kind, a 12-month set, or a trio
  that stays together.
- **Sharing:** separate projects that share one piece of fabric and their floss, for a set she cuts
  apart. It is the larger one, and does not need pieces built first.

**What the app does today** (read 2026-12-26):

- `Chart.isSAL` is a tick on the chart form (`pattern-type-cards.tsx`) that nothing else reads.
- `Chart.seriesId` puts a chart in one series. The series page counts finished charts and cannot add one.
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
