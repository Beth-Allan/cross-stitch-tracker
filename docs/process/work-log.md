# Cross-Stitch Tracker — Work Log

**What this is:** the front door of the build — **the only memory that survives between
sessions**: the rules, the Up-next queue, one line per live item. Every door reads it whole but
`/work-item`, which reads the slice its brief prints (protocol §4). Every session updates it before
it ends, no exceptions. **It stays at 20 KB or less** (D-55 ②), as `npm run gate` enforces:
history goes where a search finds it.

**THE DRIFT RULE (read first, every session).** Contradictions found mid-session — doc vs code,
doc vs doc, a spec gap, a wrong assumption — route per protocol §6: product / domain / calculation
/ schema contradictions get a row in `docs/process/work-log/drift.md` **and Beth's ruling**;
merely descriptive doc staleness is fixed in the same PR with a note here; improvement ideas go to
`backlog.md`, never applied mid-item. **Nothing is ever silently resolved.**

**Domain facts are never assumed** (hard rule 5, protocol §7). Skein lengths, overCount inference,
fabric conventions, what "kitted" means — every constant traces to Beth or a documented source.
`/stitch-fact` is the only write path into `docs/domain/`.

**Status lifecycle:** `queued` → `in progress` → `built` → (`built, awaiting review` → `reviewed`,
where protocol §5 gates the item) → `accepted` (stage sealed after Beth's `/walkthrough`). Use
`blocked — see note` when stuck; the recovery protocol applies (§9).

**Where things go** (protocol §4):

- **A status flip** → the item's line under "Live stages" below: `item · status · date · model · PR`.
- **A session's dated note**, one line in protocol §4's shape → the foot of `docs/process/work-log/journal/YYYY-MM.md`, the current month, append-only.
- **The long story** — what was measured, tried and ruled → the PR description, which the squash commit links. A record that used to need its own notes-only PR rides on the next real one.
- **Drift and rulings** → `docs/process/work-log/drift.md`, open rows on top; a ruling is found by searching its `D-` number. Read the open rows that touch your item.
- **Notes to future sessions** → `docs/process/work-log/notes.md`. Read only the notes whose `## ` header names your item or stage, **never the file whole**.
- **Wishes and ideas** → `docs/process/work-log/backlog.md`. Read at `/cleanup`, `/tweak` and `/plan-feature`.
- **Pre-existing warts** → `docs/process/maintenance-ledger.md`, searched as CLAUDE.md's "Where the spec…" item 4 says.
- **The plan** — the briefs → `docs/process/build-plan.md`: **that file is the plan, this one is the state.** Finished briefs → `docs/process/build-plan-finished.md`, the spec `/stage-review` checks against.
- **History** → `docs/archive/` (history, not authority): `work-log-2026-12-04.md` (every stage table with its full notes, before W-2a), `maintenance-ledger-resolved.md`, `notes-retired.md`; older history in `docs/process/work-log-archive.md` and git.

**Archive by date** (protocol §4, its home): a finished line (`built`, `reviewed`, `done`, `accepted`) stays 30 days after its date; the first session that ends after that moves it, verbatim, to the foot of the month's journal, and its brief to `build-plan-finished.md`, leaving a stub. `npm run -s brief <id>` lists the lines due. A handoff or failure note (§9) sits indented under its item's line until the resuming session finishes.

---

## Up next — the running order

The one ordered list of coming sessions: **what Beth types**. Closing it is
CLAUDE.md's "Session discipline".

The queue is **Beth's to reorder anytime** — say the word in any session, or at `/cleanup`.
`/progress` reads this queue and never changes it. **Opus is the default** lane; a row says when it is another (protocol §1).

1. `/review G-9` — merges G-9, the shared need and have. **Lane: Fable**
2. `/work-item G-10` — **the shared supply list**; then G-16, G-11 to G-15, G-4 to G-8 (D-184)
3. `/plan-feature statistics` — **More interesting statistics**, its own stage, after SALs and series (backlog)
4. `/cleanup` — **the second half: eleven short questions**, written out (`notes.md`, "The rest of the 2026-12-25 cleanup"). The last is where F-31 to F-36 belong
5. `/design-session` — **DS-1, the foundation session** — palette, type and token direction (D-06); output becomes D-1. **Lane: Fable.** Also carries P14's image question and D-23's Safari date-box question (backlog)
6. `/work-item F-15` — **test-date cleanup** — test fixtures stop using times the app never stores
7. `/work-item F-30` — **Every test starts with clean stand-ins** (D-122)
8. `/review F-30` — merges F-30 — **Lane: Fable**
9. `/work-item F-31` — **A cover you just changed is never lost** (D-132)
10. `/work-item F-32` — **Small faults on charts and the error screen**: eight fixes
11. `/work-item F-33` — **Small faults in stitching sessions**: four fixes
12. `/work-item F-34` — **The shopping bar stops covering the page**, and Quick Add's links open their forms
13. `/work-item F-35` — **Small faults in supplies and fabric**: six fixes
14. `/work-item F-36` — **Behind-the-scenes tidying**: nothing changes on screen
15. `/work-item M-6` — **Dependency maintenance, January** — **due 2027-01-24**
16. `/work-item M-D1` — **Restore drill, March 2027** — **due 2027-03-04**. Opens by asking Beth for three screenshots.
17. `/work-item C-3` — **The Anchor catalogue** (D-42) — opens with one licence question for Beth. Merges on her word. Last, by Beth's word

**Standing recurrences** (detail in `work-log/notes.md`, "Stage M — the two standing recurrences"): **dependency maintenance**, about monthly, in its own session, each run briefing the next as `M-<n>` — last M-5 (2026-12-06), next M-6, due 2027-01-24; from 2027-01-05 every `/cleanup` and `/progress` names M-6's date and asks Beth to move it up. **The restore drill**, quarterly — next M-D1, due 2027-03-04; a date-driven row sinks, so from February 2027 every `/cleanup` and `/progress` names M-D1's date, and within a month of it `/cleanup` moves the row up and `/progress` asks her to.

---

## Live stages — one line per item

Briefs: `docs/process/build-plan.md`. Finished lines leave after 30 days (above); those that left at W-2a are in `work-log/journal/2026-12.md`, "Item lines that left the front door at W-2a".

- **Stage O — the workflow overhaul** · sealed 2026-08-16 · PR #72.
- **Stage A — the audit** · A-1 built 2026-08-17 (PR #75); its line has left. A-2 (now A-2a and A-2b, D-77) is under Stage W.
- **Stage P — the A-1 burn-down** · 19 items finished 2026-08-17 to 2026-08-20; their lines have left. Live:
  - **P9b**, **P9e** the paginated Sessions and Supplies lists · built · 2026-12-23 · Opus 5.6 · PR #261, #262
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
  - **F-24b**, **F-24c** the weak assertions, signed-out and cover-upload tests, the copied test setup (split from F-24) · built · 2026-12-24 · Opus 5.6 · PR #272, #273
  - **F-30** clean stand-ins (D-122) · queued
  - **F-26** cover storage faults (D-89) · reviewed · 2026-12-24 · Fable 5.2 · PR #280
  - **F-25** small visible fixes: fabric and supplies (F-25b split off; D-87, D-130) · built · 2026-12-24 · Opus 5.6 · PR #284
  - **F-25b** small visible fixes: the chart form and the chart's pages (split from F-25) · built · 2026-12-24 · Opus 5.6 · PR #285
  - **F-27** inputs agree with the server's rules (D-89, D-131) · built · 2026-12-25 · Opus 5.6 · PR #286
  - **F-28** the lint hold-back, adopted at the 2026-12-06 `/cleanup` (D-89) · built · 2026-12-25 · Opus 5.6 · PR #287
  - **`/broken`: chart pictures on a series', designer's and genre's page** · built · 2026-12-25 · Opus 5.6 · PR #295
  - **`/broken`: page scrolling, two crooked bars, discarding a new chart's draft** · built · 2026-12-25 · Opus 5.6 · PR #296, #297
  - **`/broken`: supply search shading (D-133), loading placeholders, the calendar closes on a day (D-134), formal kits (D-135)** · built · 2026-12-25 · Opus 5.6 · PR #298 to #301
  - **`/broken`: the supply search lists every match, by brand (D-150); full-width pages (D-151); the Supplies tick waits for all; a new chart keeps what you have** · built · 2026-12-27 · Opus 5.6 · PR #323, #324, #326, #328
  - **`/tweak`: 30 count, newest colour on top** (D-152, D-149) · built · 2026-12-27 · Opus 5.6 · PR #329, #330
  - **`/broken`: the slow Supplies test, the monthly chart, the calendar** · built · 2026-12-27 · Opus 5.6 · PR #332 to #334
  - **`/tweak`: the app runs beside its database** (D-154) · reviewed · 2026-12-28 · Opus 5.6 · PR #337
  - **`/tweak`: count from the colours, instant supply search, the start-next star, series, covers, shopping rows, series' charts, owned, edit and designers, preview address** (D-153 to D-156, D-159 to D-162) · built · 2026-12-28 · Opus 5.6 · PR #336, #338 to #342, #345 to #348, #350
  - **`/tweak`: Most Stitched Genres counts stitches done** (D-149, D-157) · reviewed · 2026-12-28 · Opus 5.6 · PR #343
  - **`/tweak`: kit up first** (D-158) · reviewed · 2026-12-28 · Opus 5.6 · PR #344
  - **F-31** to **F-36** six small-fault items (D-132) · queued
  - **F-37** "Caught up" on a SAL's own page (D-175, D-176) · built · 2026-12-30 · Opus 5.6 · PR #381
  - **F-37b** the same on the cards · built · 2026-12-30 · Opus 5.6 · PR #382
  - **F-38** the logging box asks which part stitches are for (D-177) · built · 2026-12-30 · Opus 5.6 · PR #383
  - **F-38b** the Parts card says how many stitches have no part (D-177) · built · 2026-12-30 · Opus 5.6 · PR #384
  - **F-38c** giving a session to a part asks before it takes another part's stitches (D-178) · built · 2026-12-30 · Opus 5.6 · PR #385
- **Stage R — process-enabling fixes** · R-1, R-2 and R-3 finished; their lines have left. Nothing live.
- **Stage C — the supply catalogues**
  - **C-1** the catalogue loader · reviewed · 2026-12-03 · Opus 5.5 · PR #163
  - **C-1a** the natural sort + two stale texts (D-99) · built · 2026-12-11 · Fable 5.2 · PR #222
  - **C-1e** the line in the label · built · 2026-12-11 · Opus 5.5 · PR #223
  - **C-1m** the discontinued mark on the Supplies page (C-1n split off) · built · 2026-12-12 · Opus 5.5 · PR #225
  - **C-1n** the discontinued mark on a project, the pickers and the shopping list · built · 2026-12-12 · Opus 5.5 · PR #230
  - **C-1c** corrections come from the list: the mark and the loader (C-1f split off; D-85, D-101) · reviewed · 2026-12-12 · Opus 5.5 · PR #231
  - **C-1f** the list's colours on screen · built · 2026-12-12 · Opus 5.5 · PR #232
  - **C-1b** the Kreinik catalogue · built · 2026-12-13 · Opus 5.5 · PR #233
  - **C-1d** DMC's discontinued colours · built · 2026-12-13 · Opus 5.5 · PR #235
  - **C-1g** Beth's own 3884 joins DMC's (from C-1d's preview, D-103) · reviewed · 2026-12-13 · Opus 5.5 · PR #236
  - **C-1h** DMC's variegated and Color Variations colours (D-104) · built · 2026-12-13 · Opus 5.5 · PR #239
  - **C-1i** DMC's Light Effects line (D-104) · reviewed · 2026-12-13 · Opus 5.5 · PR #240
  - **C-1j** DMC's Light Effects colours (D-104, D-105) · built · 2026-12-13 · Opus 5.5 · PR #241
  - **C-2** the Mill Hill bead catalogue (D-107) · built · 2026-12-14 · Opus 5.5 · PR #243
  - **C-2b** the bead discontinued mark: the schema, the migration and the 22 (D-107, D-111) · reviewed · 2026-12-15 · Opus 5.5 · PR #247
  - **C-2c**, **C-2d** the bead discontinued mark on screen · built · 2026-12-15 · Opus 5.5 · PR #248, #249
  - **C-3** the Anchor catalogue · queued
  - **C-4a** Weeks Dye Works' floss (split from C-4; D-138) · built · 2026-12-26 · Opus 5.6 · PR #304
  - **C-4** the rest of the brands she buys · not yet briefed
- **Stage S — SALs and sets, in parts** (D-139) · sealed 2026-12-30 · PR #380. Its item lines are in `journal/2026-12.md`; the next `/cleanup` moves its briefs to `build-plan-finished.md`.
- **Stage G — shared projects** (D-148) · G-4 to G-8, G-10 to G-16 queued
  - **G-9** the shared need and have · built, awaiting review · 2026-12-31 · Opus 5.6 · PR #PRNUM
  - **G-3** leaving and ending · built · 2026-12-31 · Opus 5.6 · PR #394
  - **G-2**, **G-2b** making shared projects · built · 2026-12-31 · Opus 5.6 · PR #392, #393
  - **G-1** the shared-projects tables (D-185) · reviewed · 2026-12-31 · Fable 5.2 · PR #391
  - **DS-8**, **DS-8b** the canon, and the briefs re-read (D-179 to D-184) · built · 2026-12-31 · Fable 5.2 · PR #389, #390
- **Stage M — maintenance recurrences** · M-1 and M-2 finished; their lines have left. Live:
  - **M-3** Vitest 3 → 5 (D-121) · built · 2026-12-23 · Opus 5.6 · PR #269
  - **M-4** dependency maintenance, November 2026 · built · 2026-12-05 · Opus 5.5 · PR #184
  - **M-4b** the November minor-and-patch updates · reviewed · 2026-12-05 · Opus 5.5 · PR #186
  - **M-5** dependency maintenance, December 2026 · built · 2026-12-06 · Opus 5.5 · PR #196
  - **M-5b** Node 22 → 26, one version everywhere · reviewed · 2026-12-06 · Opus 5.5 · PR #197
  - **M-6** dependency maintenance, January 2027 · queued · due 2027-01-24
  - **M-D1** restore drill, March 2027 · queued
- **Stage W — the workflow overhaul of December 2026** (D-55 to D-59)
  - **W-1** quick wins · built · 2026-12-04 · Opus 5.5 · PR #165
  - **W-7** data safety · built · 2026-12-04 · Opus 5.5 · PR #166
  - **W-2a** small logs · built · 2026-12-04 · Opus 5.5 · PR #167
  - **W-2b** the start-of-session brief and the size limit · built · 2026-12-04 · Opus 5.5 · PR #168
  - **W-3** the review fence · reviewed · 2026-12-04 · Opus 5.5 · PR #169
  - **W-4a** one home per rule: CLAUDE.md, the rules, the doors · built · 2026-12-04 · Fable 5.2 · PR #170
  - **W-4b** one home per rule: the protocol · built · 2026-12-04 · Fable 5.2 · PR #171
  - **W-4c** the Prisma skills and the borrowed ideas · built · 2026-12-04 · Fable 5.2 · PR #172
  - **W-5a** Dependabot: monthly, grouped, a week's wait · built · 2026-12-04 · Opus 5.5 · PR #173
  - **W-5b** the notes-only fast path, pinned Actions, the self-test step · reviewed · 2026-12-05 · Opus 5.5 · PR #187
  - **W-5c** the test-removal check · reviewed · 2026-12-05 · Opus 5.5 · PR #189
  - **W-6a** the preview-only test login · reviewed · 2026-12-05 · Opus 5.5 · PR #190
  - **W-6c** a preview's cookie opens no copy of the live site · built · 2026-12-05 · Opus 5.5 · PR #191
  - **W-6b** a click-through test in Safari's engine · reviewed · 2026-12-06 · Opus 5.5 · PR #192
  - **W-8** one list of what is protected · built · 2026-12-06 · Opus 5.5 · PR #195
  - **A-2a** the review of what changed since August · built · 2026-12-06 · Fable 5.2 · PR #207
  - **A-2b** the three measurements · built · 2026-12-06 · Fable 5.2 · PR #208
  - **W-9** the preview copy's own password, production protected (D-78, D-92, D-93) · built · 2026-12-06 · Opus 5.5 · PR #210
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
  - **W-18** less rule text loads · built · 2026-12-27 · Opus 5.5 · PR #309
  - **W-19** a build session reads its slice of the work log (W-19b split off; D-143) · built · 2026-12-27 · Opus 5.5 · PR #310
  - **W-19b** the protocol points to the always-loaded files · built · 2026-12-27 · Opus 5.5 · PR #311
  - **W-20** reading habits (D-143) · built · 2026-12-27 · Opus 5.5 · PR #312
  - **W-21** a brief's shape (D-144; W-21b split off) · built · 2026-12-27 · Opus 5.5 · PR #313
  - **W-21b** rules that can go (D-145) · built · 2026-12-27 · Opus 5.5 · PR #314
  - **W-22** cloud sessions and Projects (D-146: wait) · built · 2026-12-27 · Opus 5.5 · PR #315
- **Stage D — the redesigns** · forward-declared: D-1 to D-6 are in the plan, none briefed before its canon (hard rule 4).
- **History before this log** — 2026-03-28 to 2026-07-02, under the retired GSD process: `docs/archive/planning/` and `work-log-2026-12-04.md` beside it.
