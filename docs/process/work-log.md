# Cross-Stitch Tracker — Work Log

**What this is:** the front door of the build — **the only memory that survives between
sessions**, kept small enough to read whole: the rules, the Up-next queue, one line per live item.
Every Claude Code session updates this file before it ends. No exceptions. A session that cannot
finish honestly finishes by documenting (protocol §9). **It stays at 20 KB or less** (D-55 ②),
and `npm run gate` refuses more (W-2b): history goes where a search finds it, never here.

**THE DRIFT RULE (read first, every session).** Contradictions found mid-session — doc vs code,
doc vs doc, a spec gap, a wrong assumption — route per protocol §6: product / domain / calculation
/ schema contradictions get a row in `docs/process/work-log/drift.md` **and Beth's ruling**;
merely descriptive doc staleness is fixed in the same PR with a note here; improvement ideas go to
`backlog.md`, never applied mid-item. **Nothing is ever silently resolved.**

**Domain facts are never assumed** (hard rule 5, protocol §7). Skein lengths, overCount inference,
fabric conventions, what "kitted" means — every constant traces to Beth or a documented source.
An undocumented constant is a **stop-and-ask**. `/stitch-fact` is the only write path into
`docs/domain/`.

**Status lifecycle:** `queued` → `in progress` → `built` → (`built, awaiting review` → `reviewed`,
where protocol §5 gates the item) → `accepted` (stage sealed after Beth's `/walkthrough`). Use
`blocked — see note` when stuck; the recovery protocol applies (§9).

**Where things go** (protocol §4):

- **A status flip** → the item's line under "Live stages" below: `item · status · date · model · PR`. Always read (this file).
- **A session's dated note**, one line in protocol §4's shape → the foot of `docs/process/work-log/journal/YYYY-MM.md`, the current month, append-only. Never required reading; search it for history.
- **The long story** — what was measured, tried and ruled → the PR description, which the squash commit links. A record that used to need its own notes-only PR rides on the next real one.
- **Drift and rulings** → `docs/process/work-log/drift.md`, open rows on top; a ruling is found by searching its `D-` number. Read the open rows that touch your item.
- **Notes to future sessions** → `docs/process/work-log/notes.md`. Read only the notes whose `## ` header names your item or stage, **never the file whole**.
- **Wishes and ideas** → `docs/process/work-log/backlog.md`. Read at `/cleanup`, `/tweak` and `/plan-feature`.
- **Pre-existing warts** → `docs/process/maintenance-ledger.md`. A build session searches its Open list for the files its item touches; `/cleanup` is the one door that reads all of it (protocol §9).
- **The plan** — briefs, objectives, traps, done-whens → `docs/process/build-plan.md`: **that file is the plan, this one is the state.** Finished briefs → `docs/process/build-plan-finished.md`, the spec `/stage-review` checks against.
- **History** → `docs/archive/` (history, not authority): `work-log-2026-12-04.md` (every stage table with its full notes, before W-2a), `maintenance-ledger-resolved.md`, `notes-retired.md`; older history in `docs/process/work-log-archive.md` and git.

**Archive by date** (protocol §4): a finished item's line (`built`, `reviewed`, `done`, `accepted`) stays here 30 days after its date (`built, awaiting review`, `in progress` and `blocked` never leave by date). The first session that ends after that moves the line, verbatim, to the foot of the current month's journal, and moves the item's brief to `docs/process/build-plan-finished.md`, leaving its heading as a stub. A stage whose items have all left keeps one line. A handoff or failure note (protocol §9) sits beside its item's line until the resuming session finishes, then moves to the journal.

---

## Up next — the running order

The single ordered list of coming sessions: **what Beth types**, and what it is. Every session updates
it, then closes as CLAUDE.md's "Session discipline" says.

The queue is **Beth's to reorder anytime** — say the word in any session, or at `/cleanup`.
`/progress` reads this queue and never changes it. Model lanes are not a column: **Opus is the
default**, and a row says otherwise only when it is otherwise (protocol §1).

1. `/work-item W-18` — **a smaller rule file**: detail loads only when needed
2. `/work-item W-19` — **a build door reads less of the work log**
3. `/work-item W-20` — **reading habits that save room**
4. `/work-item W-21` — **shorter briefs, fewer standing rules**: Beth decides
5. `/work-item W-22` — **could Projects run our work?** Read-only
6. `/work-item S-1` — **parts: the storage behind them**, then its `/review`
7. `/work-item S-2` — **parts on a project**: add, name, size, order
8. `/plan-feature sharing` — **separate projects share fabric and floss** (D-136; `notes.md`). **Lane: Fable**
9. `/broken` — **Beth's visual bugs** — her own list, one per `/broken`, each previewed first. Repeat until it is done
10. `/broken` — **a project's thread search hides matches past the first eight** (ledger, 2026-12-26)
11. `/work-item S-3` — **parts fill in the total**; S-4 to S-14 follow
12. `/cleanup` — **the second half: eleven short questions**, already written out in plain words (`notes.md`, "The rest of the 2026-12-25 cleanup"). The last one is where rows 17 to 22 belong
13. `/design-session` — **DS-1, the foundation session** — palette, type and token direction (D-06); output becomes D-1. **Lane: Fable.** Also carries P14's image question and D-23's Safari empty-date-box question (backlog design-track inputs)
14. `/work-item F-15` — **test-date cleanup** — test fixtures stop using times the app never stores; merges on green
15. `/work-item F-30` — **Every test starts with clean stand-ins** (D-122) — setup rewritten in 16 test files
16. `/review F-30` — the fresh review that merges F-30 — **Lane: Fable**
17. `/work-item F-31` — **A cover you just changed is never lost** (D-132)
18. `/work-item F-32` — **Small faults on charts and the error screen**: "Try again" really tries again, and eight more
19. `/work-item F-33` — **Small faults in stitching sessions**: a slow photo stays with its own session, and four more
20. `/work-item F-34` — **The shopping bar stops covering the page**, and Quick Add's links open their forms
21. `/work-item F-35` — **Small faults in supplies and fabric**: six fixes
22. `/work-item F-36` — **Behind-the-scenes tidying**: nothing changes on screen
23. `/work-item M-6` — **Dependency maintenance, January** — **due 2027-01-24**; the monthly security check and the list of majors behind.
24. `/work-item M-D1` — **Restore drill, March 2027** — **due 2027-03-04**; the quarterly proof that the database comes back (W-7, D-60). Opens by asking Beth for three screenshots.
25. `/work-item C-3` — **The Anchor catalogue** (D-42) — opens by asking Beth whether the dataset's licence note is basis enough. Merges on her word. Last, by Beth's word: she does not stitch with Anchor

Gated items each add a `/review` row when they finish — the builder stops at `built, awaiting
review` and the review session merges.

**Standing recurrences** (detail in `docs/process/work-log/notes.md`, "Stage M — the two standing recurrences"): **dependency maintenance**, about monthly, in its own session, each run briefing the next as `M-<n>` — last M-5 (2026-12-06), next M-6, due 2027-01-24; from 2027-01-05 every `/cleanup` and `/progress` names M-6's date and asks Beth to move it up. **The restore drill**, quarterly — next M-D1, due 2027-03-04; a date-driven row sinks, so from February 2027 every `/cleanup` and `/progress` names M-D1's date, and within a month of it `/cleanup` moves the row up and `/progress` asks her to.

---

## Live stages — one line per item

Briefs live in `docs/process/build-plan.md`. Finished lines leave after 30 days (archive by date, above); the lines that left at W-2a are under "Item lines that left the front door at W-2a" in `docs/process/work-log/journal/2026-12.md`.

- **Stage O — the workflow overhaul** · sealed 2026-08-16 · PR #72.
- **Stage A — the audit** · A-1 built 2026-08-17 (PR #75); its line has left. A-2 (split into A-2a and A-2b, D-77) is under Stage W.
- **Stage P — the A-1 burn-down** · 19 items finished 2026-08-17 to 2026-08-20; their lines have left. Live:
  - **P9b** the paginated Sessions list (P9e split off) · built · 2026-12-23 · Opus 5.6 · PR #261
  - **P9e** the paginated Supplies list (split from P9b) · built · 2026-12-23 · Opus 5.6 · PR #262
  - **P9c** the stats scans (P9d split off; D-118) · reviewed · 2026-12-23 · Fable 5.2 · PR #259
  - **P9d** the indexes, unique names and value checks (split from P9c; D-119) · reviewed · 2026-12-23 · Fable 5.2 · PR #260
- **Stage F — post-audit fixes** · F-1, F-2, F-4, F-5, F-6, F-7, F-16a and F-19 finished, F-3 rerouted to DS-2; their lines have left. Live:
  - **F-8** housekeeping batch (18 ledger rows) · built · 2026-12-23 · Opus 5.6 · PR #265
  - **F-9** auth slivers (D-86, D-123) · reviewed · 2026-12-24 · Fable 5.2 · PR #274
  - **F-10** calculator hygiene (D-88) · reviewed · 2026-12-24 · Fable 5.2 · PR #275
  - **F-11** chart-form file verification (F-11b split off; D-124, D-125) · reviewed · 2026-12-24 · Fable 5.2 · PR #276
  - **F-11b** session photos belong to their session (split from F-11; D-126) · reviewed · 2026-12-24 · Fable 5.2 · PR #277
  - **F-12** storage that goes silent is given up on (D-89) · reviewed · 2026-12-24 · Fable 5.2 · PR #278
  - **F-13** the storage family in its own folder (D-127) · reviewed · 2026-12-24 · Fable 5.2 · PR #279
  - **F-14** three small visible fixes (D-26) · built · 2026-12-24 · Opus 5.6 · PR #281
  - **F-15** calendar-date test fixtures · queued
  - **F-16b** the brand form: a thread brand's lines (F-16c split off; D-112) · built · 2026-12-16 · Opus 5.5 · PR #251
  - **F-16c** choosing a line when a thread is added: the server and the Supplies page (split from F-16b; F-16d split off) · built · 2026-12-16 · Opus 5.5 · PR #252
  - **F-16d** quick-add's brand and line pickers (split from F-16c) · built · 2026-12-22 · Opus 5.5 · PR #253
  - **F-17** stitching calendar and the progress total (F-17b split off; D-114) · reviewed · 2026-12-23 · Fable 5.2 · PR #256
  - **F-17b** the daily average, the month comparison, the stats buttons (split from F-17; D-116) · reviewed · 2026-12-23 · Fable 5.2 · PR #257
  - **F-18** kitting counts each line once (KIT-005, KIT-007; D-117) · built · 2026-12-23 · Opus 5.6 · PR #258
  - **F-21** the edit-screen upload box · built · 2026-12-06 · Opus 5.5 · PR #213
  - **F-22** the supply quick-add (D-96) · built · 2026-12-10 · Opus 5.5 · PR #215
  - **F-23** sessions read right (D-87, D-89) · built · 2026-12-10 · Opus 5.5 · PR #216
  - **`/broken`: the Stats page's session history turns its page** · built · 2026-12-23 · Opus 5.6 · PR #263
  - **`/broken`: a session repeated or skipped between pages of the session history** · reviewed · 2026-12-23 · Fable 5.2 · PR #264
  - **`/broken`: a Supplies search from page two asked the server twice** · built · 2026-12-23 · Opus 5.6 · PR #266
  - **F-20** the project's own count (D-79, D-113; F-20b split off) · reviewed · 2026-12-22 · Opus 5.5 · PR #254
  - **F-20b** Pattern Dive lists a project's own count first (split from F-20) · built · 2026-12-22 · Opus 5.5 · PR #255
  - **F-29** housekeeping batch two (F-29b split off; D-120) · built · 2026-12-23 · Opus 5.6 · PR #267
  - **F-29b** the security headers (split from F-29) · reviewed · 2026-12-23 · Fable 5.2 · PR #268
  - **F-24** test honesty, round two: server and library (F-24b, F-24c split off; D-122) · built · 2026-12-24 · Opus 5.6 · PR #271
  - **F-24b** the weak assertions and the signed-out tests (split from F-24) · built · 2026-12-24 · Opus 5.6 · PR #272
  - **F-24c** the cover upload box's failure tests, the copied test setup (split from F-24) · built · 2026-12-24 · Opus 5.6 · PR #273
  - **F-30** clean stand-ins (D-122) · queued
  - **F-26** cover storage faults (D-89) · reviewed · 2026-12-24 · Fable 5.2 · PR #280
  - **F-25** small visible fixes: fabric and supplies (F-25b split off; D-87, D-130) · built · 2026-12-24 · Opus 5.6 · PR #284
  - **F-25b** small visible fixes: the chart form and the chart's pages (split from F-25) · built · 2026-12-24 · Opus 5.6 · PR #285
  - **F-27** inputs agree with the server's rules (D-89, D-131) · built · 2026-12-25 · Opus 5.6 · PR #286
  - **F-28** the lint hold-back, adopted at the 2026-12-06 `/cleanup` (D-89) · built · 2026-12-25 · Opus 5.6 · PR #287
  - **`/broken`: chart pictures on a series', designer's and genre's page** · built · 2026-12-25 · Opus 5.6 · PR #295
  - **`/broken`: the page scrolled past its own end, and two bars sat out of line** · built · 2026-12-25 · Opus 5.6 · PR #296
  - **`/broken`: a new chart's draft can be thrown away** · built · 2026-12-25 · Opus 5.6 · PR #297
  - **`/broken`: the mouse no longer shades a supply search result** (D-133) · built · 2026-12-25 · Opus 5.6 · PR #298
  - **`/broken`: loading placeholders match their pages** · built · 2026-12-25 · Opus 5.6 · PR #299
  - **`/broken`: clicking a day closes the calendar** (D-134) · built · 2026-12-25 · Opus 5.6 · PR #300
  - **`/broken`: a formal kit has its fabric and floss** (D-135) · built · 2026-12-25 · Opus 5.6 · PR #301
  - **F-31** to **F-36** six small-fault items (D-132) · queued
- **Stage R — process-enabling fixes** · R-1, R-2 and R-3 finished; their lines have left. Nothing live.
- **Stage C — the supply catalogues**
  - **C-1** the catalogue loader · reviewed · 2026-12-03 · Opus 5.5 · PR #163
  - **C-1a** the natural sort + two stale texts (D-99) · built · 2026-12-11 · Fable 5.2 · PR #222
  - **C-1e** the line in the label (split from C-1a) · built · 2026-12-11 · Opus 5.5 · PR #223
  - **C-1m** the discontinued mark on the Supplies page (C-1n split off) · built · 2026-12-12 · Opus 5.5 · PR #225
  - **C-1n** the discontinued mark on a project, the pickers and the shopping list (split from C-1m) · built · 2026-12-12 · Opus 5.5 · PR #230
  - **C-1c** corrections come from the list: the mark and the loader (C-1f split off; D-85, D-101) · reviewed · 2026-12-12 · Opus 5.5 · PR #231
  - **C-1f** the list's colours on screen: code and brand locked, two truthful delete dialogs (split from C-1c) · built · 2026-12-12 · Opus 5.5 · PR #232
  - **C-1b** the Kreinik catalogue · built · 2026-12-13 · Opus 5.5 · PR #233
  - **C-1d** DMC's discontinued colours · built · 2026-12-13 · Opus 5.5 · PR #235
  - **C-1g** Beth's own 3884 joins DMC's (from C-1d's preview, D-103) · reviewed · 2026-12-13 · Opus 5.5 · PR #236
  - **C-1h** DMC's variegated and Color Variations colours (D-104) · built · 2026-12-13 · Opus 5.5 · PR #239
  - **C-1i** DMC's Light Effects line (D-104) · reviewed · 2026-12-13 · Opus 5.5 · PR #240
  - **C-1j** DMC's Light Effects colours (D-104, D-105) · built · 2026-12-13 · Opus 5.5 · PR #241
  - **C-2** the Mill Hill bead catalogue: 540 beads, thirteen lines, from the 2026 sheet (D-107) · built · 2026-12-14 · Opus 5.5 · PR #243
  - **C-2b** the bead discontinued mark: the schema, the migration and the 22 (D-107, D-111) · reviewed · 2026-12-15 · Opus 5.5 · PR #247
  - **C-2c** the bead discontinued mark on the Supplies page and its form (split from C-2b) · built · 2026-12-15 · Opus 5.5 · PR #248
  - **C-2d** the bead discontinued mark on a project, in the pickers and on the shopping list (split from C-2c) · built · 2026-12-15 · Opus 5.5 · PR #249
  - **C-3** the Anchor catalogue · queued
  - **C-4a** Weeks Dye Works' floss (split from C-4; D-138) · built · 2026-12-26 · Opus 5.6 · PR #304
  - **C-4** the rest of the brands she buys · not yet briefed
- **Stage S — SALs and sets, in parts** (D-139) · S-1 to S-14 queued
  - **DS-7** the parts canon, layout only (D-140 to D-142) · built · 2026-12-27 · Fable 5.2 · PR #306
- **Stage M — maintenance recurrences** · M-1 and M-2 finished; their lines have left. Live:
  - **M-3** Vitest 3 → 5 (D-121) · built · 2026-12-23 · Opus 5.6 · PR #269
  - **M-4** dependency maintenance, November 2026 · built · 2026-12-05 · Opus 5.5 · PR #184
  - **M-4b** the November minor-and-patch updates · reviewed · 2026-12-05 · Opus 5.5 · PR #186
  - **M-5** dependency maintenance, December 2026 · built · 2026-12-06 · Opus 5.5 · PR #196
  - **M-5b** Node 22 → 26, one version everywhere · reviewed · 2026-12-06 · Opus 5.5 · PR #197
  - **M-6** dependency maintenance, January 2027 · queued · due 2027-01-24
  - **M-D1** restore drill, March 2027 · queued
- **Stage W — the workflow overhaul of December 2026** (D-55 to D-59; runs before any more app work, D-56)
  - **W-1** quick wins · built · 2026-12-04 · Opus 5.5 · PR #165
  - **W-7** data safety · built · 2026-12-04 · Opus 5.5 · PR #166
  - **W-2a** small logs · built · 2026-12-04 · Opus 5.5 · PR #167
  - **W-2b** the start-of-session brief and the size limit · built · 2026-12-04 · Opus 5.5 · PR #168
  - **W-3** the review fence · reviewed · 2026-12-04 · Opus 5.5 · PR #169
  - **W-4a** one home per rule: CLAUDE.md, the rules, the doors · built · 2026-12-04 · Fable 5.2 · PR #170
  - **W-4b** one home per rule: the protocol · built · 2026-12-04 · Fable 5.2 · PR #171
  - **W-4c** the Prisma skills and the borrowed ideas · built · 2026-12-04 · Fable 5.2 · PR #172
  - **W-5a** Dependabot: monthly, grouped, a week's wait, the open PRs cleared · built · 2026-12-04 · Opus 5.5 · PR #173
  - **W-5b** the notes-only fast path, pinned Actions, the self-test step · reviewed · 2026-12-05 · Opus 5.5 · PR #187
  - **W-5c** the test-removal check · reviewed · 2026-12-05 · Opus 5.5 · PR #189
  - **W-6a** the preview-only test login · reviewed · 2026-12-05 · Opus 5.5 · PR #190
  - **W-6c** a preview's cookie opens no copy of the live site · built · 2026-12-05 · Opus 5.5 · PR #191
  - **W-6b** a click-through test in Safari's engine · reviewed · 2026-12-06 · Opus 5.5 · PR #192
  - **W-8** one list of what is protected · built · 2026-12-06 · Opus 5.5 · PR #195
  - **A-2a** the review of what changed since August · built · 2026-12-06 · Fable 5.2 · PR #207
  - **A-2b** the three measurements · built · 2026-12-06 · Fable 5.2 · PR #208
  - **W-9** the preview copy's own password, production protected, `AUTH_SECRET` a Secret, production's password changed (D-78, D-92, D-93) · built · 2026-12-06 · Opus 5.5 · PR #210
  - **W-9b** a preview build cannot migrate production (D-87, D-89) · reviewed · 2026-12-06 · Opus 5.5 · PR #211
  - **W-10a** the protected list, its notes, the Node warning (D-80, D-97) · reviewed · 2026-12-10 · Opus 5.5 · PR #217
  - **W-10b** the guards' gaps (D-97, D-98) · reviewed · 2026-12-11 · Opus 5.5 · PR #218
  - **W-11** one-line journal notes (D-91 ①) · built · 2026-12-11 · Opus 5.5 · PR #219
  - **W-12** splits without a stop (D-91 ②) · built · 2026-12-11 · Opus 5.5 · PR #220
  - **W-13** one pass on notes-only PRs (D-91 ③) · reviewed · 2026-12-11 · Opus 5.5 · PR #221
  - **W-14** the item-brief lookup (D-100) · built · 2026-12-12 · Opus 5.5 · PR #227
  - **W-15** Claude reads Vercel's logs (D-106, D-108) · reviewed · 2026-12-15 · Opus 5.5 · PR #244
  - **`/broken`: the sign-in fence never ran** (D-109) · reviewed · 2026-12-15 · Opus 5.5 · PR #245
  - **W-16** the build holds the sign-in fence (D-109, D-110) · reviewed · 2026-12-15 · Opus 5.5 · PR #246
  - **W-17** the click-through robot runs once per change (D-128, D-129) · reviewed · 2026-12-24 · Opus 5.6 · PR #283
  - **W-18 to W-22** process (D-143, D-144) · queued
- **Stage D — the redesigns** · forward-declared; a redesign item cannot be briefed before its canon exists (hard rule 4). D-1 to D-6 are listed in the plan; none is briefed yet.
- **History before this log** — nine milestones and 39 phases, 2026-03-28 to 2026-07-02, under the retired GSD process: `docs/archive/planning/` and `work-log-2026-12-04.md` beside it.
