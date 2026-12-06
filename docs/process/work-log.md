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

1. `/work-item A-2b` — **The three measurements** (split from A-2, D-77) — three tools run once: which code nothing uses, how much is copied, and whether the tests would catch a wrong number in the skein and fabric calculators. Read-only; adds its figures to A-2a's report (`docs/process/state-of-the-code-2026-12-06.md`). **Lane: Fable**
2. `/cleanup` — **Triage the codebase review** — A-2a's nine proposed items, 21 ledger rows and three parked questions, with A-2b's figures, one decision at a time. Placed here by A-2a (the stub's "one `/cleanup` to triage"); Beth's to move
3. `/broken` — **Two charts with no file** — found at W-7's restore drill (2026-12-04): Cat In Alps and Censored Eggplant are the only 2 of 171 charts with no chart file, and Beth says "all three should have files associated with them". Live data, not the backup: the restored snapshot and production agree. Check whether the objects still sit in R2 and how the rows came to be missing. Placed after A-2 by W-7 (D-56: machinery first); Beth's to move. **A lead from A-2a:** a file attached on the chart's **edit** screen uploads and is never recorded (report §3, A2-1); ask Beth how these two got their files, and look under `files/unsaved/`
4. `/work-item M-6` — **Dependency maintenance, January** — **due 2027-01-24**; the monthly security check and the list of majors behind. **Move it up when the date nears**: date-driven rows sink
5. `/work-item C-1a` — **The line in the label and the natural sort** (split from C-1, D-53) — a Kreinik colour says which line it is in ("Kreinik · Very Fine #4 Braid · 002 Gold") wherever a thread is named; codes like 002HL sort among the numbers; two outdated hint texts go. Ungated; preview before merge
6. `/work-item C-1m` — **The discontinued mark** (D-51) — the word "Discontinued" and the suggested substitute beside a colour's name wherever a thread is named, and a tick box and note on the thread form so Beth can mark any thread herself. Threads only. Preview before merge
7. `/work-item C-1b` — **The Kreinik catalogue** (D-42) — for Blending Filament, Very Fine #4 Braid and Fine #8 Braid (D-43), exactly the colours Kreinik's chart marks for each size, with the line in the label; its discontinued colours load marked, in the lines an archived chart gives and otherwise once each under "Size not listed" (32), because Kreinik gives them no size (D-51). Data and a preview; opens by asking Beth to reset the preview copy of her data; merges on her word
8. `/work-item C-1d` — **DMC's discontinued colours** (D-51) — the sixteen colours of 2013, 3880–3895, marked, each with its usual swap, no swatch. Beth's 3887 stays as she entered it. Data and a preview; opens by asking Beth to reset the preview copy of her data; merges on her word
9. `/plan-feature DMC's other threads` — **DMC's variegated, Variations and Light Effects threads** (D-51 ④) — Beth asked for these to follow the sixteen, ahead of Mill Hill. Needs facts from her first: whether she uses them, their lengths and how she uses them. **Lane: Fable**
10. `/work-item C-2` — **The Mill Hill bead catalogue** (D-42) — every bead on Wichelt's inventory sheet, about 500 across twelve lines, under Mill Hill with its line in the label. Data and a preview; merges on her word
11. `/work-item C-3` — **The Anchor catalogue** (D-42) — Anchor's colours, codes and names, under the Anchor brand F-16a created. Opens by asking Beth whether the dataset's one-word licence note is basis enough to ship its names. Data and a preview; merges on her word
12. `/work-item F-16b` — **The brand form** — Beth adds lines to a brand and sets each line's length (metres or yards) and whether it is split into strands or used whole; picking a line when adding a thread (D-40). Preview before merge · **moved behind the catalogues (D-42)**
13. `/work-item F-17` — **The stitching calendar and the progress total** — weeks start Monday everywhere; a session can carry the date where Beth is; width × height is the total when no stitch count is entered (SES-001–SES-003). Gated (stats layer) — preview, then stops at `built, awaiting review`
14. `/review F-17` — the fresh review that merges F-17 — **Lane: Fable**
15. `/work-item F-18` — **Kitting counts each line once** (KIT-005) — every thread colour, bead, specialty item and the fabric weighs the same in the kitting percentage. Ungated; preview before merge
16. `/work-item P9c` — **the gated half of P9** — the four whole-table stats scans, the indexes, and the no-duplicate-names rule for storage locations and stitching apps; unblocked by R-2. Gated
17. `/review P9c` — the fresh review that merges P9c — **Lane: Fable**
18. `/work-item P9b` — **page-by-page Sessions and Supplies lists** — UI-touching, preview before merge
19. `/work-item F-8` — **housekeeping batch** — eighteen small behind-the-scenes ledger fixes, no visible change; merges on green
20. `/work-item M-3` — **Vitest 3 → 4** — the test tool's own security warnings (never on the live site). Same test count before and after, none loosened; merges on green
21. `/work-item F-9` — **auth slivers** — login timing no longer hints at the address; a dead leftover removed
22. `/review F-9` — the fresh review that merges F-9 — **Lane: Fable**
23. `/work-item F-10` — **calculator tidy-up** — one over-count division, not two; no figure moves
24. `/review F-10` — the fresh review that merges F-10 — **Lane: Fable**
25. `/work-item F-11` — **chart-form file check** — files attached at creation get the same safety check as later ones
26. `/review F-11` — the fresh review that merges F-11 — **Lane: Fable**
27. `/work-item F-12` — **picture-storage timeout** — a hung storage service can no longer stall a delete
28. `/review F-12` — the fresh review that merges F-12 — **Lane: Fable**
29. `/work-item F-13` — **storage code in its own folder** — opens by asking Beth to approve the locked-list change
30. `/review F-13` — the fresh review that merges F-13 — **Lane: Fable**
31. `/work-item F-14` — **three small visible fixes** — the genre-already-exists message, the new cover in the gallery when its small copy fails, and the estimated-finish lines (D-26). Preview before merge
32. `/broken` — **Beth's visual bugs** — she has some to fix before the design session (2026-10-24); one bug per `/broken`, each previewed before it goes live. Repeat this row until her list is done
33. `/design-session` — **DS-1, the foundation session** — palette, type and token direction (D-06); output becomes D-1. **Lane: Fable.** Moved down by Beth on 2026-10-24. Also carries P14's image question (16 raw image tags, no shared component, no answer on sizing or failure states) and D-23's Safari empty-date-box question (backlog design-track inputs)
34. `/work-item F-15` — **test-date cleanup** — ~125 test fixtures stop using times the app never stores; test-only, merges on green
35. `/work-item M-D1` — **Restore drill, March 2027** — **due 2027-03-04**; the quarterly proof that the database comes back (W-7, D-60). Opens by asking Beth for three screenshots (plan, History window, schedule); Multi-step restore only. **Move it up when the date nears**: date-driven rows sink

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
- **Stage R — process-enabling fixes** · R-1, R-2 and R-3 finished; their lines have left. Nothing live.
- **Stage C — the supply catalogues**
  - **C-1** the catalogue loader · reviewed · 2026-12-03 · Opus 5.5 · PR #163
  - **C-1a** the line in the label + sort · queued
  - **C-1m** the discontinued mark · queued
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
  - **A-2a** the review of what changed since August · in progress — handed off, see note · 2026-12-06 · Fable 5.2 · PR #207

    **Handoff, 2026-12-06 (context budget; Beth: "Our context is batpoop high right now.").** Resume with `/work-item A-2a` on branch `item/A-2a-code-review`, PR #207.
    1. **Problems and handling:** two sweep claims were already in the ledger (the `auth.ts` cookie comment, 2026-12-05; the Need box, 2026-11-01) and were dropped. This window's shell ran Node 24, so npm commands used the `fnm` prefix in `notes.md`. Ten sweep reports returned inline are what filled the context.
    2. **Set aside:** duplication and dead code (A-2b's; report §5 lists what was tripped over). `docs/domain/` not edited (`/stitch-fact` only; a ledger row instead). Proposals are numbered A2-1 to A2-9 so they cannot be read as August's P items.
    3. **Beth's words:** the split, as she typed it: "Beth already ruled the split: A-2a the review of what changed since August, A-2b the three measurements" (D-77). No other ruling was made; the three drift rows are parked, not ruled.
    4. **Stands:** everything is written and pushed: the report (`docs/process/state-of-the-code-2026-12-06.md`), 21 ledger rows and one annotation, three open drift rows, D-77, both briefs, `docs/CONCERNS.md`'s CSP section, the queue. `npm run gate:notes` green. Seven files, all `docs/**/*.md`; zero app code.
    5. **Open, next action first:** ① layer 1 on PR #207, both passes delegated (`/code-review high`, then `checklist-reviewer` with the diff and A-2a's brief); ② fix or ledger what they find and post the record on the PR; ③ read CI, then merge (notes only, ungated, no UI); ④ flip this line to `built`, move this note to the journal, and tell Beth the top row.
    6. **The queue below is already as it will be after the merge:** row 1 `/work-item A-2b`, row 2 `/cleanup`.

  - **A-2b** the three measurements · queued · Lane: Fable
- **Stage D — the redesigns** · forward-declared; a redesign item cannot be briefed before its canon exists (hard rule 4). D-1 token swap + the four hot files · D-2 chart form + detail · D-3 browse + gallery · D-4 dashboard + stats · D-5 supplies + shopping · D-6 reference data — all not yet briefed.
- **History before this log** — nine milestones and 39 phases, 2026-03-28 to 2026-07-02, under the retired GSD process: `docs/archive/planning/` and the archive file above.
