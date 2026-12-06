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
- **A session's dated note** (`YYYY-MM-DD · model · one line`) → the foot of `docs/process/work-log/journal/YYYY-MM.md`, the current month, append-only. Never required reading; search it for history.
- **The long story** — what was measured, tried and ruled → the PR description, which the squash commit links. A record that used to need its own notes-only PR rides on the next real one.
- **Drift and rulings** → `docs/process/work-log/drift.md`, open rows on top; a ruling is found by searching its `D-` number. Read the open rows that touch your item.
- **Notes to future sessions** → `docs/process/work-log/notes.md`. Read only the notes whose `## ` header names your item or stage, **never the file whole**.
- **Wishes and ideas** → `docs/process/work-log/backlog.md`. Read at `/cleanup`, `/tweak` and `/plan-feature`.
- **Pre-existing warts** → `docs/process/maintenance-ledger.md`. A build session searches its Open list for the files its item touches; `/cleanup` is the one door that reads all of it (protocol §9).
- **The plan** — briefs, objectives, traps, done-whens → `docs/process/build-plan.md`: **that file is the plan, this one is the state.** Finished briefs → `docs/process/build-plan-finished.md`, the spec `/stage-review` checks against.
- **History** → `docs/archive/` (history, not authority): `work-log-2026-12-04.md` (every stage table with its full notes, before W-2a), `maintenance-ledger-resolved.md`; older history in `docs/process/work-log-archive.md` and git.

**Archive by date** (protocol §4): a finished item's line (`built`, `reviewed`, `done`, `accepted`) stays here 30 days after its date (`built, awaiting review`, `in progress` and `blocked` never leave by date). The first session that ends after that moves the line, verbatim, to the foot of the current month's journal, and moves the item's brief to `docs/process/build-plan-finished.md`, leaving its heading as a stub. A stage whose items have all left keeps one line. A handoff or failure note (protocol §9) sits beside its item's line until the resuming session finishes, then moves to the journal.

---

## Up next — the running order

The single ordered list of coming sessions: **what Beth types**, and what it is. **Every session
updates this queue before it ends** (pop the finished row, add rows the session created) **and
closes by telling Beth the new top row — the literal thing to type.** No session ends without
telling her the next one.

The queue is **Beth's to reorder anytime** — say the word in any session, or at `/cleanup`.
`/progress` reads this queue and never changes it. Model lanes are not a column: **Opus is the
default**, and a row says otherwise only when it is otherwise (protocol §1).

1. `/work-item W-9` — **The preview copy gets its own password** (D-78) — the preview database key very likely opens production too; Neon's protected-branch setting or, failing that, the app's own role on production. Opens with Beth's screenshots before each Create; also Vercel's `AUTH_SECRET` type, her decision
2. `/work-item W-9b` — **A preview build cannot migrate production** (A2-3, D-87) — the deploy guard checks which environment it runs in, not only that two settings agree. Gated
3. `/review W-9b` — the fresh review that merges W-9b — **Lane: Fable**
4. `/broken` — **Two charts with no file** — found at W-7's restore drill (2026-12-04): Cat In Alps and Censored Eggplant are the only 2 of 171 charts with no chart file; Beth: "all three should have files associated with them". Live data, not the backup. Check whether the objects still sit in R2 and how the rows came to be missing. **Lead from A-2a:** a file attached on the chart's **edit** screen uploads and is never recorded (A2-1); ask Beth how these two got their files, and look under `files/unsaved/`. If that is the cause, this session may make F-21's change itself and F-21 is popped (D-84)
5. `/work-item F-21` — **The upload box leaves the edit screen** (A2-1, D-84) — files are added from the chart's own page; the edit save's missing tests first. Preview before merge
6. `/stitch-fact` — **Three questions from the 2026-12-06 `/cleanup`** — the calculator's fallback settings, 14 count, 2 strands, over one (D-81); whether fabric exactly the required size counts as fitting (A-2b); what Beth means by her daily stitch average (D-83). Also corrects two stale lines in `docs/domain/` (D-89)
7. `/work-item F-22` — **The supply quick-add** (A2-2, D-87) — "Create & Add" keeps the stitch count; a second code-less thread can be added; the server's reason is shown; a beads-only table's footer reads right. Preview before merge
8. `/work-item F-23` — **Sessions read right** (A2-5, A2-6, D-87) — today's session no longer reads "Yesterday" by evening; the session dialog's messages, photo and project are right. Preview before merge
9. `/work-item W-10` — **The fence's slivers** (D-80, D-89) — the reviewers' folder and the other files that ought to be protected, and the guard's known gaps. Opens by asking Beth's word on each gate change. Gated
10. `/review W-10` — the fresh review that merges W-10 — **Lane: Fable**
11. `/work-item W-11` — **One-line journal notes** (look-back, D-91 ①) — a session's journal note is one line; the brief stops flagging the journal's size
12. `/work-item W-12` — **Splits without a stop** (D-91 ②) — a session splits as recommended and tells Beth at the close
13. `/work-item W-13` — **One review pass on notes-only changes** (D-91 ③) — the checklist pass alone; code keeps both. Gated
14. `/review W-13` — the fresh review that merges W-13 — **Lane: Fable**
15. `/work-item M-6` — **Dependency maintenance, January** — **due 2027-01-24**; the monthly security check and the list of majors behind. **Move it up when the date nears**: date-driven rows sink
16. `/work-item C-1a` — **The line in the label and the natural sort** (D-53) — "Kreinik · Very Fine #4 Braid · 002 Gold" wherever a thread is named; 002HL sorts among the numbers; two outdated hints go. Preview before merge
17. `/work-item C-1m` — **The discontinued mark** (D-51) — "Discontinued" and the suggested substitute beside a colour's name; a tick box and note on the thread form. Preview before merge
18. `/work-item C-1c` — **Corrections come from the list** (A2-4, D-85) — a catalogue colour's code and brand are read-only in the app; a list correction moves the row, never adds a second; near-identical codes match; DMC's 868 and 967 faults; two delete dialogs tell the truth. Gated; before C-1b
19. `/review C-1c` — the fresh review that merges C-1c — **Lane: Fable**
20. `/work-item C-1b` — **The Kreinik catalogue** (D-42, D-43, D-51) — Blending Filament, Very Fine #4 and Fine #8 Braid as Kreinik's chart marks them, discontinued colours marked. Opens by asking Beth to reset the preview copy; merges on her word
21. `/work-item C-1d` — **DMC's discontinued colours** (D-51) — 3880–3895, marked, each with its usual swap; Beth's 3887 stays as entered. Opens by asking Beth to reset the preview copy; merges on her word
22. `/plan-feature DMC's other threads` — **DMC's variegated, Variations and Light Effects threads** (D-51 ④) — needs facts from Beth first. **Lane: Fable**
23. `/work-item C-2` — **The Mill Hill bead catalogue** (D-42) — about 500 beads across twelve lines. Merges on her word
24. `/work-item C-3` — **The Anchor catalogue** (D-42) — opens by asking Beth whether the dataset's licence note is basis enough. Merges on her word
25. `/work-item F-16b` — **The brand form** (D-40, D-42) — lines, their lengths and strands; picking a line when adding a thread. Preview before merge
26. `/work-item F-20` — **The project's own count** (D-79) — the COUNT box saves to the project, used until a fabric is linked; opens by asking how the two interact. Gated
27. `/review F-20` — the fresh review that merges F-20 — **Lane: Fable**
28. `/work-item F-17` — **The stitching calendar, the progress total and the daily average** (SES-001–003, D-82, D-83) — weeks start Monday; the total worked out when read; one daily average. Gated — preview, then stops at `built, awaiting review`
29. `/review F-17` — the fresh review that merges F-17 — **Lane: Fable**
30. `/work-item F-18` — **Kitting counts each line once** (KIT-005). Preview before merge
31. `/work-item P9c` — **the gated half of P9** — four stats scans, the indexes, no-duplicate names for storage locations and stitching apps. Gated
32. `/review P9c` — the fresh review that merges P9c — **Lane: Fable**
33. `/work-item P9b` — **page-by-page Sessions and Supplies lists** — preview before merge
34. `/work-item F-8` — **housekeeping batch** — eighteen small behind-the-scenes fixes; merges on green
35. `/work-item F-29` — **housekeeping batch two** (D-89) — seventeen more, no visible change; merges on green
36. `/work-item M-3` — **Vitest 3 → 4** — same test count before and after, none loosened; merges on green
37. `/work-item F-24` — **Test-honesty repairs, round two** (A2-8, D-87) — tests that would pass with their code deleted; test-only, merges on green
38. `/work-item F-9` — **auth slivers** — login timing; the limiter counts per address and sender (D-86); a dead leftover removed
39. `/review F-9` — the fresh review that merges F-9 — **Lane: Fable**
40. `/work-item F-10` — **calculator tidy-up** — one over-count division, not two; one type for the settings; a Stryker run (D-88)
41. `/review F-10` — the fresh review that merges F-10 — **Lane: Fable**
42. `/work-item F-11` — **chart-form file check** — files attached at creation get the same safety check; session photos checked against their owner
43. `/review F-11` — the fresh review that merges F-11 — **Lane: Fable**
44. `/work-item F-12` — **picture-storage timeout** — a hung storage service can no longer stall a delete
45. `/review F-12` — the fresh review that merges F-12 — **Lane: Fable**
46. `/work-item F-13` — **storage code in its own folder** — opens by asking Beth to approve the locked-list change
47. `/review F-13` — the fresh review that merges F-13 — **Lane: Fable**
48. `/work-item F-26` — **Cover storage faults** (D-89) — three ways a cover's copies can go astray. Gated
49. `/review F-26` — the fresh review that merges F-26 — **Lane: Fable**
50. `/work-item F-14` — **three small visible fixes** (D-26). Preview before merge
51. `/work-item F-25` — **small visible fixes, second batch** (A2-9, D-87). Preview before merge
52. `/work-item F-27` — **Inputs agree with the server's rules** (D-89) — the wording is Beth's. Preview before merge
53. `/work-item F-28` — **The lint hold-back** (D-89) — the six React Compiler findings; merges on green
54. `/broken` — **Beth's visual bugs** — one bug per `/broken`, each previewed before it goes live. Repeat this row until her list is done
55. `/design-session` — **DS-1, the foundation session** — palette, type and token direction (D-06); output becomes D-1. **Lane: Fable.** Moved down by Beth on 2026-10-24. Also carries P14's image question and D-23's Safari empty-date-box question (backlog design-track inputs)
56. `/work-item F-15` — **test-date cleanup** — test fixtures stop using times the app never stores; merges on green
57. `/work-item M-D1` — **Restore drill, March 2027** — **due 2027-03-04**; the quarterly proof that the database comes back (W-7, D-60). Opens by asking Beth for three screenshots. **Move it up when the date nears**: date-driven rows sink

Gated items each add a `/review` row when they finish — the builder stops at `built, awaiting
review` and the review session merges.

**Standing recurrences** (detail in `docs/process/work-log/notes.md`, "Stage M — the two standing recurrences"): **dependency maintenance**, about monthly, in its own session, each run briefing the next as `M-<n>` — last M-5 (2026-12-06), next M-6, due 2027-01-24. **The restore drill**, quarterly — next M-D1, due 2027-03-04; a date-driven row sinks, so from February 2027 every `/cleanup` and `/progress` names M-D1's date and moves the row up within a month of it.

---

## Live stages — one line per item

Briefs live in `docs/process/build-plan.md`. Finished lines leave after 30 days (archive by date, above); every stage table as it stood before W-2a, with its full notes, is `docs/archive/work-log-2026-12-04.md`, and the lines that left at W-2a are under "Item lines that left the front door at W-2a" in `docs/process/work-log/journal/2026-12.md`.

- **Stage O — the workflow overhaul** · sealed 2026-08-16 · PR #72.
- **Stage A — the audit** · A-1 built 2026-08-17 (PR #75); its line has left. A-2 (split into A-2a and A-2b, D-77) is under Stage W.
- **Stage P — the A-1 burn-down** · 19 items finished 2026-08-17 to 2026-08-20; their lines have left. Live:
  - **P9b** the two paginated lists · queued
  - **P9c** schema/index half + stats scans · queued (R-2, which it waited on, is reviewed)
- **Stage F — post-audit fixes** · F-1, F-2, F-4, F-5, F-6, F-7, F-16a and F-19 finished, F-3 rerouted to DS-2; their lines have left. Live:
  - **F-8** housekeeping batch (18 ledger rows) · queued
  - **F-9** auth slivers · queued
  - **F-10** calculator hygiene · queued
  - **F-11** chart-form file verification · queued
  - **F-12** R2 request timeout · queued
  - **F-13** storage family in its own folder · queued
  - **F-14** three small visible fixes · queued
  - **F-15** calendar-date test fixtures · queued
  - **F-16b** the brand form (lines, lengths, strands) · queued
  - **F-17** stitching calendar and the progress total · queued
  - **F-18** kitting counts each line once · queued
  - **F-20** to **F-29**, adopted at the 2026-12-06 `/cleanup` (D-79, D-84, D-87, D-89): the project's own count · the edit-screen upload box · the supply quick-add · sessions read right · test honesty, round two · small visible fixes, second batch · cover storage faults · inputs and the server's rules · the lint hold-back · housekeeping batch two · all queued
- **Stage R — process-enabling fixes** · R-1, R-2 and R-3 finished; their lines have left. Nothing live.
- **Stage C — the supply catalogues**
  - **C-1** the catalogue loader · reviewed · 2026-12-03 · Opus 5.5 · PR #163
  - **C-1a** the line in the label + sort · queued
  - **C-1m** the discontinued mark · queued
  - **C-1c** corrections come from the list (D-85) · queued
  - **C-1b** the Kreinik catalogue · queued
  - **C-1d** DMC's discontinued colours · queued
  - **C-2** the Mill Hill bead catalogue · queued
  - **C-3** the Anchor catalogue · queued
  - **C-4** the rest of the brands she buys · not yet briefed
- **Stage M — maintenance recurrences** · M-1 and M-2 finished; their lines have left. Live:
  - **M-3** Vitest 3 → 4 · queued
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
  - **W-9** the preview copy's own password (D-78) · **W-9b** a preview build cannot migrate production (D-87) · **W-10** the fence's slivers (D-80, D-89) · **W-11** one-line journal notes · **W-12** splits without a stop · **W-13** one pass on notes-only PRs (D-91) · all queued
- **Stage D — the redesigns** · forward-declared; a redesign item cannot be briefed before its canon exists (hard rule 4). D-1 token swap + the four hot files · D-2 chart form + detail · D-3 browse + gallery · D-4 dashboard + stats · D-5 supplies + shopping · D-6 reference data — all not yet briefed.
- **History before this log** — nine milestones and 39 phases, 2026-03-28 to 2026-07-02, under the retired GSD process: `docs/archive/planning/` and the archive file above.
