# Cross-Stitch Tracker — Build Plan

**What this is:** the staged, numbered work-item queue. One item = one session = one branch =
one squash commit (protocol §1–2). Each item carries a brief. **This is the one home of a brief's
shape** (D-143, D-144; it binds briefs written from 2026-12-27, and live ones are not rewritten). A
brief is written the way you would hand a task to a coworker, not as a list of steps: the steps are
the build session's to choose. It has five parts:

- **Goal** — what the item is for and why it matters, in a few sentences.
- **Evidence** — where the facts are: the plan's sections, canon, domain facts, the code it starts
  from, and **each ruling it rests on, quoted**: Beth's words with the `D-` number and date, so the
  build session reads the ruling in the brief instead of chasing it through `drift.md` or the plan.
  The quote is a copy; drift stays the record.
- **Standard** — the bar the work is held to and its edges: what it must match, what it leaves
  alone, whether it is review-gated or touches the gate.
- **Traps** — only where a real failure earned one (an incident, a ruling, a guess that went wrong),
  each saying which. A brief with none has none.
- **Done-when** — literal: clauses a reviewer can check one at a time.

Short is not vague: the goal still names its evidence, its standard and its scope. Statuses live in `docs/process/work-log.md` — **this file is the plan, the
log is the state.** The **Up-next queue** at the top of the work log holds the running order:
what Beth types next. **This file keeps the briefs still to be built:** 30 days after an item
finishes, its brief moves verbatim to `docs/process/build-plan-finished.md` and its heading stays
here as a one-line stub (protocol §4).

**How items enter this plan, three ways:** seeded here (the 2026-08-16 workflow overhaul, from
the dissolved Phase 41 — Beth's ruling D-10), `/plan-feature` sessions (features out of
`docs/process/work-log/backlog.md`), and `/cleanup` rulings (fix batches out of
`docs/process/maintenance-ledger.md`). A design session's approved canon also queues a **fidelity
rebuild item** here — canon never merges straight into code (protocol §8, `/design-session`).

**Ordering:** stages run in order unless Beth rules otherwise; items within a stage are
independent unless a brief says so. Two hard sequencing facts, both from Beth's ruling D-09
(_audit → wart burn-down → design track_ — the queue is managed before new work):

- **A-1 runs before Stage F.** The fix stage burns down what the audit finds, so the audit's
  findings and these seeded briefs get triaged together at one `/cleanup`, not twice.
- **Stage D cannot be briefed until DS-1 lands.** Its items are forward-declared below, not
  specified — writing a redesign brief before the design canon exists is hard rule 4's banned
  move wearing a build-plan hat.

**Lanes:** **Opus is the default build lane** — briefs pre-write the boundaries and the protocol
rails hold the steps. Fable keeps the judgment work: the A-1 audit, `/plan-feature`, design
sessions, and `/review`/`/stage-review` (protocol §1, §5). A brief names a lane **only when it is
not Opus**; there is no per-item lane line otherwise.

**Review-gating:** a brief that touches protocol §5's sensitive cores says so in its own text and
merges only from a fresh `/review` session, never from the session that built it (hard rule 3).
Path list: `.claude/hooks/review-gated-paths.txt`.

---

## Stage A — the audit (Beth's ruling D-09, requirement #2)

### A-1 Whole-codebase quality + security audit

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

## Stage P — the A-1 burn-down (adopted at the 2026-08-17 `/cleanup`)

The audit's proposed items P1–P12 adopted as build items with Beth's rulings applied, plus two
items the same `/cleanup` created (P13, P14). **The report section is the brief:** each P1–P12
item's full spec — evidence, file lists, defect-by-defect detail — is
`docs/process/state-of-the-code-2026-08-17.md` §3 under the same number; the entries below add
only the rulings and cross-item wiring decided at triage. Rulings cited below are in
`docs/process/work-log/drift.md` (Ruled, 2026-08-17). Running order: the work-log queue.

### P1 Outer fence + login rate limit — **gated (auth core)**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P2 R2 upload-action hardening — **gated (R2 core)**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P3 Delete the superseded shopping feature + orphans — **approved 2026-08-17**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P4 Session dates land one day early in stats — **partly gated (stats queries)**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P5 Stats cache invalidation: complete the writer side

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P6 Honest failure states: stop rendering errors as zeros

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P7 One fabric calculator — **absorbs F-2; gated (fabric calculator)**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P8 R2 orphan lifecycle — **gated (R2 core)**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P9 Query scale + data integrity: the unbounded-read batch — **split by Beth 2026-08-20**

The size check fired, and a second finding fired with it. P9 as briefed was seven read surfaces
plus a gated migration — three sessions, not one. The finding is worse than size: **the repo has a
migrations folder but no migration pipeline** (drift, 2026-08-20). One migration directory covers 5
of 18 models, nothing in the build or CI runs `migrate deploy`, and this machine has no `.env.local`
— so a hand-written `migration.sql` would merge green and leave Neon untouched. Beth ruled: build
the invisible half today, split the rest.

The original objective stands unchanged — report §3 P9, the surfaces that break first at 500+
charts. It is now carried by three items.

#### P9a The invisible half, dashboard side — **built 2026-08-20**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

#### P9a-2 The invisible half, gallery and Pattern Dive side — **built 2026-08-20**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

#### P9b The paginated Sessions list — **UI-touching; preview before merge; the Supplies half split off 2026-12-23 as P9e**

- **Objective:** `/sessions` (every session ever logged, one presigned photo URL each) becomes
  page-by-page.
- **Traps:** `getSessionHistory` (`src/lib/queries/stats/session-history.ts`, `PAGE_SIZE = 25`)
  plus `stats/search-params.ts` and `session-history-table.tsx`'s Prev/Next block are the only
  pattern in the repo. Reading it is fine; **the query is a gated file — do not edit it.** Its
  Prev/Next block is itself broken (ledger, 2026-12-23): copy the shape, not the missing
  `shallow: false`.
- **Done-when:** the list paginated test-first, presign bounded to the visible page, Beth has
  seen the preview; gate green.

#### P9e The paginated Supplies list — **split from P9b 2026-12-23; UI-touching; preview before merge**

- **Objective:** `/supplies` (the whole catalogue, all three tabs, sorted in JS and filtered in the
  browser) becomes page-by-page.
- **Traps:** ① **Copy P9b, not the stats table:** `src/app/(dashboard)/sessions/search-params.ts`,
  `sessions-page-client.tsx` (`useQueryStates` with `shallow: false`; nuqs's default changes the
  address and fetches nothing), `getAllSessions` (count first, a page past the end shows the last
  one) and the shared `src/components/ui/page-controls.tsx`. ② `getThreads` has no SQL `orderBy`
  because the order is `naturalSortByCode`, and search, brand and colour-family filters run
  client-side over the full catalogue in `supply-catalog.tsx`. Paginating means moving sort **and**
  search **and** filters to the server, or the page shows the wrong rows. Reading only ids and sort
  keys, sorting those, then fetching the page's rows needs no migration; a sort column or a
  collation does, and that is gated (a split or a `/review`). ③ `getThreads`, `getBeads` and
  `getSpecialtyItems` also feed the project's supply pickers (`server-action-adapter.ts`,
  `chart-merged-form.tsx`), which want every match: do not page those. ④ The colour-family,
  discontinued and brand views, and any count on a tab or brand, must be of the catalogue, not of
  the page shown.
- **Done-when:** the three tabs paginated test-first, with search, filters and order right across
  pages; Beth has seen the preview; gate green.

#### P9c The stats scans — **the gated half of P9, cut to its stats queries 2026-12-23 (D-118); the database half is P9d**

- **Objective:** the whole-table session scans in `src/lib/queries/stats/` (`day-of-week.ts`,
  `personal-bests.ts`, `record-detection.ts` — the last runs on **every session write**) read a
  bounded number of rows, whatever the size of the table. No figure changes.
- **Filed at the 2026-12-06 `/cleanup` (D-89):** `getAvailableYears` has no caller, so it is deleted
  with its export and its own test (Beth's word on the test: D-118) · `genre-insights.ts` selects only
  what it reads · the session-history cache key accepts only a real project id or none.
- **Done-when:** the three scans bounded test-first; `getAvailableYears` deleted; the genre and
  session-history changes each test-first; the ledger's `getAvailableYears` row Resolved and the
  2026-12-06 inefficiencies row closed on its gated half; fresh `/review`.

#### P9d The database half — **split from P9c 2026-12-23 (D-118)**

- **Objective:** one migration, on the pipeline R-2 built (D-24), carrying: the missing indexes,
  `ProjectThread.threadId` and `Thread.lineId` among them (ledger row 2026-12-06; **as built, `Thread.brandId`**: the ledger row names a
  brand's threads, and `(lineId, colorCode)` already serves `lineId`) · `@@unique([userId, name])`
  on `StorageLocation` and `StitchingApp` (ledger row 2026-08-16; **as built, on the name in lower
  case**, D-119) · a check that `Project.overCount` is 1 or 2, so the three
  unchecked `as 1 | 2` narrowings become true by construction (ledger row 08-18) · constraints for
  `Fabric.type`, `colorFamily` and `colorType` (row 08-19).
- **With it, in the code:** the unscoped `project.updateMany` on both delete paths
  (`storage-location-actions.ts`, `stitching-app-actions.ts`) · a friendly "that name is taken" for a
  duplicate (P2002) on create and update in both · `schema.prisma`'s `// Calculator settings (Phase 7)`
  comment, a planning-doc reference the conventions ban (rerouted from P11).
- **Traps:** ① **it can fail on data.** Beth resets Neon's `preview` from production before the PR's
  preview runs (`docs/INTEGRATIONS.md`, Migrations), and the session then reads `preview` for duplicate
  names, over-counts other than 1 or 2, and fabric values off the lists; any found are Beth's to
  settle before the migration is written. ② the allowed fabric values are the app's lists in
  `src/types/fabric.ts`: check each against `docs/domain/` or the spec before a constraint makes it
  permanent. ③ `check:migrations` cannot see a check constraint, so each needs its own rehearsal on
  the embedded Postgres, refusing a bad row. ④ whether "Bin 1" and "bin 1" are the same name is
  Beth's to say. ⑤ list the indexes from the queries that run, not by guess.
- **Done-when:** indexes, uniqueness and checks real in Neon, not merely committed; both deletes
  scoped to the user and both duplicates answered kindly, test-first; the ledger rows of
  2026-12-06 (indexes), 08-16 (the two models), 08-18 and 08-19 Resolved, and the schema comment sliver
  of the other 08-16 row closed; fresh `/review`.

### P10 Dependency patch session

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P11 Small honest fixes — **split by Beth 2026-08-19; batch one merged**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P11b The two rulings Beth made on 2026-08-17 — **gated; `/review` follows**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P12 Test-honesty repairs — **removals approved 2026-08-17**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P13 One validation boundary — **created at the 2026-08-17 `/cleanup`; split by Beth 2026-08-19 (D-20)**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P13b The upload half of one validation boundary — **gated; `/review` follows**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P14 Gate alignment — **gate-config changes pre-approved 2026-08-17**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P15 Optimize chart cover images — **created by Beth's ruling during P2 (2026-08-17)**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### P16 Shrink the chart covers already in the library — **created by Beth's ruling during P15 (2026-08-17)**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

## Stage F — post-audit fixes (seeded from the dissolved Phase 41, Beth's ruling D-10)

Phase 41 was "Series Polish & Bug Fixes". D-10 dissolved it: **its genuine bugs are these three
briefs**; its series _display_ polish (SERIES-02, SERIES-03 — old backlog 999.86, .87, .88, .89)
went to the design track and is recorded in `docs/process/work-log/backlog.md`. Nothing was
dropped and nothing is done twice.

**These three are seeded, not scheduled.** They run in the Stage F burn-down after A-1, so the
audit's findings and these are triaged with Beth in one `/cleanup` (D-09). If A-1 finds a
deeper cause under any of them, the brief is rewritten before it is built — a seeded brief is
not a promise that the diagnosis below is right.

### F-1 Series creation bugs — designerName and the dialog's pending text

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### F-2 Fabric matching excludes projects with no fabric assigned

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### F-4 Over-count is missing from the fabric size calculation

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### F-5 "Fits if you stitch it over one" — the qualifier, not the hiding

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### F-3 Supply stitch-total hint is invisible outside Details mode

Rerouted to DS-2/D-2, not built (a design-track input in `backlog.md`) — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### F-7 The chart form's calculator settings are never saved — **created at the 2026-10-24 `/cleanup`**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### F-8 Housekeeping batch — **approved by Beth at the 2026-10-24 `/cleanup` (trivial-batch)**

- **Objective:** close eighteen ungated ledger rows in one `fix/` branch, no visible change. Each
  is a ledger row (verified live 2026-10-24); the row's own text is the spec.
  - **Behaviour (test-first):** project start/finish/FFO dates written through `parseCalendarDate`
    (`chart-actions.ts`, row 08-17) · `updateSupplyAcquired` calls `revalidateTag("stats", …)` with
    its rule test (row 08-17) · `settled()` rethrows every Next control-flow signal via
    `unstable_rethrow` — verify the export in `node_modules/next` (row 08-19) · Pattern Dive's
    `include` narrowed to `select`, its shape test following (row 08-20) · the inline brand/designer
    dialogs stop normalising blanks (row 08-19) · `validations/supply.ts` takes its enum lists from
    `src/types/supply.ts`, keeping D-19's messages (row 08-19) · the dead `chartId` prop on
    `CoverImageUpload` removed (row 08-20).
  - **Hygiene:** the `// ───` marker sweep (row 08-19) · one `formatNumber` in `src/lib/utils/`
    (row 08-19) · the dead `group` class in `hero-cover-banner.tsx` (row 10-14, part ②) · the
    `digitalFileUrl` test-title rename (row 08-19) · `supplies-tab.gaps.test.tsx` asserts on its
    spy or its header stops claiming it (row 08-20 — strengthen, never weaken) · `SECURITY.md`'s
    10MB figures (row 08-19) · the broken ledger table (row 08-19).
  - **Beth's four rulings (D-25, same `/cleanup`):** delete `src/components/placeholder-page.tsx`
    **and its test — removal approved on the record** (row 08-20) · pin the test run to
    `TZ=America/Edmonton` (row 08-17, no-TZ-pin) · add `src/generated/**` to `globalIgnores` (row
    08-20, lint edges ①; ② stays as designed) · re-export `userEvent` from `test-utils` and move the
    43 direct imports onto it (row 08-17). Items 2 and 3 are gate-config changes — pre-approved by
    D-25, say so in the PR.
- **Traps:** ① No gated path — if one turns up, that fix leaves the batch. ② A renamed or rewritten
  test asserts the same or more, never less (hard rule 2). ③ Each row moves to Resolved in the PR.
- **Done-when:** every listed row Resolved, gate green, layer-1 review passed; merges on green.

### F-9 Auth slivers — **queued by Beth at the 2026-10-24 `/cleanup`; gated — `/review` follows**

- **Objective:** two ledger rows on gated auth files. ① `authorizeCredentials`'s wrong-email
  short-circuit skips `bcrypt.compare`, so response timing reveals the login address (row 08-17,
  `src/lib/auth.ts`) — compare against a fixed dummy hash on that path. ② The dead `LoginInput`
  `z.infer` export in `src/lib/validations/auth.ts` (row 08-19) — delete it.
- **Traps:** ① The rate limit must still be recorded before any hashing (`.claude/rules/auth-patterns.md`).
  ② Test the _shape_ (compare is called on both paths), never wall-clock timing — a timing test is flaky.
- **Also carries — the 2026-12-06 `/cleanup`:**
  - **③ The limiter counts per address and sender together** (D-86, Beth: "Count per device, in F-9
    (Recommended)"; A-2a's A2-7). Its only key is the submitted email (`rate-limit.ts:58-75`,
    `auth.ts:62`), so anyone who knows Beth's address can keep her correct password refused by
    sending five wrong ones every 30 seconds. Keying on the sender as well lets her through, and
    gives a guesser on many machines more tries: the trade she chose.
  - **④ The shared-key wording** (D-89; ledger row 2026-12-05, `auth.ts:124-125` and
    `auth.test.ts:341`): the `jwt` check's comment and a test title still say Preview and Production
    share the cookie key, untrue since W-6c (D-74). The title's rename needs the
    `Test-Removal-Approved:` trailer (D-71) with Beth's word.
  - `LoginInput` (② above) is also the knip-confirmed part of the 2026-12-06 row on unused type
    names; its three fabric names are F-29's.
  - **The fence's exclusions are by prefix** (F-24, 2026-12-24; ledger row 2026-12-06, the
    matcher): asked through Next's own matcher, `/api/authors`, `/api/authX`, `/_next/imageX`,
    `/favicon.icox`, `/icon-a.pngs` and `/manifest.webmanifesto` all pass outside the fence. No such
    route exists today; one added later would arrive unfenced. End each exclusion where its name ends,
    in `src/proxy.ts`. The failing test, for the "sends %s through the fence" table in
    `src/proxy.test.ts`: those six paths. `/api/auth/…` and everything under `/_next/static/` stay
    outside.
- **More traps (D-86):** ③ **"Device" was the plain word put to Beth; what the server can tell
  apart is the request's address as Vercel reports it.** Read Auth.js v5's `authorize` signature
  (what request it receives) and Vercel's current docs on the forwarded-address headers, which a
  client can set and which Vercel overwrites, before choosing the header (hard rule 8). A request
  with no address falls back to the email alone, never to one shared bucket. ④ Both login entry
  paths key the same way: `login/actions.ts` peeks at the limiter and must ask with the same key.
  ⑤ The click-through test signs in to the test address from CI runners; check what the new key
  does to its rate-limit handling (`e2e/` is gated too) and to `quality-gates.md`'s "held off by the
  rate limit" note. ⑥ `docs/CONCERNS.md`'s limiter section says what the new key bounds and what it
  does not.
- **Done-when (added):** test-first: the six near-miss paths reach the fence and the matcher row is
  Resolved · five refusals from one sender do not refuse the same address
  from another, and five from one sender still refuse that sender · the peek and the record use the
  same key · the comment and the title say what is true, the rename carrying Beth's word · the
  `docs/CONCERNS.md` section current · the 2026-12-05 row Resolved.
- **Done-when:** test-first; both rows Resolved; gate green; fresh `/review`.

### F-10 Calculator hygiene — **queued by Beth at the 2026-10-24 `/cleanup`; gated — `/review` follows**

- **Objective:** ① `skein-calculator.ts` divides `fabricCount / overCount` inline while
  `fabric-calculator.ts` has `calculateEffectiveCount` — one rule (FAB-004), one implementation (row
  08-18). ② `classifyFabricFit` takes the piece's count as a separate argument that must always be
  the piece's own — make the signature say so (row 08-18). ③ The planning-doc comment sliver at
  `fabric-calculator.ts:5` (comment-sweep row, routed here 2026-08-19).
- **Traps:** ① Pure refactor — every existing calculator test passes unchanged; no figure on screen
  moves. ② Domain constants untouched (hard rule 5).
- **Also carries — the 2026-12-06 `/cleanup`:** ④ the `CalcParams`/`CalculatorSettings` arm of the
  08-17 boundary/validation duplication row (D-89): one domain-default type under two names, with
  its defaults in three sources. One type and one defaults constant; the junction arm stays F-18's.
  **The default values do not move:** 14 count, 2 strands, over one are Beth's (**THR-018**,
  2026-12-10, D-81), so this item gathers them into one place exactly as they are, citing THR-018.
- **Done-when (added, D-88, Beth: "Both one-offs (Recommended)"):** Stryker is run over the
  calculator files this item changes, as A-2b ran it (`docs/process/state-of-the-code-2026-12-06.md`
  §8.3): outside the working folder, with no package added to `package.json` or the lockfile, and
  every surviving change named in the PR, sorted as a missing test or a change that cannot matter ·
  the 08-17 row's `CalcParams` arm Resolved.
  §8.3 was proved on Vitest 3.2.7 and M-3 moved to 5.1.2 without the Node switch it names. The runner
  (`@stryker-mutator/vitest-runner` 10.2.0) declares support for `vitest` 2 and up; prove it on one
  file first.
- **Done-when:** rows Resolved, existing suite green unchanged plus any new seam test; fresh `/review`.

### F-11 Chart-form file verification — **queued by Beth at the 2026-10-24 `/cleanup`; gated — `/review` follows. Split at `/work-item F-11`, 2026-12-24 (D-124): the session photos and the two exported storage helpers went to F-11b**

- **Objective:** files attached while creating a chart get the verification `addChartFile` already
  performs. Three ledger rows, one write path: P2's `createChartAndProject` client-metadata row and
  P8's duplicate of it (both 08-17 — merge them), and `chartFormSchema`'s `fileKeys` accepting any
  owner segment (row 08-19). Read size/type back from the stored object (`HeadObject`, via the helper
  in gated `chart-file-actions.ts`) and fence `fileKeys` the way P13b fenced cover keys.
- **Traps:** ① Reuse P13b's key-ownership rule and `resolveChartFileContentType`; don't write a
  second one (`.claude/rules/form-patterns.md`). ② A refused file must name itself to Beth, not fail
  the whole save silently.
- **Also carries — the 2026-12-06 `/cleanup` (D-89, Beth: "Yes, as recommended"):**
  - ledger row 2026-12-06 (`chart-file-actions.ts:27-43,95-98`): `describeStoredObject` returns
    `null` for every error, so an outage reads "That upload could not be found in storage";
    `r2.ts`'s `isNotFound` tells the two apart.
  - A-2a's annotation on the 08-19 `fileKeys` row: once a copied key exists, `deleteChartFile` or
    `deleteChart` on the copying chart deletes the shared object, so **this is a deletion path**, not
    copy-only.
  - ledger row 2026-10-25 (`validations/chart.ts`): `fileKeys` has no `.max()` and a `genreIds`
    entry is an unbounded `z.string()`.
  - A2-9's gated bullet: deleting a chart file during a database blip leaves a dead dialog, because
    `deleteChartFile` has no `try` and the dialog's catch only logs (`chart-file-actions.ts:133-159`).
- **More traps:** ③ **The `fileKeys` cap is Beth's number: 50 (D-124).** The `genreIds` entry rule is
  the boundary's own (`.min(1)` and a length cap).
- **Done-when:** test-first: an outage and a missing object give different messages · a copied file key
  is refused at create, so the deletion path cannot arise · both caps enforced with Beth's number ·
  a refused chart-file delete returns `{ success: false }` and the dialog says so · the 08-17 pair, the
  08-19, 10-25 and 12-06 `describeStoredObject` rows Resolved; gate green; fresh `/review`.

### F-11b Session photos belong to their session — **split from F-11 2026-12-24 (D-124); gated — `/review` follows**

- **Objective:** ledger row 2026-12-06 (`validations/session.ts:22`, `session-actions.ts`,
  `upload-actions.ts`): a session's `photoKey` is never checked against its owner, so a hand-made
  request can make the app delete another session's photo or a chart's cover. Fence it as F-11 fenced
  `fileKeys` and P13b the covers. Beside it, `deleteFile` and `processAndStoreImage` are exported from a
  `"use server"` file, so each is an endpoint any signed-in request can call; `deleteFile` checks the
  key's grammar and no row.
- **Traps:** ① The owner segment is the **project's** id on a fresh upload (`log-session-modal.tsx`,
  `handlePhotoUpload`) and the **session's** id once optimised (`processAndStoreImage`), so an edit that
  keeps its photo sends the second kind. ② The dialog uploads under whichever project is picked at that
  moment: check what happens when Beth picks a photo and then changes the project, because a fence on
  the project's id alone would refuse her honest save. ③ The owner segment alone does not stop a key
  another session's row already names; F-11 asks the database too (`findRecordedChartFileKey`).
  ④ Un-exporting the two helpers, or fencing them, must keep every caller working; find the callers
  first (`session-actions.ts`, `cover-optimization.ts`). A plain module beside them is F-11's shape
  (`chart-file-verification.ts`), and a new file needs Beth's yes to join the review-gated list (D-125).
- **Done-when:** test-first: a session key owned by another session or a chart is refused and nothing is
  deleted, on create and on edit · neither helper is callable as an endpoint without an ownership check ·
  Beth's own path (new photo, kept photo, replaced photo, project changed after the photo) still saves ·
  the row Resolved; gate green; fresh `/review`.

### F-12 R2 request timeout — **queued by Beth at the 2026-10-24 `/cleanup`; gated — `/review` follows**

- **Objective:** the `S3Client` in `src/lib/r2.ts` sets no request timeout, so an R2 outage that
  hangs can hold `deleteChart` until the Vercel function dies and turn a finished delete into an
  error (row 08-17). Give the client a bounded timeout and decide, per caller, what a timeout means.
- **Traps:** ① Verify the AWS SDK v3 `requestHandler` timeout options in `node_modules/` (hard rule 8).
  ② A delete whose database half succeeded must still report success; the orphan is logged, not surfaced.
- **Also carries — the 2026-12-06 `/cleanup` (D-89, Beth: "Yes, as recommended"):** ① ledger row
  2026-12-04 (`r2.ts:176-182`): the three `console.error` calls put `context` into the format
  string (code-scanning alerts #2–#4); pass it as its own argument. ② From the 2026-12-06
  session-photo orphans row (the orphans themselves were accepted): `getPresignedImageUrls`
  (`upload-actions.ts`) accepts a key list of any length. Cap it at the largest list a screen
  actually sends, found by reading the callers and stated in the PR; an over-long list is refused
  whole, never half-answered.
- **Done-when (added):** the three alerts close when the fix merges · an over-long key list is
  refused, test-first · the 2026-12-04 row Resolved.
- **Done-when:** test-first; row Resolved; gate green; fresh `/review`.

### F-13 The storage family in its own folder — **queued by Beth at the 2026-10-24 `/cleanup`; gated — `/review` follows**

- **Objective:** D-22 gates the R2 storage family by a filename-prefix pattern, one new sibling away
  from going stale again (row 08-21). Move the family into `src/lib/actions/storage/` and gate the
  directory. It includes `chart-file-verification.ts` (F-11), on the list by
  name since D-125, and `image-storage.ts` (F-11b), on it by name since D-126. That file's tests still sit in
  the `upload-actions*.test.ts` files (same titles, so the test-removal check allows the move): put
  them beside it as it moves.
- **Traps:** ① **Opens with a question, not a branch:** changing `.claude/hooks/review-gated-paths.txt`
  is a gate-config change (hard rule 6) — put the before/after to Beth and get her yes on the record
  before moving anything. ② Imports move with the files; no behaviour changes. ③ The list is the one
  home since W-8 (D-76): no prose copy to update.
- **Done-when:** Beth's yes recorded; files moved, gate list updated; gate green; fresh `/review`.

### F-14 Three small visible fixes — **Beth's rulings D-26 (2026-10-24 `/cleanup`); UI-touching, preview before merge**

- **Objective:** three ungated ledger rows, each with Beth's answer. ① **Genre add fails silently**
  (`genre-picker.tsx`, row 10-14): show a short message under the input, e.g. "'Animal' is already
  on the list." — the form-error pattern, not a toast. ② **Stale thumbnail after a failed
  optimisation** (`chart-actions.ts` `updateChart`, row 08-17): clear the old thumbnail so the lists
  fall back to the new full cover (`gallery-grid.tsx`'s fallback). ③ **The completion estimate
  vanishes** (`charts/[id]/page.tsx`, row 08-17): a quiet muted line for each case — "Not enough
  stitching logged yet to estimate" vs "Couldn't work out an estimate right now" — P6's
  honest-failure pattern.
- **Traps:** ① ② deletes nothing from R2 — the old thumbnail object's cleanup is the orphan story's,
  not this item's; check the path stays ungated. ③ needs the two cases distinguishable — if that
  means editing gated `src/lib/queries/stats/completion-estimates.ts`, that half leaves for a gated
  item rather than riding here. Wording is Beth's; semantic tokens only.
- **Done-when:** test-first, three rows Resolved, gate green, Beth has seen the preview.

### F-15 Calendar-date test fixtures — **queued by Beth at the 2026-10-24 `/cleanup`; test-only**

- **Objective:** session dates and project start/finish/FFO dates are calendar dates, always stored
  `T00:00:00.000Z` via `parseCalendarDate()`; ~125 fixtures give them a time of day the app cannot
  store (ledger row 2026-08-20). Make the fixtures describe data the app can actually hold.
- **Traps:** ① Each hit needs judgement — a fixture that is deliberately an _instant_ (a timestamp,
  `createdAt`) stays as it is. ② Rewriting a fixture never loosens its assertion (hard rule 2); if a
  test only passed because of the impossible time, that is a finding, not a rewrite. ③ Prefer one
  factory helper over 125 literals. ④ Stats tests sit in gated `src/lib/queries/stats/` — if the
  sweep reaches them, route the PR to `/review`.
- **Done-when:** row Resolved, gate green, no assertion weakened; merges on green unless ④ applies.

### F-16 Per-brand skein length — **created by Beth's answers at the 2026-10-25 `/stitch-fact` (THR-007–THR-011, D-34, D-36); split by Beth 2026-10-25 (D-40) into F-16a and F-16b; the catalogue `/plan-feature` comes first (D-41) — it ran 2026-10-25 and re-briefed both halves (D-42; Stage C below)**

The `/work-item F-16` session (2026-10-25) put traps ⑧ and ⑨ to Beth, as the done-when requires
before a branch opens, and the size check fired: database, calculator, recompute and "unknown" on
every skein-count screen are one session; the form that sets a length is another. **Beth's rulings
(D-40):** split in two; **Kreinik is a thread — one Kreinik brand with lines inside it**, not one
brand per line; saved needs not typed by hand are **recomputed on deploy, but only on lines whose
length changed** (her correction, after layer-1 review showed DMC figures could move — _narrowed by
D-45, 2026-10-31: no saved figure sits on such a line, so F-16a's migration makes them unknown
instead of recomputing_); a line whose
need is unknown counts as **not yet in hand**; and the brands and lines she has given lengths for are
**added, lengths filled in**. Then she asked for the thread catalogues to be planned first (D-41),
so a `/plan-feature` session precedes F-16a and may re-brief both halves — where it has, its
version wins.

**What the data looked like** (the Neon `preview` branch, read-only, during the F-16 session — a
copy of production's data as of 2026-08-17, plus whatever preview deployments have written since):
every thread is DMC (496 colours); the other brands are "Custom (Thread)" (no threads) and Mill Hill
(no beads); all 643 project thread lines are DMC, 5 overridden by hand; **no Kreinik anywhere**, as
thread or specialty. Production since August was not visible — F-16a opens by making it visible (_done 2026-10-31,
D-45 — see F-16a's first scope bullet_)
(its first scope bullet).

The objective, cited specs and traps below are shared by both halves; traps ⑧ and ⑨ carry Beth's
answers. F-16a and F-16b each add their own scope and done-when.

- **Objective:** the skein calculator reads each thread's own skein length instead of one 8 m for
  every brand (THR-005). The length belongs to the **thread line** where a brand's lines differ
  (Kreinik, THR-010, D-40), and to the brand otherwise — whether that is stored as a brand's one line
  is trap ②'s schema call. Beth enters it when she sets up a brand or line, and a thread without one
  shows its skein count as **unknown** (D-34, THR-011). Today Weeks Dye Works and Gentle Art would
  read roughly 58% of the skeins a project needs (THR-009), so the shopping list would run short.
- **Cited specs:** `docs/domain/threads.md` THR-004–THR-016 · `open-questions.md` Q-009 ·
  drift D-34, D-40, D-41, D-43, D-44, D-45 · backlog "Per-brand skein length" (old 999.13, planned here) · R-2
  (migrations go live on deploy) · `.claude/rules/form-patterns.md` (the brand form's new field) ·
  `.claude/rules/ui-design-reference.md` (where the field goes).
- **Traps:** ① **The lengths are THR-008–THR-010 and nothing else.** Every other brand starts blank
  (unknown), never 8 m by default (hard rule 5). The migration fills in only the stated brands and
  creates only those missing outright (D-40 ⑤). **A brand matches only by its exact name, case aside,
  and type `THREAD`.** A same-named brand of another type — a SPECIALTY "Kreinik" is plausible,
  since the quick-add dialog's own example is "Kreinik Braid" and the product spec filed Kreinik
  under specialty — or a near-name ("Weeks", "Gentle Art") is a stop-and-ask, never a create beside
  it and never a fuzzy match. `SupplyBrand.name` is unique across every type, so creating beside a
  same-named brand would abort the deploy's migration.
  ② **"Thread line" does not exist in the schema yet:** `Thread` is `@@unique([brandId, colorCode])`.
  How a #4 braid is told apart from a #8 braid of the same colour is a schema decision. If it needs a
  domain fact (how Kreinik numbers colours across lines — **not recorded**: whether 001 exists in
  more than one line is unconfirmed), stop and ask through `/stitch-fact`. _D-40 settles the shape —
  lines inside a brand — but not the schema._ Prisma 7.10.1's schema language has no
  `NULLS NOT DISTINCT`, so a nullable line on `Thread` with `@@unique([brandId, lineId, colorCode])`
  would let DMC 310 be entered twice. Partial indexes exist behind the `partialIndexes` preview
  feature (layer-1 review of PR #145 found it in the 7.10.1 engine; check before relying on it, and a
  preview feature is itself a choice to weigh). One shape that needs neither: every thread belongs to
  a line, and a brand with one kind of thread has one line. **A line's name is Beth's vocabulary,
  not a developer's** — ask her before any line name is written (THR-010's "#4 braid", "#8 braid"
  and "blending filament" are hers — superseded as literal strings by THR-012's names), and a brand's only line need not show a name at all.
  _**Settled by the catalogue plan (D-42, 2026-10-25): every thread belongs to a line, and
  uniqueness is per line and colour code, never per brand and code.** Kreinik's own colour chart
  says one colour number spans its sizes ("Some colors come in more than one size" — the legend of
  `kreinik.com/PDF/Metallic_Color_Reference_Chart.pdf`; put to Beth to confirm from her own stash at
  the `/stitch-fact` row that precedes this item — `/stitch-fact` records only her own facts — and
  the schema allows one code in several lines whether or not she can), so #4 braid 002 and #8 braid
  002 must both be possible.
  The catalogue loader (C-1) finds a line by brand name + line name and never creates one, so line
  names are unique within a brand, case aside, and are exactly the names Beth gives at that
  `/stitch-fact`; the Kreinik colours themselves land in C-1b._
  _**Answered at that `/stitch-fact`, 2026-10-29 (D-43):** the three lines are named
  **"Blending Filament"**, **"Very Fine #4 Braid"** and **"Fine #8 Braid"** (THR-012) — those
  exact strings; one colour number is one colour in every size (THR-014); a finish letter is part
  of the code, so 002 and 002HL are two colours (THR-015); every Kreinik line is used whole
  (THR-013)._
  ③ The 255 is an 8 m skein's usable inches, derived as whole 18-inch cuts of 15 usable inches each
  (THR-006). Proportional scaling and whole cuts disagree (a 5 yd skein: 146.6 vs 150 usable inches),
  so apply **the cited derivation**, whole cuts, and pin it with a test. If that reading is in doubt,
  stop and ask. The cut length is the cited source's, not Beth's. _Q-008 was answered 2026-10-29:
  she cuts about 24 inches of floss and 15 of Kreinik, about 3 lost from each (THR-016). **This
  item still builds on 18/15, by her ruling D-44**, so "DMC unchanged" stays its proof that the
  rebuild broke nothing; F-19 switches to her figures straight after this item's review. The code
  cites THR-006 only; THR-016 is F-19's to cite._
  ④ **Used whole** (THR-010): each cut is one working strand, so the strand term must not divide
  Kreinik into six. Pin that formula shape with a test. **Every other brand's or line's strand
  structure is unrecorded (Q-009)** — a line Beth adds later must never be divided into six by
  default; if the build needs to know, stop and ask through `/stitch-fact`. _The reading the tests
  pin (the session's arithmetic from `skein-calculator.ts`'s own derivation, not Beth's words):_ a
  cut of six-strand floss yields 6 ÷ strands working lengths, which is why the 6s cancel; a cut of a
  thread used whole yields **one**, so its strand term is **6** — the same as floss stitched with all
  six strands — never 1 and never the project's strand count. Worked figure: 5000 stitches, 14-count
  over one, 20% waste, #8 braid (315 usable inches) → **9 spools**; a build that treats it as one
  strand gets 2. Same inputs at 2 strands: DMC **4** skeins, Weeks Dye Works **6**.
  ⑤ "Unknown" must read as unknown on every screen that shows a skein count, never as 0 (P6's
  honest-failure pattern). ⑤ also has no home today: `quantityRequired` is `Int @default(1)` and the
  supply-table adapters clamp a calculated need with `Math.max(1, …)`, so a blank length would
  silently become "1 skein". Representing "unknown" is a schema decision inside this item.
  ⑥ Add the `THR-` citations to `skein-calculator.ts`'s header (`docs/domain/README.md`). ⑦ Any
  mutation that moves a stats figure carries its `revalidateTag` test. ⑧ **Kreinik may not be a
  thread in the app.** The specialty create dialog's example is "Kreinik Braid", and
  `calculateSkeins` runs only for `THREAD` rows, so the build may need to re-type Kreinik. Check how
  Beth's own Kreinik is recorded before designing anything. Moving it from specialty to thread
  changes how she enters it, so that is a question for her, not a migration to decide alone.
  _**Answered (D-40):** Kreinik is a thread, one brand with lines inside it. The August data holds no
  Kreinik; if production now does (as specialty items), re-typing them is trap ①'s stop-and-ask. The
  "Kreinik Braid" example in `inline-create-dialog.tsx` and the "Mill Hill or Kreinik" line in
  `supply-brand-list.tsx`'s empty state become wrong and change in C-1 (moved there from F-16b by
  D-42)._ ⑨ **Stored figures do
  not move by themselves.** A thread row's calculated need is saved in `quantityRequired` and
  recalculated only when its stitch count is edited. So existing Weeks Dye Works and Gentle Art rows
  stay short after the calculator is fixed. Whether to recompute the rows not overridden by hand
  rewrites numbers she has been using: put it to Beth, and never touch an overridden row.
  _**Answered (D-40, as corrected the same session): recompute only rows whose line is not an 8 m
  six-strand skein** — a changed length, a used-whole line, or no length or structure (→ unknown).
  DMC and Anchor rows stay exactly as saved, and overridden rows are never touched. A saved need can
  disagree with its project's current settings (before F-7 the chart form saved none of them), which
  is why the recompute does not reach DMC — that drift is a maintenance-ledger row (2026-10-25), not
  this item._ _**Narrowed by D-45 (2026-10-31):** production holds no saved figure on a line whose
  length changes, so F-16a's migration does no skein maths — those rows get an **unknown** need
  instead of a recomputed one (F-16a's "Unknown" bullet). F-19 asks its own recompute question._

#### F-16a The right numbers — **gated (schema, migration, skein calculator); UI-touching; preview, then `/review`; re-briefed 2026-10-31 by production's data (D-45): no skein maths in the migration, 3887 moves under DMC, one session**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

#### F-16b The brand form: a thread brand's lines (F-16c split off 2026-12-16) — **ungated; UI-touching; preview before merge; re-briefed 2026-10-25 by the catalogue plan (D-42): the line label and the two stale texts moved to C-1. Split at `/work-item F-16b` (protocol §2 step 3): choosing a line when a thread is added, quick-add's picker and the D-89 ledger row went to F-16c**

- **Objective:** Beth sets up a brand's lines and each line's length, strand structure and cut
  herself (D-34, D-40 ①, D-112 ③), so no new brand ever needs a developer.
- **Opened with three questions for Beth, answered 2026-12-16 (D-112):** ① quick-add gets a brand
  and line picker (built in F-16d, split from F-16c); ② saving a line's length, structure or cut reworks every
  calculated need on that line; ③ the form shows the cut.
- **Scope:** on a thread brand's form, add and rename lines (Kreinik ribbon is the first she expects
  to add — D-40, D-43); on each line a length typed in metres or yards (THR-008–THR-010, THR-012),
  its strand structure (six-strand floss she splits, or used whole) and its cut in whole inches,
  any of which may stay blank and so unknown. A new thread brand starts with one blank line. A
  saved length, structure or cut reworks that line's calculated needs in every project, in the same
  transaction, from `threadNeed` (`reworkLineNeeds`, beside `reworkCalculatedNeeds`): a need marked
  as typed keeps its figure, and a line the calculator can no longer read turns its figures back to
  Unknown. A rename moves no figure. A new Kreinik line starts used whole with a 15-inch cut
  (THR-013, D-44), both hers to change; any other line starts blank and its cut is hers (Q-009); the 3 inches lost is said of floss, Kreinik and Light Effects only
  (THR-016, THR-021), so a cut she gives for another brand is a chance to ask (`/stitch-fact`).
  **Out of scope:** the stats page (`thread-insights.ts`, review-gated; backlog), deleting a line.
- **Traps:** ① **Hard rule 4.** No canon or DesignOS screen covers a brand's lines; the lines sit
  inside `supply-brand-form-modal.tsx`, the built pattern, as a repeated group of its own fields.
  ② **Q-009:** the form offers no default structure beyond Kreinik's (THR-013, Beth's own), and a
  blank box stays unknown. ③ Zod builders
  and hand-written messages (`.claude/rules/form-patterns.md`); the form sends the boxes as typed
  and the schema converts. ④ The form refuses a line name matching another of the brand's, case
  aside (the F-16a note in `notes.md`), and a length shorter than one of the line's own cuts, read
  through `usableInchesPerSkein`, never retyped. ⑤ **Renaming a brand or a line a catalogue is
  keyed to** (D-42; C-1 trap ⑤): the loader skips that fixture and unmarks its rows; the form need
  not stop it, `prisma/fixtures/README.md` says what it costs, Beth is told on the preview note, and
  the maintenance ledger's 2026-12-12 row carries the fix. ⑥ **A named line shows in every label**
  (C-1e): naming a one-line brand's only line puts that name beside every one of its threads.
  A choice for Beth on this form, not a bug.
- **Done-when:** Beth's three opening answers recorded (D-112); then test-first: Beth can add a line,
  rename one, set its length in metres or yards, its structure and its cut, and leave any blank; two
  lines of one brand cannot share a name, case aside; a length shorter than one cut is refused;
  saving a length, structure or cut reworks that line's calculated needs and leaves typed ones,
  with the `revalidateTag` test; gate green; Beth has seen the preview (set up Kreinik ribbon with a
  length); merges on her word.

#### F-16c Choosing a line when a thread is added: the server and the Supplies page (split from F-16b, 2026-12-16; F-16d split off 2026-12-16) — **ungated; UI-touching; preview before merge. Split at `/work-item F-16c` (protocol §2 step 3): quick-add's brand and line pickers went to F-16d**

- **Objective:** a thread in a brand with several lines (Kreinik, and DMC since C-1i) can be added
  again, on the line Beth picks, from the Supplies page; the server takes a chosen line on all three
  add paths, so F-16d's quick-add picker needs no server change.
- **Scope:** `resolveThreadLine` in `supply-actions.ts` takes a chosen line: a brand with one line
  still needs none; a brand with several refuses a thread sent without a line, and a line of another
  brand is refused. `createThread`, `updateThread` and `createAndAddThread` all take it. The
  Supplies page's thread form (`supply-form-modal.tsx`) picks the line when the chosen brand has
  more than one. `updateThread` moving a thread between lines of one brand follows the existing rule
  for a brand change: a calculated need on a line that differs becomes unknown; a colour from its
  maker's list keeps its line, as it keeps its code and brand (C-1f's reason: the loader files it).
  **Also carries — the 2026-12-06 `/cleanup` (D-89, Beth: "Yes, as recommended"):** ledger row
  2026-10-31 (`supply-actions.ts`, `updateProjectSupplyQuantity`, thread arm): the server takes the
  client's word that a thread's need may be unknown. Refuse `quantityRequired: null` when the row's
  thread has a line with a length, a structure and a cut (a lookup the ownership check already
  visits), test-first; the row Resolved.
- **Traps:** ① **Hard rule 4:** the picker extends the brand picker the form already has, a native
  `<select>` as its Color Family box is. A shape beyond that is a stop-and-ask. ② The several-lines
  refusal's wording ("choosing one when you add a thread isn't ready yet") is pinned by tests and
  goes stale with this item; replace it, and the tests' copy, with a line-picking message. ③ A
  one-line brand whose only line is named (trap ⑥ of F-16b) still needs no picker; the comment in
  `supply-form-modal.tsx` saying "F-16b may change that" is answered (it did), so it changes here.
  ④ Since C-1i a thread hand-added under DMC is refused; Beth accepted that pause and was told it
  lifts here — say so on the preview note.
- **Done-when:** test-first: a thread in a several-line brand cannot be added without its line, and
  can be with one, on all three add paths at the server and on the Supplies page; the server refuses
  an unknown need on a thread whose line is fully known; gate green; Beth has seen the preview (add a
  Kreinik colour on the Supplies page); merges on her word.

#### F-16d Quick-add's brand and line pickers (split from F-16c, 2026-12-16) — **ungated if it stays off the gated paths; UI-touching; preview before merge**

- **Objective:** quick-add, on the chart form and on a project's Supplies tab, can file a new
  colour under its own brand and line (D-112 ①) instead of "Custom (Thread)", so it gets a real
  figure rather than Unknown.
- **Scope:** `inline-create-dialog.tsx` gains, for a thread only, a brand picker and the line
  picker F-16c built on the Supplies page, shown when the chosen brand has more than one line.
  `CreateSupplyData` carries the line; the chart form's `buildCreateFn` (`chart-merged-form.tsx`)
  sends it to `createThread`, and `server-action-adapter.ts` to `createAndAddThread`. Both actions
  already take it (F-16c). Quick-add's brand picker starts on "Custom (Thread)", so nothing changes
  unless she picks; that brand may not exist yet (the server makes it on first use, `"default"`).
  The dialog has no brands today: fetch the thread brands with their lines (`getSupplyBrands`) or
  pass them down; the call is the builder's.
- **Traps:** ① **Hard rule 4:** the brand picker copies the Supplies form's; the line picker
  copies F-16c's. A shape beyond that is a stop-and-ask. ② **The new-chart form's rows have a
  blank brand** (maintenance ledger, 2026-12-11, `buildCreateFn`): today every quick-added thread
  there is Custom (Thread); with the picker a Kreinik colour would show its line with no brand
  before it. The ledger row's fix (fill `brandName` from the result or the picked brand) rides
  here, test-first, and the row is Resolved. ③ The dialog's Color Family box casts its value
  (ledger, 2026-12-06); a new select here narrows with `optionFrom`, and the cast is left to its row.
- **Done-when:** test-first: quick-add files a colour under a chosen brand and line on both paths,
  and refuses to send one in a several-line brand without its line; starting on "Custom (Thread)"
  changes nothing; gate green; Beth has seen the preview (add a Kreinik ribbon colour to a project
  by quick-add); merges on her word.

### F-17 The stitching calendar and the progress total — **created by Beth's answers at the 2026-10-25 `/stitch-fact` (SES-001–SES-003, D-36); gated (stats queries, a migration) — `/review` follows; preview before merge. Split 2026-12-23 at the size check (D-114): the daily average, the month comparison and the stats buttons are F-17b**

- **Objective:** three open ledger rows, each now answered, and the stored total.
  - **① Weeks start Monday** (SES-001). `startOfCalendarWeek` (`src/lib/utils/calendar-date.ts`)
    counted from Sunday and feeds the stats page's "this week" (`metrics-bar.tsx`) through gated
    `src/lib/queries/stats/timezone.ts` and `hero-stats.ts`, while the calendar and the day-of-week
    chart are Monday-first. Make it one week (ledger row 2026-08-17, two week conventions).
  - **② A session can carry the date where Beth is** (SES-002). The log-session modal offers the
    device's date; `createSession` and `updateSession` refused anything later than Edmonton's today
    (ledger row 2026-08-17, two definitions of "today"). The server must accept every date the box
    can offer. The calendar grid's today-highlight is already device-local, which is what SES-002
    asks for — leave it.
  - **③ One total** (SES-003). Every place that treats `chart.stitchCount` as a project's total
    moves to the effective count, as the gallery already does (ledger row 2026-08-19). **Grep for
    them; this list is where to start, not the whole of it** (the stats page's genre list was
    missing from it, and layer 1 caught it): the dashboards, Pattern Dive, the session picker, `project-detail-page.tsx`, the server's over-log
    checks in `session-actions.ts` (create and update), and in gated stats `completion-estimates.ts`
    and `hero-stats.ts`'s collection total. Moving only some of them splits the over-log warning
    between the client and the server.
  - **④ The total is worked out when read, not stored** (D-82, Beth: "Settle it inside F-17
    (Recommended)"). No new stored copy; a chart whose exact count equals width × height keeps it
    exact through an edit. The 88 copies already stored are blanked by a migration (D-114, Beth:
    "Blank them (Recommended)").
  - **⑤ The stats queries' missing filter tests** (D-87; A-2a's A2-8 (a), the gated part): the status
    filter, the owner check and the year filter of `completion-estimates.ts` and
    `fastest-completions.ts` could each be dropped with every test green.
- **Cited specs:** `docs/domain/sessions-and-progress.md` SES-001–SES-003 · D-82, D-87, D-114 · the
  three ledger rows · `.claude/rules/testing-requirements.md` (stats invalidation).
- **Traps:** ① **The server cannot know where Beth is.** Whatever replaces the Edmonton check must
  accept any date her device can offer and still refuse a date that is genuinely in the future.
  SES-002 is about a session's own date, not the stats clock: the stats layer's "today"
  (`STATS_TIMEZONE`) does not move. If the two collide, stop and ask. ② A test that asserts a Sunday week is rewritten to SES-001,
  citing it. That follows a ruling and is not a weakening; say so in the PR. ③ Check whether any
  cached stats figure holds a week boundary past a deploy. ④ The filter tests (⑤) must fail with each
  filter removed by hand. ⑤ The daily average's divisor is F-17b's: leave it.
- **Done-when:** test-first, per clause; the three ledger rows Resolved; `progress.ts`'s JSDoc
  updated; the stored-copy count and Beth's word on them recorded; a chart saved with no count stores
  none and shows width × height as approximate; a full-coverage chart's exact count survives an edit;
  the migration rehearsed; each stats filter's removal fails a test; gate green; Beth has seen the
  preview (a Sunday's "this week", and a chart with no stitch count on the dashboard); fresh `/review`.

### F-17b The daily average, the month comparison and the stats buttons — **split from F-17 on 2026-12-23 (D-114); gated (stats queries) — `/review` follows; preview before merge**

- **Objective:**
  - **① One daily average** (D-83, Beth: "Ask me, then one way (Recommended)"). `completion-estimates.ts`
    (both the list and the single project) divides by the days since the first session, not counting
    today; `pace-metrics.ts` by calendar days, today included; `project-dashboard-actions.ts`'s
    `avgDailyStitches` by days actually stitched. Every place that works out a daily average uses
    **SES-004** (Beth, 2026-12-10: "Per calendar day: 60"): every calendar day in the stretch, today
    counted, from one function.
  - **② Two stats-screen rows** (D-89): ledger row 2026-12-06 (`pace-cards.tsx:8-12`): the
    month-on-month pace compares part of this month with all of last month, so it reads negative early
    in every month, and a last month of zero shows "100%" (Beth's answers: the same days of last month,
    **SES-005**; no percentage after a zero month, **SES-006**) · ledger row 2026-10-25
    (`monthly-stitch-chart.tsx`, `stitching-calendar.tsx`): the year and month buttons have no floor
    or ceiling, so seven clicks back answer with an error toast.
- **Cited specs:** `docs/domain/sessions-and-progress.md` SES-004–SES-010 · D-83, D-89, D-114, D-116 · the two ledger rows.
- **Asked and answered 2026-12-23** (D-116; SES-007–SES-010): a finished project's stretch ends at its
  finish date, or its last session · past a shorter last month, all of it is compared · no stitch-rate
  arrow with no earlier rate · logged sessions only, a starting count left out · the buttons stop at
  the first year with a session and at the current year and month.
- **Traps:** ① The completion-estimate tests pin "days since the first session", so they change; one
  whose title changes is a removal to the check, and SES-004 is the ruling its
  `Test-Removal-Approved:` trailer cites (`testing-requirements.md`). ② Today counted means a project
  whose first session is today has a one-day stretch, so the estimate's `<= 0` skip stops meaning
  "started today"; a project started today gets an estimate. ③ **A first session can be dated
  tomorrow** (SES-002, since F-17: one logged ahead of Edmonton), which makes the stretch zero days:
  the function must not divide by it.
- **Done-when:** test-first, per clause · one daily-average function, used everywhere, from the
  recorded answer · the pace card and the buttons behave as Beth ruled · the two D-89 rows Resolved ·
  gate green; Beth has seen the preview; fresh `/review`.

### F-18 Kitting counts each line once — **created by Beth's answer at the 2026-10-25 `/stitch-fact` (KIT-005, D-36); ungated; preview before merge**

- **Objective:** the kitting percentage gives every thread colour, bead, specialty item and the
  fabric one equal weight, and a part-bought line counts part (KIT-005). Today
  `getWhatsNextProjects` (`pattern-dive-actions.ts`) sums quantities — skeins and packs, plus the
  fabric as 1 — through `totalSupplyRollup` (`src/lib/queries/project-supplies.ts`). Put the rule in
  one place, which also closes the junction arm of the boundary-duplication ledger row (2026-08-17):
  the "still needed" predicate written ~9 times, and the three-arm dispatch spreading what "kitted"
  and "still to buy" mean across six files.
- **Cited specs:** `docs/domain/kitting-and-storage.md` KIT-004, KIT-005, KIT-006 · the ledger row's
  junction arm.
- **Traps:** ① "Counts part" is read as **in proportion** (3 of 4 skeins is ¾ of a line), the
  plain reading of what was put to Beth; if the build needs anything else, ask. ② KIT-004 still
  governs the empty case: no supply lines is 0%, and fabric alone never makes a project kittable.
  ③ KIT-006: the percentage never moves the Kitted status. ③b "In proportion" means each line
  contributes `min(1, acquired / required)`, so over-buying one line never makes up for another; the
  current rollup already caps that way, and a plain sum of ratios would not. ③c If F-16a has landed,
  a line whose need is unknown has no proportion: how it counts is a question for Beth, not a
  default. _D-40 ④ bears on it: Beth ruled such a line **not yet in hand**, so a project cannot
  read fully kitted while one is there. Whether it counts for nothing or for what has been bought is
  still F-18's to put to her._ _**Answered 2026-12-23 (D-117, KIT-007): nothing until its need is
  known.**_ ④ The rollup's grouped reads are
  deliberate for scale: a per-line fraction is not a plain `groupBy` sum, so find a bounded way to
  compute it rather than fetching every junction row. ⑤ The `CalcParams`/`CalculatorSettings` arm of
  the same ledger row is not this item. ⑥ Confirm every file touched stays off
  `.claude/hooks/review-gated-paths.txt`.
- **Also carries — the 2026-12-06 `/cleanup` (D-89, Beth: "Yes, as recommended"):** ledger row
  2026-12-06 (`pattern-dive-actions.ts:63`, `whats-next-tab.tsx:95-97`, `progress.ts:24`): "Fully
  kitted" and "100%" are reached by rounding, so 199 of 200 items reads "Fully kitted" with one thing
  missing, and 995 of 1,000 stitches reads 100%. ⑦ **"Fully kitted" and 100% only when nothing is
  missing.** The code already holds the kitting figure at 99 while a need is unknown; the same hold
  for a figure that rounds up is the plain fix, named on the preview note so Beth can say otherwise.
  The rewritten formula is where it lands, test-first, with 199 of 200 and 995 of 1,000 as the cases;
  the row Resolved.
- **Done-when:** test-first: a project's percentage weighs lines, not quantities (one thread colour
  needing 30 skeins plus its fabric, with only the fabric in hand, reads 50%, not 1/31); one predicate
  in one place; the junction arm Resolved; gate green; Beth has seen the preview (What's Next
  percentages); merges on her word.

### F-19 The length Beth cuts — **created by Beth's answer at the 2026-10-29 `/stitch-fact` (THR-016, D-44); gated (the skein calculator, a migration for D-47, possibly schema) — `/review` follows; preview before merge**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### F-20 The project's own count — **created by Beth's ruling D-79 (2026-12-06 `/cleanup`); gated (schema + migration); UI-touching; preview, then `/review F-20`; F-20b (Pattern Dive's order) split off 2026-12-22 by her answer D-113**

- **Objective (D-79, Beth, 2026-12-06: "Yes, save my count"; she sometimes decides the count
  first):** on a project's Supplies tab the Skein Calculator card's COUNT box reworks and saves every
  calculated line at the typed count, but a project has nowhere to keep a count, so the box returns
  to the linked fabric's count (or 14) on reload and the saved figures disagree with the stored
  settings, the state D-49 ruled against. A project keeps its own count (a new field and migration),
  used by the calculator while no fabric is linked. The creation flow's box gets the same treatment.
- **Opens with a question for Beth** (D-79: "a question F-20 opens by asking Beth, not a guess"):
  when a project has a saved count and a fabric with a different count is linked, which count is
  used, and what becomes of the saved one (kept for when the fabric is unlinked, or cleared). D-79
  records "a linked fabric's count wins, as today" only as the proposal. Ask in the same breath
  whether the saved count also sizes the fabric she needs (Pattern Dive's fabric requirements read
  the fabric's count today), rather than assume either way.
  _Answered 2026-12-22 (D-113): the fabric's count wins while it is linked, the box showing it and
  not taking typing, and the saved count comes back on unlinking. Pattern Dive's half went to
  **F-20b**, which this item no longer carries._
- **Also carries (D-89):** ledger row 2026-12-06, `supply-table.tsx:98-102`: the bulk recalculation's
  saves are fired and forgotten, so a refused save leaves the old figure with no message. It waited on
  this ruling; the effect may go entirely once the count is saved on the server.
- **Cited specs:** drift D-79, D-49, D-81 · `docs/domain/fabric.md` FAB-002, FAB-004, FAB-008 (the
  counts the app offers) · `src/lib/actions/thread-need-rework.ts` (`projectCalcParams`) ·
  `chart-actions.ts` `updateProjectSettings` · `.claude/rules/testing-requirements.md` (stats
  invalidation).
- **Traps:** ① **The box offers FAB-008's counts**, not a new range; over-count stays the project's
  own setting (FAB-004). ② **The 14 fallback is not this item's to change**: Beth
  confirmed it (THR-018, 2026-12-10), so this item stores the count and leaves the default as it is. ③ **One function
  decides the count a calculation uses**, read by the server's rework, the Supplies tab and the
  creation flow alike, or the screen and the saved figures part again. ④ Saving reworks calculated
  lines only, never a need marked as typed (F-16a's rule). ⑤ Saving moves stats figures: the mutation
  carries its `revalidateTag("stats", { expire: 0 })` test and a negative. ⑥ The migration adds a
  nullable column and writes no data; `npm run check:migrations` passes. ⑦ The calculators should
  not need to change; if one does, say so, since it is gated too.
- **Gate changes:** none. **Review-gated paths touched:** `prisma/schema.prisma`, `prisma/migrations/`.
- **Done-when:** Beth's answer recorded in drift · test-first: a count typed with no fabric linked
  survives a reload and the saved lines match it · the creation flow carries its count into the new
  project · linking and unlinking a fabric does what she ruled · a refused bulk save tells Beth and
  rolls back, or the effect is gone and the row says why · the row Resolved · gate green; Beth has
  seen the preview (a project with no fabric: set a count, reload); status `built, awaiting review`;
  `/review F-20` merges.

### F-20b Pattern Dive lists a project's own count first — **split from F-20 on 2026-12-22 by Beth's answer D-113 ②; ungated; UI-touching; preview before merge; built on F-20 merged**

- **Objective (D-113 ②, Beth, 2026-12-22: "18 count should be prioritized at the top of the list,
  but all possible sizes that would fit based on their counts should be available"):** on Pattern
  Dive's Fabric Requirements, a project with no fabric linked but a saved count of its own (F-20's
  `Project.plannedFabricCount`) lists the spare pieces of that count that fit first, then every
  other spare piece that fits, each judged at its own count, as today. A project with a fabric
  linked, or with no saved count, is unchanged.
- **Cited specs:** drift D-113, D-79 · `docs/domain/fabric.md` FAB-006 (the fit rule), FAB-007 (the
  over-one-only qualifier), FAB-008 (the size table's ten counts) ·
  `src/lib/actions/pattern-dive-actions.ts` `getFabricRequirements` ·
  `src/components/features/charts/fabric-requirements-tab.tsx`.
- **Traps:** ① **The size table stays as it is** (D-113: it already shows every count's size), and
  so does the project's "no fabric" summary; only the order of the offered pieces changes. ② The
  over-one-only pieces (FAB-007) take the same order. ③ The project's count comes from the one
  function F-20 made (`countFor` in `thread-need.ts`), never re-derived. ④ `fabric-calculator.ts` is
  review-gated and should not need to change; if it does, the item becomes gated, so say so.
- **Gate changes:** none. **Review-gated paths touched:** none expected.
- **Done-when:** test-first: a project with no fabric and a saved 18 lists its fitting 18ct pieces
  before fitting pieces of other counts, and still lists those · a project with no saved count, or
  with a fabric linked, lists as before · gate green; Beth has seen the preview (Pattern Dive, a
  project with a saved count and no fabric); merges on her word.

### F-21 The upload box leaves the edit screen — **created by Beth's ruling D-84 (2026-12-06 `/cleanup`); ungated; UI-touching; preview before merge**

- **Objective (D-84, Beth, 2026-12-06: "Remove box from edit (Recommended)"; A-2a's A2-1):** the
  chart edit screen renders `<ChartFileUpload>` (`chart-merged-form.tsx:658-663`); a file dropped
  there uploads under `files/unsaved/` and goes to `updateChart` as `fileKeys`, which `updateChart`
  never reads, and the save reports success. The box shows on creation only; files are added from
  the chart's own page through `addChartFile`, which verifies them.
- **Also carries (D-89):** ledger rows 2026-12-06 (three small silences, part ②):
  `chart-file-upload.tsx` replaces the server's reason with "Upload failed. Please try again." ·
  2026-11-01 (`updateChart`, `use-chart-form.ts`): a form left open sends back the `fabricId` it
  loaded, unlinking or moving a fabric on save · 2026-10-25 (`chart-merged-form.tsx`): the form-level
  `_form` alert is hidden while the supplies view shows. And A2-1's two sweep findings, **verified
  before anything is built**: a working copy removed while another is uploading comes back
  (`chart-file-upload.tsx:142-201`), and a failed upload cannot be dismissed.
- **Also carries (D-94):** ledger row 2026-12-06 (save during an upload): on the create screen, Save
  is not held while a working copy is still uploading, so the chart is created without it. Save waits
  for every upload to end (held or refused in words, never silently dropped), in the submit logic
  (`submitForm` and the form's `handleSubmit`), not only on `StickySaveBar`'s button.
- **Cited specs:** drift D-84 · D-94 · A2-1 · the four rows · `.claude/rules/testing-requirements.md`.
- **Traps:** ① **The edit save is effectively untested** (A2-1): its tests come first, before the box
  moves: the chart id sent, the redirect to the chart's own page, the failure message shown. Every
  existing `mockPush` assertion is the create path's `"/charts"`. ② **Not popped:** the `/broken`
  session for the two charts with no file could not tell which fault lost them and built nothing, so
  F-21 stands, one clause larger (D-94). ③ The 11-01 row's fix:
  leave `fabricId` out of the edit payload so a left-out fabric keeps what the project holds, and
  refuse a fabric on another project as `assignFabricToProject` does; `updateChart` keeps its
  `revalidateTag("stats")` test. ④ A sweep finding that does not reproduce is said so in the PR, not
  fixed blind. ⑤ `chart-merged-form.tsx` is also F-25's and F-28's: whichever lands second rebases.
- **Gate changes:** none. Review-gated paths touched: none. If `chart-file-actions.ts` turns out to
  be needed, stop: that is F-11's.
- **Done-when:** test-first: the edit screen shows no upload box and the create screen still does · an
  edit save sends the chart id, lands on the chart's page, and shows a failure in words · an upload
  refusal shows the server's reason · a stale edit form neither unlinks nor moves a fabric · the
  `_form` alert shows from either view · a create save cannot go while a file is uploading (D-94) ·
  each verified sweep finding fixed with its test · the four rows Resolved · gate green; Beth has seen the preview (edit a chart: no box; add a file from the
  chart's page); merges on her word.

### F-22 The supply quick-add — **created by Beth's ruling D-87 (2026-12-06 `/cleanup`); ungated; UI-touching; preview before merge**

- **Objective (D-87, Beth, 2026-12-06: "Yes, as recommended"; A-2a's A2-2):** three faults in the
  quick-add on a project's Supplies tab. ① **Create & Add, then "already linked":** the adapter's
  `createSupply` calls `createAndAddThread` / `Bead` / `Specialty`, which create the supply and link
  it (`stitchCount: 0, quantityRequired: 1`); `handleCreateSupply` then selects it
  (`use-supply-table.ts:228-234`), Enter runs `adapter.addThread`, the unique key fires, and the typed
  figure is lost behind "This thread is already linked to this project". ② **The reason is thrown
  away:** both adapters turn a refusal into a fixed "Couldn't create supply. Try again.", and
  `createAndAddThread` is the one create with no duplicate-key branch, so a second code-less quick-add
  (a blank code is stored as `"CUSTOM"`, and `Thread` is unique on line and code) fails on every
  retry. ③ **The tests cannot see either:** the three "creates … and links to project in a
  transaction" tests (`supply-actions.test.ts:1279`, `:1375`, `:1545`) assert only that
  `$transaction` was called.
- **Cited specs:** A2-2 · `.claude/rules/server-actions.md` · `.claude/rules/testing-requirements.md`
  (stats invalidation).
- **Also carries (moved from F-25 at PR #209's layer-1 review, so it lands before C-2):** ledger row
  11-01 `supply-table-footer.tsx`: a table of only beads or only specialty items misreads. The
  footer's wording is Beth's.
- **Traps:** ① **The tests come first and inspect the link row** (project, supply, stitch count,
  quantity), strengthened under their own titles. ② **What Beth sees is the spec:** the new colour on
  the project once, holding the figure she typed. Whether the create links with her figure or the add
  row updates the link is the build's choice, test-first. ③ **Whether one brand may hold two
  code-less hand-entered threads is Beth's**, not a default: ask before changing what `"CUSTOM"`
  means; until she answers, the second is refused with a plain message, not "Try again". ④ The
  new-chart flow uses the catalogue-only `createThread` and is unaffected; keep it so. ⑤ The creates
  keep their `revalidateTag("stats")` tests, with a refused create as the negative.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** test-first: Create & Add with a stitch count leaves one link holding that count · a
  refusal shows the server's reason · a second code-less quick-add is answered as Beth ruled · the
  three transaction tests assert the link row · gate green; Beth has seen the preview (quick-add a
  colour with a count); merges on her word.

### F-23 Sessions read right — **created by Beth's ruling D-87 (2026-12-06 `/cleanup`); ungated; UI-touching; preview before merge**

- **Objective (D-87, Beth, 2026-12-06: "Yes, as recommended"; A-2a's A2-5 and A2-6):** ① **A session
  logged today reads "Yesterday" by evening** (`currently-stitching-card.tsx:22-29`): `formatDaysAgo`
  subtracts a calendar date stored as midnight UTC from `Date.now()`, so in Edmonton it is 24 hours
  old at 5 p.m. in winter (6 p.m. in summer), and every later bucket shifts the same way: P4's
  calendar-date rule, missed in one file. ② **The session dialog tells the wrong story**
  (`log-session-modal.tsx`): both failure branches ignore the server's reason (`:257-259`,
  `:276-278`), so a refused project change or a future date reads "Check that stitch count is a
  positive number and a project is selected"; the edit branch keeps the last photo preview
  (`:111-122`) and never releases its object URLs; a finished or unstarted project's session edited
  from `/sessions` shows "Select a project..." (`:138-141`, from the sweep); and the dialog has no
  failure test, nor a create that asserts the hours-and-minutes arithmetic.
- **Also carries (D-89):** ledger row 2026-12-05 (`session-history-table.tsx`): the stats page's
  Project filter shows "all" or a raw id; pass `items` to the `<Select>`, with a test that the
  trigger shows the name · ledger row 2026-12-06 (three small silences, part ③,
  `stats/page.tsx:97-116`): if the project list fails to load, that filter is silently empty.
- **Cited specs:** A2-5, A2-6 · `src/lib/utils/calendar-date.ts` (P4's rule) ·
  `.claude/rules/base-ui-patterns.md` (a Select's `items`) · the two rows.
- **Traps:** ① **A2-5's expected values are written by hand at an evening Edmonton hour** (the suite
  has **no** time-zone pin: D-25's pin is still F-8's, and CI runs in UTC, so the test fixes the
  clock itself at an instant that is 19:00 in Edmonton, written in UTC): a session dated today, read at 19:00 local, is "Today"; one dated
  yesterday is "Yesterday". Worked out on paper, never by the code's own subtraction (D-65). ② The
  dialog's failure tests come first: a refused save keeps the dialog open with what Beth typed, and
  shows the server's reason. ③ The empty-filter case follows P6's honest-failure pattern; its wording
  is Beth's on the preview. ④ `log-session-modal.test.tsx` prints "URL.createObjectURL is not a
  function" (F-29's row of 2026-12-06): if this item stubs it, that row closes here instead. ⑤ The
  stats screens are ungated; `src/lib/queries/stats/session-history.ts` is gated and is not needed.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** test-first, per clause: a session dated today reads "Today" on an Edmonton evening ·
  the dialog shows the server's reason and stays open on a refusal, opens each session with its own
  photo or none, and names a finished project's session's project · a create's hours-and-minutes
  figure is asserted · the stats filter shows names, and says so when its list failed · the two rows
  Resolved · gate green; Beth has seen the preview (the card after logging a session, the stats
  filter); merges on her word.

### F-24 Test-honesty repairs, round two: the server and library half — **created by Beth's ruling D-87 (2026-12-06 `/cleanup`); split at its size check 2026-12-24, F-24b and F-24c carrying the rest; ungated (test files only); merges on green after the layer-1 review**

- **Objective (D-87, Beth, 2026-12-06: "Yes, as recommended"; A-2a's A2-8 (a)):** the server and
  library tests that would stay green with their code deleted, repaired under their own titles: five
  settings-validation tests (`chart-actions-settings.test.ts`) · `updateChart`'s validation test and
  its missing signed-out test · two create tests that accept any failure · the oversized-email test
  (`auth.test.ts`) · a skein test that compares the calculator to itself · the reads that never assert
  their owner filter · the server's "stitch count or dimensions" rule (`validations/chart.ts`) · the
  four security headers F-29b's tests do not cover · titles that describe a path their test does not
  take · the mock leak in `chart-file-actions.test.ts`.
- **Also carries (D-89), ledger rows of 2026-12-06:** the sign-in fence's matcher, tested through
  `RegExp` with no negative case (`src/proxy.test.ts`) · Stryker's three missing calculator tests.
- **Cited specs:** A2-8 · `docs/process/state-of-the-code-2026-12-06.md` §8.3 ·
  `.claude/rules/testing-requirements.md` (D-65; removing, renaming or skipping a test) ·
  `docs/domain/fabric.md` FAB-005, FAB-006, FAB-009 · the rows.
- **Traps:** ① **Strengthen under the same title**: a rename or a removal needs Beth's word and the
  `Test-Removal-Approved:` trailer (D-71). ② **Expected values come from outside the code (D-65)**:
  FAB-006, FAB-009, the figures worked by hand. ③ The bounds the five settings tests pin are the
  schema's, not domain facts. ④ **A strengthened test that fails is a finding, not a repair**: the fix
  leaves this item, to the gated item that owns the file where it is gated. ⑤ The mock reset is
  Beth's decision: ruled D-122, and built by F-30.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** each repaired test is shown in the PR failing against its code broken by hand · the
  headers test exists · the calculators' row Resolved · `npm run check:removals` clean · gate green;
  merges on green.

### F-24b Test-honesty repairs: the weak assertions and the signed-out tests — **split from F-24 at its size check, 2026-12-24; ungated (test files only); merges on green after the layer-1 review**

- **Objective (D-89, ledger row 2026-12-06 "small test weaknesses", plus F-24's sweep):** ① the row's
  eight assertions that prove less than their titles say. ② The 17 exported actions with no signed-out
  test of their own (15 in `supply-actions`, `getDesigners`, `getGenres`). ③ The tests F-24's sweep
  found that a different failure would also satisfy, each traced by reading and not yet by breaking
  the code:
  - `focal-point-actions.test.ts`, the six "rejects x/y…" tests: no chart is mocked, so "Chart not
    found" passes them all. Mock an owned chart and assert nothing was written.
  - `upload-actions.test.ts`, "returns validation-specific message on Zod validation failure…" and
    "processAndStoreImage refuses a key from a different category": assert the message.
  - `auth.test.ts`, "returns null for input that is not a login at all" and "returns null when
    credentials are missing entirely": assert `trackedKeyCount()` unchanged, as the oversized-email test
    does.
  - `cover-keys.test.ts`, "says yes for a key this app's grammar does not recognise…" and "says yes when
    the cover belongs to another chart's namespace": the thumbnail alone gives the answer; make it the
    chart's own.
  - `migration-baseline.test.ts`, "refuses when DIRECT_URL is blank", "refuses a non-PostgreSQL scheme"
    and "records nothing and deploys nothing when the comparison itself fails": match the reason.
  - `validations/supply.test.ts`, "still requires the keys…", and `validations/chart.test.ts`, "rejects
    empty string for image/file fields": two fields are wrong at once, so each hides the other.
  - `fixture-schema.test.ts`, "refuses a fixture of an unknown supply type": its empty `lines` refuses
    it first. `calendar-date.test.ts`, "rejects a value that is not a bare calendar date": match the
    pattern's own message.
- **Cited specs:** the ledger row · `.claude/rules/testing-requirements.md` (D-65; removing, renaming or
  skipping a test).
- **Traps:** F-24's ① to ④ hold here. ⑤ `resetAllMocks` strips the default `$transaction`, so a test
  under it can succeed without its write running (`chart-actions.test.ts`; F-24 fixed one). ⑥ A row's
  line numbers are of 2026-12-06: find each test by its title. ⑦ Check every touched file against
  `.claude/hooks/review-gated-paths.txt`.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** each repaired test is shown in the PR failing against its code broken by hand · all 17
  actions have a signed-out test · the row Resolved · `npm run check:removals` clean, or a trailer
  carrying Beth's word · gate green; merges on green.

### F-24c Test-honesty repairs: the cover upload box and the copied test setup — **split from F-24 at its size check, 2026-12-24; ungated (test files and test setup only); merges on green after the layer-1 review**

- **Objective:** ① **the cover upload flow's screen tests** (D-87; A2-8 (b)): `cover-image-upload.test.tsx`
  has six tests of sizes and classes and one of an upload that works, and none of one that fails. ② **The
  copied setup** (D-89, ledger row 2026-12-06): `supply-table-add-row.gaps.test.tsx` merges into its
  sibling, and the drifted Popover and Command mock blocks (`chart-merged-form.test.tsx`,
  `searchable-select.test.tsx`) become one shared mock in `@/__tests__/mocks/`.
- **Cited specs:** A2-8 (b) · `docs/process/state-of-the-code-2026-12-06.md` §8.2 ·
  `.claude/rules/testing-requirements.md` (removing, renaming or skipping a test) · the ledger row.
- **Traps:** F-24's ① to ④ hold here. ⑤ Merging the `gaps` file moves tests by title and needs no
  trailer. ⑥ The two mock blocks have already drifted, so one cannot simply replace the other: the
  shared one serves both. ⑦ A failure test that shows the box losing Beth's choice is a finding for
  `/broken` or F-25, since this item changes no screen. ⑧ Check every touched file against
  `.claude/hooks/review-gated-paths.txt`.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** the cover upload flow has a failure test that keeps Beth's choice on screen, shown
  failing against its code broken by hand · the `gaps` file gone with every title kept · one shared
  Popover and Command mock · the row Resolved · `npm run check:removals` clean · gate green; merges on
  green.

### F-25 Small visible fixes, second batch: fabric and supplies — **created by Beth's ruling D-87 (2026-12-06 `/cleanup`); split at its size check 2026-12-24, F-25b carrying the chart form and the chart's pages; ungated; UI-touching; preview before merge; after F-14**

- **Objective (D-87, Beth, 2026-12-06: "Yes, as recommended"; A-2a's A2-9):** small things Beth can
  see, each confirmed at its file before it is fixed: ① the fabric form forgets what she typed when
  she adds a brand from inside it (`fabric-form-modal.tsx`; likely, not run) · ② a new bead or
  specialty item can save under a thread brand she did not choose (`supply-form-modal.tsx`) · ③
  the fabric tab's "Assigned" mark goes stale and its toast hides the server's reason
  (`fabric-requirements-tab.tsx`; from the sweep).
- **Also carries (D-89), ledger rows by date and file:** 11-01 `supply-table-add-row.tsx`: the Need box
  can't be emptied · 10-31 `supply-actions.ts` `createThread`/`createAndAddThread`: no check that the
  brand is a thread brand (the server half of ②) · 10-24 `fabric-requirements-tab.tsx`
  `SizeReferenceTable`: its two columns round two ways.
- **Cited specs:** A2-9 · the rows · F-14's brief (the shape of a batch like this) ·
  `.claude/rules/form-patterns.md` · `.claude/rules/testing-requirements.md`.
- **Traps:** ① **The size table's rounding is Beth's choice** (round both up, or label the rounding),
  asked with the row's 300-stitch example; the calculator does not change. **Ruled: both round up
  (D-130).** ② A "likely" finding that does not reproduce is dropped with a line in the PR. ③ The
  brand-type refusal carries a plain message and a test; as a refused write it can be the file's stats
  negative.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** test-first, per fix · each confirmed finding fixed, each unconfirmed one named as such
  · the carried rows Resolved · gate green; Beth has seen the preview (a new brand from the fabric form, a
  new bead's brand, the size table); merges on her word.

### F-25b Small visible fixes: the chart form and the chart's pages — **split from F-25 at its size check, 2026-12-24; ungated; UI-touching; preview before merge**

- **Objective (D-87; A2-9):** the rest of F-25's list, each confirmed at its file before it is fixed:
  ① "Save Draft" says "Saved!" when nothing was saved (`chart-merged-form.tsx`, `handleSaveDraft`; from
  the sweep) · ② the focal-point click is measured across the banner, not the picture, for covers
  narrower than the banner (`focal-point-editor.tsx`; likely, needs a look in Safari) · ③ Escape may
  still save in a number cell in Safari (the two `editable-number.tsx`; unsure, a ten-second check by
  hand).
- **Also carries (D-89), ledger rows by date and file:** 12-06 `(dashboard)/error.tsx:13`: the "log
  in again" branch probably never fires on the live site, **verified first** against a production
  build · 10-31 `chart-merged-form.tsx`: the Save Draft timer is never cleared on unmount (the same
  lines as ①) · 12-24 `cover-image-upload.tsx`: a cover that cannot be loaded shows as an empty upload
  box with no message (found by F-24c) · 12-23 `overview-tab.tsx:159`: a stray "0" under Pattern
  Details.
- **Cited specs:** as F-25's.
- **Traps:** ① The "likely" and "unsure" findings are checked in Safari first; one that does not
  reproduce is dropped with a line in the PR. ② If the error screen's branch is dead in production, the
  PR shows it and the fix matches what production delivers or removes the branch, test-first. ③ The
  cover box's message is Beth's wording, on the preview. ④ `chart-merged-form.tsx` is also F-28's (the
  unmount draft save there is F-28's); whichever lands second rebases.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** test-first, per fix · each confirmed finding fixed, each unconfirmed one named as such
  · the carried rows Resolved · gate green; Beth has seen the preview (Save Draft, the focal point, the
  cover box's message, Pattern Details); merges on her word.

### F-26 Cover storage faults — **created by Beth's ruling D-89 (2026-12-06 `/cleanup`); gated (the storage family); `/review F-26` follows; after F-13**

- **Objective (D-89, Beth, 2026-12-06: "Yes, as recommended"):** three small faults in cover storage
  (ledger row 2026-12-06: `cover-optimization.ts:48-51`, `image-storage.ts` (in `upload-actions.ts` until F-11b),
  `cover-backfill-actions.ts:143-146`, `cover-optimization-card.tsx:94`). ① The cover row is rewritten
  with no check that it still names the image that was processed, so the backfill running in one tab
  while Beth replaces that chart's cover in another can put the old picture back and orphan the new
  one. ② Bytes `sharp` cannot decode fail as "Failed to process image", which the backfill counts as
  storage trouble, so five such charts in a row stop every run at the same place. ③ The two derivative
  uploads run together; if one fails, the other's object is named nowhere and stays.
- **Cited specs:** the row · P8, P15 and P16's briefs (`docs/process/build-plan-finished.md`) · F-13
  (the folder) · F-12 (the timeout).
- **Traps:** ① **Runs after F-13**, which moves these files into `src/lib/actions/storage/`. ② The row
  was not re-read by A-2a's main session: confirm each fault at its line first; one that is not real
  is dropped with a line in the PR. ③ The check in ① is a conditional write (the row still names the
  key that was processed), not a read then a write. ④ An undecodable cover is a chart-caused reason:
  the backfill skips it and carries on. If the Settings card's wording changes, the wording is Beth's
  and the item takes a preview. ⑤ An orphan from ③ is cleaned up or logged, never reported as a failed
  save when the cover itself saved.
- **Gate changes:** none. **Review-gated paths touched:** the storage family
  (`src/lib/actions/storage/`, tests included).
- **Done-when:** test-first: a cover replaced during the backfill keeps the new picture · five
  undecodable covers in a row do not stop a run · a half-failed derivative pair leaves no unnamed
  object · the row Resolved · gate green; status `built, awaiting review`; `/review F-26` merges.

### F-27 Inputs and the server's rules agree — **created by Beth's ruling D-89 (2026-12-06 `/cleanup`); ungated; UI-touching; preview before merge; the wording and any caps are Beth's**

- **Objective (D-89, Beth, 2026-12-06: "Yes, as recommended"):** the first Beth hears of a rule is not
  a technical message after she submits. Ledger rows 2026-10-25 (`supply-table-add-row.tsx`,
  `supply-form-modal.tsx`, `cover-image-upload.tsx` + `chart-file-list.tsx`): the add-supply row keeps
  a fraction, the catalogue modal's boxes have no `maxLength`, and the cover and file pickers send a
  0-byte file, each answered in Zod's words ("Expected integer, received float"; `ZOD3_WORDING` in
  `validations/fields.ts`) · 2026-12-06 (`validations/chart.ts:52-55,60,81`, `session.ts:17-21`,
  `supply.ts:104-106,135-137`, `fabric.ts:15`): whole-number fields have a floor and no ceiling, so a
  number above 2,147,483,647 passes validation, fails in the database, and comes back as "Failed to
  create chart" with no field named. · 2026-12-23 (`chart-merged-form.tsx`, the three project date
  boxes): a mistyped year is refused without saying which date is wrong (from F-8's review).
- **Opens with two questions for Beth:** the words for each message a screen can now show (offered as
  drafts, hers to change), and whether any field should stop lower than the database's own limit. A
  largest stitch count, quantity or fabric count is a fact about her charts, never a guess; with no
  answer, the ceiling is the column's limit and nothing lower.
- **Cited specs:** the three rows · `.claude/rules/form-patterns.md` (builders in `fields.ts`;
  hand-written messages on any check a screen can show) · `prisma/schema.prisma` (each field's column
  type).
- **Traps:** ① **Fix at the input first** (a whole-number step, a `maxLength` read from the schema, a
  size check before upload), so the message is rarely reached. ② **One ceiling, in one place:** the
  column's limit as a named constant in `fields.ts`, used by every whole-number builder. ③ A message
  is tested by its words, the same in the schema and on screen. ④ `validations/auth.ts` is
  review-gated and is not touched. ⑤ The add row's Need box is also F-25's; land them so they do not
  fight.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** Beth's words and her answer on caps recorded · test-first: a fraction, an over-long
  text, a 0-byte file and a number past the ceiling are each stopped at the input or answered in her
  words with the field named · the three rows Resolved · gate green; Beth has seen the preview; merges
  on her word.

### F-28 The lint hold-back — **created by Beth's ruling D-89 (2026-12-06 `/cleanup`); ungated (two screens, `package.json`, the lockfile, `.github/dependabot.yml`); no visible change; merges on green after the layer-1 review**

- **Objective (D-89, Beth, 2026-12-06: "Yes, as recommended"):** ledger row 2026-10-24 (`package.json`
  `overrides`): `eslint-config-next` is held at 16.3.1 and `eslint-plugin-react-hooks` at 7.0.1,
  because 7.1's React Compiler rules raise six errors in existing code. Fix the six, then remove the
  hold. They are in `chart-merged-form.tsx` (the lazy `adapterRef` init near line 178, the three
  latest-value refs assigned during render for the unmount draft auto-save near 249–251, and
  `adapterRef.current!` read in render near 775) and `inline-brand-dialog.tsx` (a mutable `useState`
  object used as a previous-`open` ref near 38).
- **Cited specs:** the row (its removal condition is the plan) · `.claude/rules/bleeding-edge-libs.md`
  · the React Compiler rules' documentation for the version installed (hard rule 8).
- **Traps:** ① **The draft auto-save is pinned by a test before it changes** (the row): a chart form
  unmounted with unsaved typing saves the draft, asserted on what is saved, passing on today's code
  first. ② **No rule is switched off** in `eslint.config.mjs`: that is a gate-config change, Beth's,
  and M-1 rejected it. ③ The removal is whole: the `overrides` entry goes, `eslint-config-next` moves
  to match `next`, and its ignore in `.github/dependabot.yml` goes (not a gated path; only
  `.github/workflows/` is). ④ The newer config may raise more than six on the day; each is fixed, or
  the item stops and says how many. ⑤ `chart-merged-form.tsx` is also F-21's and F-25b's.
- **Gate changes:** none: the stricter rules arrive with the config's own version, as the row's
  removal condition prescribes. Review-gated paths touched: none.
- **Done-when:** the unmount-save test passes before and after · `npm run lint` green with
  `eslint-config-next` matching `next` and no `overrides` entry · the Dependabot ignore gone · the row
  Resolved · gate green; merges on green.

### F-30 Every test starts with clean stand-ins — **created by Beth's ruling D-122 (2026-12-24, `/work-item F-24`); gated test files, so `/review` follows**

- **Objective (D-122, Beth: "Yes, as its own item (Recommended)"):** turn on `mockReset` in
  `vitest.config.ts`, so no test can be answered by a stand-in an earlier one programmed, and rewrite
  the setup of the tests that lean on it. Measured at F-24 on a copy of main (`fd3d2818`): 242 of 4,334
  tests fail with it on, in 14 files: `supply-actions` 78, `upload-actions` 46,
  `chart-actions-cover-image` 32, `chart-actions-errors` 27, `chart-file-actions` 25, `fabric-actions`
  14, `upload-actions-scratch` 4, `chart-actions-settings` 4, `dashboard-actions` 3,
  `chart-actions-r2-cleanup` 3, `hero-stats` 3, and one each in `session-actions`,
  `chart-file-actions-scratch` and the stats page's test. F-13 (2026-12-24) split `upload-actions`' tests
  with `image-storage`, both in `src/lib/actions/storage/`, which makes it 16 files. That folder
  measured again at F-13: `chart-file-actions` 29, `upload-actions` 27, `image-storage` 20,
  `upload-actions-scratch` 2, and one each in `image-storage-scratch` and `chart-file-actions-scratch`.
- **Traps:** ① **Fix the setup, never the assertion.** Most of the 242 program a mock once at the top of
  the file (the signed-in user above all); that moves into a `beforeEach`. A test that fails for any
  other reason was passing on a borrowed answer: say which. ② Vitest 5's `mockReset` gives a
  `vi.fn(impl)` its own `impl` back and drops only what a test programmed since; read its docs first
  (hard rule 8). ③ Per-file `mockReset()` lines the switch makes redundant go, F-24's included. ④
  `hero-stats.test.ts` is under `src/lib/queries/stats/`, which is gated.
- **Gate changes:** the test runner's setting, by D-122. Review-gated paths touched:
  `src/lib/queries/stats/hero-stats.test.ts` and the tests in `src/lib/actions/storage/` (D-127).
- **Done-when:** `mockReset: true`, every test passing with no title lost · `docs/TESTING.md` says so ·
  `npm run check:removals` clean · gate green; fresh `/review`.

### F-31 A cover you just changed is never lost — **created by Beth's ruling D-132 (2026-12-25 `/cleanup`); ungated; UI-touching: Beth gives her word before merge**

- **Objective:** with the same chart open twice, saving the older page can no longer put the old cover
  back and delete the new one. Ledger row 2026-12-24, "An edit page left open can undo a cover".
- **Traps:** ① Read from the code, not reproduced: a failing test comes first. ② The row offers two
  shapes: send the cover only when it was changed on that page, or refuse a cover the chart no longer
  holds. If the choice puts new words on screen, they are Beth's. ③ The Settings run that shrinks
  covers changes the stored cover too, so cover that path. ④ Removing a cover on purpose must still work.
- **Gate changes:** none. Review-gated paths touched: none expected; check the list if the fix
  reaches the storage folder.
- **Done-when:** a test saves a stale page after the cover changed elsewhere and the new cover and its
  file both survive; removing and replacing a cover still work; row Resolved; gate green, layer 1 passed.

### F-32 Small faults on charts and the error screen — **created by Beth's ruling D-132; ungated; UI-touching: Beth gives her word before merge**

- **Objective:** eight ledger rows, each row's text the spec: 12-24 "Try again" never asks the server
  again · 12-24 a finished project can show a future "Est. completion" · 12-25 a negative size's message ·
  12-25 Cancel leaves what was typed in the small add dialogs · 12-23 those three dialogs trim the name ·
  12-06 a working copy finished in a batch is held back · 12-22 a restored draft keeps the old fabric
  count · 12-06 the unused `chartId` prop.
- **Traps:** ① Eight rows is a full session: split at the size check if it runs long. ② A negative
  size's wording is Beth's; a negative stitch count already says "Enter a stitch count or both width and
  height" (`use-chart-form.ts`), so that half of the row is wrong. ③ Hold the estimate back in the chart
  page, not in the review-gated `completion-estimates.ts`. ④ Check `retry` in `node_modules/next`
  (hard rule 8). ⑤ The trimming row changes a pinned test: ask Beth if its title changes.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** each behaviour row has a test seen to fail first; all eight rows Resolved; gate green,
  layer 1 passed.

### F-33 Small faults in stitching sessions — **created by Beth's ruling D-132; ungated; UI-touching: Beth gives her word before merge**

- **Objective:** four ledger rows: 12-10 a late photo upload lands on the wrong session · 12-10 editing
  a session offers a project change that is always refused · 12-23 quick clicks on Next move one page ·
  12-10 the filter shows a raw id for a deleted project. (A fifth, the copied edit shape, was fixed in S-4.)
- **Traps:** ① The page-turning line goes in one home, used by Supplies, Sessions and the stats
  history. ② What the filter says for a missing project is Beth's choice.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** each behaviour row has a test seen to fail first; all four Resolved; gate green, layer 1 passed.

### F-34 The shopping bar and Quick Add — **created by Beth's ruling D-132; ungated; UI-touching: Beth gives her word before merge**

- **Objective:** three ledger rows: 12-12 the "Shopping for" bar covers the page with many projects
  ticked · 12-23 Quick Add's four "New …" links open no form, and New Fabric lands on Threads · 12-11
  the empty Threads tab tells Beth to run a script.
- **Traps:** ① The bar follows DesignOS `dashboards-and-views` (`ShoppingCart`); D-5 redesigns it
  later, so do the least that frees the page. ② Quick Add was read from the code: look on screen first.
  ③ The empty tab's words are Beth's.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** with every project ticked the supply list scrolls freely; each Quick Add link opens
  its form; all three rows Resolved; gate green, layer 1 passed.

### F-35 Small faults in supplies and fabric — **created by Beth's ruling D-132; ungated; UI-touching: Beth gives her word before merge**

- **Objective:** six ledger rows: 12-12 the fabric brand's delete dialog promises what the database
  refuses · 12-16 project pages keep a thread's old brand name · 12-12 a bead with no colour family
  shows a blank · 12-23 a supply line's numbers have no figure for a screen reader · 12-24 the server
  files a bead or specialty item under the wrong kind of brand · 12-16 adding a thread takes an unknown
  need on trust.
- **Traps:** ① The delete dialog copies C-1f's fix for the supply brand. ② Two pinned titles may
  change ("refreshes only the catalogue when the move leaves every need as it was", "orders a bead with
  no family first, where its column is blank"): Beth's word and the trailer. ③ Stats-visible
  mutations keep their invalidation tests.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** each behaviour row has a test seen to fail first; all six Resolved; gate green, layer 1 passed.

### F-36 Behind-the-scenes tidying — **created by Beth's ruling D-132; nothing visible; merges on green after layer 1, once Beth has approved the test titles**

- **Objective:** five ledger rows (a sixth, the slow Supplies page test, closed by `/broken`, PR #332):
  12-24 two pairs of tests with the same body · 12-24 two test group titles with a retired number · 12-15 a test title that says beads
  never carry a mark · 12-24 the layout's signed-in check · 12-23 counts written two ways.
- **Traps:** ① D-132 approves no test removal: put the duplicate pairs and the retitles to Beth as
  one plain question, record it, and use the trailer. ② A changed test file may be review-gated: check the list first.
- **Gate changes:** none. Review-gated paths touched: none expected.
- **Done-when:** all five rows Resolved; every removal and retitle approved on the record; gate green, layer 1 passed.

### F-37 A SAL says "Caught up" on its own page while she waits for the next release — **created by Beth's ruling D-175 (2026-12-30, `/walkthrough S`); split at its size check the same day, the cards going to F-37b; ungated; UI-touching: Beth's word on the preview before merge**

- **Goal:** with 3 of 12 parts out and all three stitched, a SAL reads about 25% and nothing says that there is
  nothing left to stitch. Beth wants to see that she is up to date, beside how much of the whole design is done.
- **Evidence:** D-175 ("Yes, C would be my preference") and D-176, which rules the look (two bars), the places ("All
  three places") and the stitches given to no part ("Count them"). The canon, `docs/design/screens/parts.md` §9, "A SAL
  with parts still to come". The code: `partsOut` (`src/lib/utils/parts-out.ts`), `parts-out-progress.tsx`,
  `overview-tab.tsx`, `parts-card.tsx`, `project-detail-hero.tsx`.
- **Standard:** S-0's S-R2 and S-R7. The project's total, size label, finish estimate and percentage of the whole stay as
  they are: this is a second figure, worked out when read and never stored. "Caught up" needs every part that is in to be
  finished, and fewer in than expected; it needs no stitch counts. The percentage of what is out needs a real count on
  every part that is in, because a frame's width × height covers the parts inside it (D-163), and counts every stitch on
  the project (D-176 ③).
- **Traps:** ① `partPercent` and `partSize` count a part's width × height as its size, which is right for that part's own
  row and wrong for a sum: S-3 was sent back for adding a SAL frame's rectangle to the parts inside it (D-163).
- **Done-when:** Beth has seen it drawn before it is built; then test-first, on parts of 1,000 with twelve expected and a
  project of 12,000: three in and finished → "Caught up" and 25% of the whole; a fourth added → no "Caught up", 75% of
  the parts out and 25% of the whole; three in and finished, one with only a width × height → still "Caught up"; that one
  unfinished → no percentage of the parts out; all twelve in, none expected, or no parts → the screens as they are today;
  the project's total, size label, finish estimate and percentage of the whole are what they were before this item in
  every case above; the canon says what was built; preview seen.

### F-37b The cards say "Caught up" too — **split from F-37 on 2026-12-30; ungated; UI-touching: Beth's word on the preview before merge**

- **Goal:** Beth sees which SALs have nothing left to stitch without opening them.
- **Evidence:** D-176 (Beth, 2026-12-30): asked where, "All three places"; asked which bar, "B: two bars". Drawn: the gallery card under "The same bar on the
  project's cards", on the page the canon names in "The drawings". The code: `partsOut` (`src/lib/utils/parts-out.ts`)
  and `PartsOutProgress` (`parts-out-progress.tsx`), built by F-37 at the project page's size; the cards' own bars in
  `gallery-card.tsx`, `gallery-grid.tsx` (the list and table views), `currently-stitching-card.tsx` and
  `bucket-project-row.tsx`; the "2 of 12 parts finished" line and its queries (`partsFinishedLine`).
- **Standard:** canon §9 and §12. The words and both figures come from `partsOut`, never worked out again. The drawing
  replaces the card's one bar with the two; the "3 of 12 parts finished" line stays. A card with no bar today, or whose
  list or table row has no room for two, is shown to Beth on the preview as a call.
- **Traps:** ① `partsOut` needs each part's `finishedAt` and `stitchCount` and the project's status: a query that selects
  only `_count` of the finished parts does not have them. ② Progress-bar markup already stands in several
  files (`progress-bar.tsx`, the gallery card, two stats components, and the private `Bar` F-37 added): use
  `PartsOutProgress` at a smaller size, never another copy (F-37's layer-1 review).
- **Done-when:** test-first, on F-37's example: the gallery card and each dashboard's cards of a SAL with three in and
  finished say "Caught up", with a full bar and "25% of the whole design"; with a fourth in, 75%; any other project's
  card is as it is today; the canon says what was built; preview seen.

### F-38 The logging box asks which part stitches are for — **created by Beth's ruling D-176 ③ (2026-12-30), ruled at D-177; split at its size check: the Parts card's line is F-38b; ungated; UI-touching: Beth's word on the preview before merge**

- **Goal:** on a project with parts, few new stitches are left given to no part.
- **Evidence:** D-176 ③: "Count them, but we should find ways to STRONGLY encourage all the stitches to be properly
  logged." D-177, on drawings she saw: "Both (Recommended)" for the ways, and "1A: which part? (Recommended)" for the
  box: "One tap moves the number to that part, then you log as usual."
- **Standard:** S-0's S-R3: picking a part is never forced, and only Beth can change that. Canon §8.
- **Done-when:** pressing "Log Stitches" with stitches beside "Not for a part" asks which part they were for before
  anything is saved; tapping a part moves them there; "Log With No Part" still logs them; test-first; a project without
  parts is unchanged; the canon says what was built; preview seen.

### F-38b The Parts card says how many stitches have no part — **split from F-38 on 2026-12-30; ungated; UI-touching: Beth's word on the preview before merge**

- **Goal:** stitches already logged with no part are seen, and are easy to give to one.
- **Evidence:** D-177 ① and ③: she picked both ways, and "Every session (Recommended)" for what the line counts:
  "Includes sessions from before you added the parts … it stays until you give them all to parts." Today the Sessions
  tab says "28 for no part" (canon §11) and nothing on the Overview mentions them.
- **Drawn:** section 2 of the page "Getting stitches into a part" (canon, "The drawings"): "**620** stitches have no part
  yet" with a "Give them to a part" button, in the warning colours, under the card's "2 of 12 finished" line. The button
  opens the Sessions tab listing only the sessions with stitches for no part, a partly given one included, under
  "Showing the 4 with no part · Show all 31", with "Select" and the edit buttons as they are.
- **Traps:** starting stitches are left out (D-177 ③). Giving a session to a part gives the whole session (canon, call
  12), so a partly given one is put right in its edit box, and the list must not come ready ticked. Sessions that failed
  to load are `null`, not none: no line then.
- **Done-when:** the line counts every logged stitch given to no part and goes when there are none; its button opens that
  list and "Show all" leaves it; test-first; a project without parts is unchanged; canon §9 and §11 say what was built;
  preview seen.

### F-38c Giving a session to a part asks before it takes another part's stitches — **created by Beth's ruling D-178 (2026-12-30); ungated; UI-touching: Beth's word on the preview before merge**

- **Goal:** no part loses stitches by accident when sessions are given to a part.
- **Evidence:** D-178: she was told that a session reading "March 150 · No part 80", ticked and given to April, sends all
  230 to April and March loses its 150 with no warning, and said yes to a job that "would ask before taking stitches
  away from another part".
- **Today:** `give-sessions-bar.tsx` on the project's Sessions tab. It already asks one question in the bar, past the
  part's size (D-166, canon §11): the words show, and pressing the button again gives them. `giveSessionsToPart` clears
  a session's split before it gives the whole of it.
- **Drawn:** no. It takes the shape of the question the bar already asks, in the same place and colours; the wording is
  the session's own, for her to see on the preview.
- **Traps:** both questions can be due at once, and are asked together, once. Stitches the picked part already has are
  not taken from anyone. A session wholly given to another part counts too, not only a shared one. Other ticks or another
  part make a different question, which is asked afresh, as today. The whole session still goes (canon, call 12).
- **Done-when:** giving sessions that hold another part's stitches asks first, naming the part and how many it loses, and
  a second press gives them; sessions that take nothing from another part are given as today; test-first; canon §11
  says what was built; preview seen.

### F-29 Housekeeping batch two — **created by Beth's ruling D-89 (2026-12-06 `/cleanup`); its header row split off 2026-12-23 as F-29b, because that row alone is review-gated (trap ④); one rare visible swatch, so UI-touching: Beth gives her word before merge**

- **Objective (D-89, Beth, 2026-12-06: "Yes, as recommended"):** sixteen small ledger rows, and the
  ungated half of a seventeenth, in one `fix/` branch. Each row's own text is the spec.
  - **Behaviour (test-first):** 10-25 `fields.ts` `optionalUrl`: http and https only, so a
    `javascript:` website is refused · 10-24 `assignFabricToProject`: both ids Zod-parsed, the lookup
    inside its `try` · 10-24 `use-draft-persistence.ts` `loadDraftV2`: restored `calcParams` checked
    by the same rule, never clamped · 12-03 `creation-flow-adapter.ts`, `local-state-adapter.ts`:
    `null`, not a black `#000000` swatch, where a supply's details are missing · 10-24
    `editable-number.tsx`: the display button carries its `aria-label` · 12-06
    `inline-create-dialog.tsx:189`: the select's value narrowed, not cast · 12-06
    `session-actions.ts:121` (three small silences, part ①): the warning carries its reason · 12-06
    `prisma/seed.ts:16`: the seed connects through the variable `prisma.config.ts` names · the ungated
    parts of 12-06's six small query inefficiencies (`updateChart`'s discarded `include` and its
    `startingStitches` write; `getSessionsForProject`'s per-session project row; the chart page's
    three owner lookups; the two actions that await independent queries in turn).
  - **Dead code and test hygiene:** 12-06 `form-primitives/section-heading.tsx` deleted · 12-06 the
    three unused factories in `factories.ts` (or `createMockRouter` adopted, if that stays small) ·
    12-06 `FabricType`, `FabricColorFamily`, `FabricColorType` deleted (`LoginInput` is F-9's) · 11-01
    `LocalStateAdapter` and its test deleted · 11-01 the line fixtures copied into seven
    `supply-table` test files, moved beside `createMockThreadLine` · 12-06 `log-session-modal.test.tsx`:
    `createObjectURL` and `revokeObjectURL` stubbed, then each SESS-06 test checked against its title.
  - **Notes:** 12-06 `.claude/skills/review/SKILL.md`: the repeated policy sentence becomes a pointer
    to protocol §5 · 12-04 the two PR-title formats: `git-workflow.md` says what main's squash commits
    do (its frontmatter carried over).
- **Traps:** ① **Deleting `LocalStateAdapter`'s test needs Beth's word** in drift and the
  `Test-Removal-Approved:` trailer (D-89 names it; hard rule 2). ② `optionalUrl` is test-first; check
  Zod 4's URL protocol option in `node_modules/` (hard rule 8). ③ Went to F-29b with the header row. ④ **Ordering with W-10:** W-10a put
  `next.config.ts` and `src/lib/security-headers.ts` on the list, so that row left the batch for a gated
  follow-up, F-29b. ⑤ **The
  `startingStitches` write is a progress figure:** if dropping or recomputing it needs a rule for how
  starting stitches feed `stitchesCompleted`, stop and ask; `docs/domain/sessions-and-progress.md`
  first. ⑥ The swatch row is the one visible change, seen only where a supply's details are missing;
  if it shows on an ordinary screen, it moves to F-25. ⑦ The gated parts of the inefficiencies row
  (`genre-insights`, `session-history`) are P9c's. ⑧ If F-23 has already stubbed `createObjectURL`,
  that row is closed. ⑨ Each row moves to Resolved in the PR.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** every listed row Resolved (the inefficiencies row on its ungated half), the test
  removal approved on the record (D-120), gate green, layer-1 review passed; merges on Beth's word.

### F-29b The security headers — **split from F-29 2026-12-23; review-gated (`next.config.ts`, `src/lib/security-headers.ts`, D-97 ①), so a fresh `/review` merges it; a header can block uploads, so Beth sees the preview first**

- **Objective (D-89):** the 12-06 ledger row on `next.config.ts:28-37`: send a `Permissions-Policy`
  header, and stop sending `X-Powered-By: Next.js` (`poweredByHeader: false`). The row's text is the spec.
- **Cited specs:** the row · `src/lib/security-headers.ts` and its test ·
  `docs/process/security-checklist.md` · Next's docs for both settings, in `node_modules/` (hard rule 8).
- **Traps:** ① **The header must not break an upload:** the PR lists what it denies, and a session photo
  and a cover upload are checked on the preview before merge. On a phone the photo box may offer the
  camera; the app itself asks the browser for no camera, microphone or location (check with a search).
  ② F-24's headers test, if landed, gains the new header. ③ Test-first: the header's presence and its
  exact value.
- **Gate changes:** none. Review-gated paths touched: `next.config.ts`, `src/lib/security-headers.ts`.
- **Done-when:** both headers right on the preview's own responses, a session photo and a cover uploaded
  there, the ledger row Resolved, gate green, layer-1 review passed, Beth's word given; then
  `built, awaiting review` for `/review F-29b`.

## Stage R — process-enabling fixes

### R-1 R2 on preview deployments

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### R-2 A migration pipeline — **created by Beth's ruling D-24 (2026-10-24 `/cleanup`); gated (schema + migrations)**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### R-3 A check that the migrations add up to the schema — **created by Beth's ruling D-39 (2026-10-25, during R-2); a gate addition, ruled**

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

## Stage C — the supply catalogues (created by the 2026-10-25 `/plan-feature thread catalogues`; Beth's rulings D-41, D-42)

Pre-load other makers' colour lists the way DMC's ~500 colours are, so adding "Kreinik #4 braid
002" or "Mill Hill 42012" is a search-and-select, never a typed entry (`CROSS_STITCH_TRACKER_PLAN.md`
§4.2's "major UX win", §9 "Additional supply brand pre-seeding", §10 item 4 — the source question,
answered below). **Beth's rulings (D-42):** ① three catalogues — Kreinik, Mill Hill beads, Anchor —
and the rest of the brands she buys in a later plan (C-4, not briefed but for Weeks Dye Works, C-4a); ② **Kreinik first**,
straight after F-16a and its review, because a Kreinik colour belongs to a size and the sizes are
F-16a's thread lines; ③ **no stand-in swatch** — where a maker publishes no colour value the colour
shows its code and name with a "no published colour" mark; ④ **the whole Mill Hill sheet**, every
line.

**How a catalogue gets in — the planning session's call, on the record in D-42.** Each list ships
inside the app as a **self-describing fixture** in `prisma/fixtures/` (the file carries its maker's
brand name and supply type and, for threads, the line each colour belongs to) and is applied by the
deploy step after `migrate deploy` — **missing rows only; it never updates or deletes anything, and
never touches a row Beth entered.** **Since C-1c (D-85, D-101) the list is the truth for a code:**
the loader matches each row to its list (case and spaces aside), moves a matched row to the list's
spelling, and marks every row a list names `fromCatalogue`, a hand-entered row included once a
list names its code. It still never deletes, and changes nothing but a code and the mark
(`prisma/fixtures/README.md`, "The loader's rules"). The loader discovers fixtures by scanning the folder, so adding
a catalogue is adding a file, never editing the loader. It **never creates a brand or a line**
(brands and lines are F-16a's, F-16b's and Beth's to make) and **never fails a build**: a fixture
it cannot place — brand missing, brand of another type, more than one brand matching, a line
missing, or the file failing its own schema — is skipped with a loud log line, because a red
production deploy for a catalogue hiccup is worse than a missing catalogue; and every PR's preview
build runs the loader first, so a "skipped" is seen on the preview before anything merges.
`prisma/seed.ts` runs the same loader, so a fresh database and a deployed one agree. Not a data
migration per catalogue: each would need a fresh `/review`, and a migration that fails on
production jams every later deploy until a key no session holds is used (D-37). So **C-1 is the one
gated session** (schema, the deploy step, the loader, the null states — and no new catalogue, see
the deploy window below) and **C-1b, C-1d, C-2 and C-3 are data plus a preview.**

**Why the first catalogue is its own item (C-1b).** The deploy step writes rows at the end of a
build, seconds before Vercel switches traffic, while the outgoing code still serves
(`docs/INTEGRATIONS.md`, Migrations: every change must be safe for the code it replaces). Today's
`ColorSwatch` parses `hexColor` as a seven-character string, so the first row with no colour value
must land in a deploy **after** the code that can show one. C-1 ships the schema, the loader and
the null states with zero new colour rows; C-1b ships the Kreinik fixture.

**The discontinued colours, planned 2026-11-02 (D-51).** A discontinued thread carries two new
fields, `Thread.discontinued` and a free-text `Thread.substituteNote`, shown together wherever a
thread is named. Threads only: no source says any bead is discontinued, and Mill Hill's marks are
care marks. **C-1** adds the fields, plus Kreinik's "Size not listed" line, and marks the DMC colours
that already exist. **C-1m** builds the mark's screens and Beth's tick box, with **C-1n** (split from it) carrying the mark to the project tab, the pickers and the shopping list. **C-1b** loads Kreinik's
discontinued colours, and **C-1d** loads DMC's sixteen. Marks on existing rows come from C-1's
migration because the loader only inserts, and it stays that way: a loader that updated marks would
re-mark, on every deploy, a colour Beth had unticked.

**DMC's other threads, planned 2026-12-13 (D-104).** Beth stitches with DMC's variegated floss,
Color Variations and Light Effects (THR-019), and none of them was in the app, current colours
included. The first two behave as ordinary DMC floss (THR-020), so their colours join DMC's unnamed
line: **C-1h**. Light Effects is cut to 15 inches (THR-021) and the cut belongs to the line, so it
gets a line of its own under DMC: **C-1i**, gated, which makes DMC the first brand with an unnamed
line and a named one. Its colours follow in a fixture file of their own: **C-1j**. No colour here
has a colour value (D-42 ③). **The sources, read 2026-12-13** (each build re-fetches its own and
records the retrieval date):

- **DMC's own lists, no longer live on dmc.com, read from the Internet Archive.** Variegated, 18
  colours: `https://web.archive.org/web/20211102203059/https://www.dmc.com/media/color_charts/DMC_Variegated_Floss_Breakdowns.pdf`,
  and the same 18 under "Variegated" in the January 2021 numerical list,
  `https://web.archive.org/web/20210920145644/https://www.dmc.com/media/color_charts/DMC_Embroidery_Floss_Numerical_List_2021.pdf`.
  Color Variations, 60 colours: `https://web.archive.org/web/20211102202414/https://www.dmc.com/media/color_charts/DMC_Color_Variations_Floss_Breakdowns.pdf`.
  Light Effects, 36 colours (2016): `https://web.archive.org/web/20161219103918/http://www.dmc-usa.com/~/media/Media/Conversion%20Charts/Light%20Effects%20Color%20Descriptions.ashx`.
- **DMC's live pages** give numbers in packs and the skein, never a full named list: the 60-skein
  Color Variations pack (`https://www.dmc.com/US/en/products/60-skein-color-variations-pack`, "the
  full Color Variations range"; it prints 4235 twice and omits 4245), the 36-skein Light Effects
  pack (`https://www.dmc.com/US/en/products/36-skein-light-effects-pack-2`, the same 36 codes as
  the 2016 list) and the Tropical Glow pack
  (`https://www.dmc.com/US/en/products/dmc-light-effects-tropical-glow-thread-pack`). Their counts
  disagree with each other (Color Variations "51 options" and "36 shades" on one page). Each line
  is "Sold in 8.7 yard/8 meter skeins, its six strands separate easily" — a cited source beside
  Beth's own THR-020 and THR-021, never instead of them.
- **What DMC does not publish:** which numbers are discontinued, in any line; any colour value; a
  code list for the old metallic numbers. The live shade picker loads from a path DMC's
  `robots.txt` disallows (`/api/`), so it was not read and **no build fetches it**.
- **DMC's terms** (`https://www.dmc.com/US/en/terms-and-conditions`, §1): "DMC Color Cards and
  other proprietary content are also protected by copyright. Reproduction without prior written
  consent of DMC is strictly prohibited, in particular in case of conversion cards." Its 2021 list
  adds "DMC refers to its colors by number only. Names given to our colors are by the individual
  designer of a publication or chart." Beth ruled the basis enough (D-104 ⑦); each README section
  quotes the terms.
- **Three stitchers' lists**, for what DMC does not say: Sirithre
  (`https://sirithre.com/discontinued-dmc-hard-to-find-threads-and-their-replacements/`, dated
  2022-10-11, edited since), Studio Koekoek
  (`https://studio-koekoek.com/discontinued-dmc-mouline-embroidery-floss/`, 2021-12-07) and Lord
  Libidan (`https://lordlibidan.com/full-list-of-discontinued-dmc-threads/`, "Last checked September
  2025"). They agree on 24 discontinued Color Variations and on eleven old metallic numbers that
  became E-numbers; they differ on which variegated numbers exist (49 on one list; 62 and 127 on
  two), on six Light Effects names, and with DMC's own lists on whether the 18 variegated and the
  24 Color Variations are gone at all. Only Sirithre suggests swaps for Light Effects, and they are
  Kreinik colours.

**The sources, found and checked 2026-10-25** (hard rule 5: a list is a documented source; what it
does not say is not guessed). The build re-fetches each one and records the retrieval date, the
licence basis and every derivation rule in `prisma/fixtures/README.md`, which C-1 creates:

| maker                                                       | source                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | gives                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | does not give                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Kreinik** (Kreinik Mfg.)                                  | `https://www.kreinik.com/PDF/Metallic_Color_Reference_Chart.pdf` — the official two-page chart, "updated January 2024"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | **Page 1:** every colour number with its name ("300+ colors"), grouped by finish family — Basic, Hi Lustre (HL), Vintage (V), Glow-in-the-dark (F; the legend also says Fluorescent), Holographic (L) — and the families that are their own thread types: Cord (C), Japan (J), Cable (P), Wired (W), Micro Ice Chenille (MIC), Ombre, Facets, 1/16" ribbon chevrons, Easter grass, 3/8" trim. Its legend: "#number means Braid size, BF means Blending Filament, Ribbons are 1/4, 1/16, or 1/8"; "Some colors come in more than one size". **Page 2: an availability matrix** — one row per colour, a star under each size it comes in, columns BF, #4, #8, #12, #16, #24, #32, 1/8", 1/16" (001 has all nine, 556 and 5765 four); a 1/4" ribbon list; a cord matrix; the Japan colours in a matrix of their own with braid and ribbon columns ("Some Japan colors come in Kreinik Braids and Ribbons"); `disc` in three cells of lines the app does not have (MIC76, MIC80, one Facets cell); a "Discontinued colors & suggested substitutions" table. Page 1's "Colors in gray are discontinued" sits in its Cord section. **The discontinued colours have no sizes** (see below the table) | **colour values** (photographs only). The store at kreinik.com stopped taking orders on 2025-09-08 (its homepage notice), so its listings are no evidence of anything; the chart is the source. The F colours are "temporarily discontinued … in all sizes" per the Top News on `https://www.kreinik.com/store/shop-needlework/metallic-threads/color-card/` (2026-05-29) |
| **Mill Hill** (Wichelt Imports)                             | `http://www.millhillbeads.com/images/bead_inventory.pdf` — Wichelt's own "Glass Bead Inventory", "©2003, Mill Hill® update 2010". Plain `http://` serves it (68,924 bytes, sha256 `f3c106d89e15d588c458993121d55f985b11837872604a9514fa3a998160ab6e`); `https://` has an expired certificate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | ~500 beads with code and name in twelve lines as the sheet heads them: glass seed (00xxx, 02xxx), antique seed (03xxx), crayon seed (02058–02069), frosted seed (6xxxx), petite seed (40xxx, 42xxx, 45xxx), pebble (05xxx), size 6 (16xxx), size 8 (18xxx), small/medium/large bugle (7xxxx/8xxxx/9xxxx), magnifica (10xxx). Codes are unique across lines. `×` = also sold as a 1000-pack whose number "begins with a '2' instead of a '0'"; magnifica "7 grams begins with number 11" is the same bead as its 10xxx number — **neither is a separate bead**. `•` and `*` are care marks (bleach, friction), not discontinuation                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | colour values; anything newer than 2010 (**the build's first act is to look for a newer official sheet** — `millhill.com` did not answer on 2026-10-25)                                                                                                                                                                                                                   |
| **Anchor**                                                  | `https://github.com/Kate-nc/cross-stitch`, `anchor-data.js`: 704 rows `[code, name, R, G, B]`; its header documents reconciliation of "the official Anchor colour card PDF / retailer scans" with four other sources and says of itself that its sourcing is "historical repository documentation, not independently verified measurements or licence evidence". **Licence basis: the repository has no LICENSE file** (GitHub reports none); the only statement is `"license": "ISC"` in its `package.json` — whether a one-word field is basis enough to ship 704 names is Beth's call, put to her when C-3 opens                                                                                                                                                                                                                                                                                                      | codes and names; the data's `_ANCHOR_CONTESTED_IDS` tag names **eight** doubtful codes (46, 78, 150, 167, 168, 338, 351, 900 — the header lists seven and names two of them differently from the rows)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | a maker-published colour: its RGB are "screen approximations" by its own header, so under D-42 ③ they stay out (a later `/tweak` may switch them on — backlog). No official Anchor list was found online on 2026-10-25                                                                                                                                                    |
| **DMC, discontinued colours only** (added 2026-11-02, D-51) | **Nothing public from DMC:** the colours are on none of its cards or pages. Lord Libidan says DMC supplied replacement lists "direct from the DMC company" and gave out a newer one around 2023 (`https://lordlibidan.com/discontinued-thread-replacement-update/`). **The newer list** is the replacement column of `https://lordlibidan.com/full-list-of-discontinued-dmc-threads/` ("Updated September 2025"; its author compiled the page). **The older list** is on `https://lordlibidan.com/why-were-those-threads-discontinued/`, `https://studio-koekoek.com/discontinued-dmc-mouline-embroidery-floss/` (2021-12-07) and Sirithre's first choices (`https://sirithre.com/discontinued-dmc-hard-to-find-threads-and-their-replacements/`, 2022-10-11). 868: `https://lordlibidan.com/did-dmc-868-ever-exist/`. Names: `https://ancoracrafts.com/review-new-dmc-floss-colors-10-2013/`, a 2013 review of the pack | The sixteen colours sold in 2013 as 3880–3895; both replacement lists, which differ on 11 of the 16 (the newer one's picks for 3882 and 3892 are, by the same site, worse); seven older colours (504, 731, 776, 781, 806, 971, 3773), the same on every list, "officially discontinued" in 2015 by Lord Libidan's article; names for fourteen of the sixteen in the review, the two turquoises unnamed. About 60 discontinued variegated and Variations threads, and Light Effects (`/plan-feature DMC's other threads`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | anything checkable from DMC; colour values; agreed names (Lord Libidan's repeat the newer replacement's name, so the review's are used). 868 never existed: DMC told stitchers it "does not, and has never existed" (Lord Libidan; Sirithre reports the same)                                                                                                             |

**What Kreinik's chart says about discontinued colours, read 2026-11-02 (D-51).** The substitutions
table holds **52** entries: `<code> <name> = <code> <name>`, or `= NM` ("no close match"), sometimes
with a sentence of near matches in brackets. Thirteen are cords, two Micro Ice Chenille and two
Petite Facets, which have no line in the app. **The other 35 appear nowhere else on the chart: no
row in the size matrix, no name on page 1.** Page 1's grey is on cords, plus one colour outside
them, **9132 Lemon Grass**, which the table does not list. That makes **36** colours of the kinds
Beth uses. The Internet Archive holds two complete older copies, captured 2021-02-03 and 2022-10-10.
The 2022 copy, read by eye, stars **026L, 027L and 029L** under BF, #4 and #8, and prints 9132's row
as "discontinued". The 2021 copy stars the same three, and **stars 9132 under BF and #8** among
other sizes (read by eye at layer-1 review). No other of the 36 has a matrix row on either copy
(031L is named on their page 1s, without one), so **32 have no size anywhere found**. Two colours
**left the matrix with no entry in the table: 033L and 042L**, starred under BF, #4 and #8 on both
archived copies and on no size of today's chart (033L is still a Facets colour on page 1). Kreinik's 051F–055F are on the
matrix as normal, ungreyed, and only the 2026-05-29 notice calls them "temporarily discontinued" (its
next line: "hope to bring them back in the future").

**Domain-fact prerequisites — the `/stitch-fact` row that heads the queue** (protocol §7; this plan
cannot write `docs/domain/`, and `/stitch-fact` records only what Beth herself states — never a
manufacturer's page). Before F-16a opens, Beth records: **(a)** which Kreinik lines she uses, in her
words, **named against the chart's own size menu** — BF, #4, #8, #12, #16, #24, #32, 1/8" ribbon,
1/16" ribbon, 1/4" ribbon (D-40 named #4 braid, #8 braid, blending filament and ribbon — which
ribbon width?); any length she knows beyond THR-010; for each whether it is used whole (Q-009);
and **whether she owns or uses colours the chart marks discontinued** (recommended default if she
has no view: load them, the README listing which — she may own them); **(b)** what the sources say,
**put to her to confirm from her own practice**: that one Kreinik colour number spans its sizes
(does she own, say, 002 in both #4 and #8?), what she calls Mill Hill's lines (the sheet's twelve
headings, unless her words differ), and that a 2xxxx economy pack is the same bead as its 0xxxx
number. What she confirms is her fact; **what she cannot confirm stays a cited source in this plan,
not a domain fact, and no brief below depends on it being recorded** — F-16a's schema allows one
code in several lines either way; **(c)** if there is time, Q-008 (the 18-inch cut), which F-16a
cites. The Kreinik line names she gives are the ones F-16a creates and C-1b loads into — the same
strings.

_**Done 2026-10-29** (D-43, D-44). (a) Colour lists for all three lines F-16a creates — **Blending
Filament**, **Very Fine #4 Braid**, **Fine #8 Braid** (D-43 ①, corrected ⑥ at layer-1 review); no
ribbon line until F-16b; Kreinik's
full names, exactly as quoted (THR-012); every Kreinik line used whole (THR-013); discontinued
colours **loaded and marked** so she knows to look for a substitute — a mark the plan did not have,
so `/plan-feature discontinued colours` now precedes C-1 (D-43 ④⑤). (b) One Kreinik number is one
colour in every size (THR-014), and a finish letter is part of the code (THR-015); Mill Hill's
twelve headings are her names (BEAD-001); a pack size is not a different bead (BEAD-002); she goes
by number for Anchor (THR-017). (c) Q-008 answered — about 24 inches of floss and 15 of Kreinik,
about 3 lost from each (THR-016) — which contradicts the 255, so F-19 follows F-16a's review
(D-44)._

**Order (D-42 ②, D-43, D-44, D-51, D-104):** `/stitch-fact` → F-16a → `/review F-16a` → F-19 → `/review F-19`
→ R-3 → `/plan-feature discontinued colours` → **C-1** → `/review C-1` → **C-1a** (D-53) → **C-1e** → **C-1m** → **C-1n** → **C-1b** →
**C-1d** → **C-1g** → `/plan-feature DMC's other threads` (ran 2026-12-13, D-104) → **C-1h** → **C-1i** → `/review C-1i` → **C-1j** → **C-2** → **C-2b** (D-107) → `/review C-2b` → **C-2c** → **C-2d** → F-16b; **C-3** moved to the bottom of the queue by Beth, 2026-12-15. Kreinik colours are usable after C-1b merges. **P9e** (P9b until its 2026-12-23 split)
(`/supplies` and the pickers load the whole catalogue — `getThreads()` unbounded, sorted and
filtered in the browser) is not moved by this plan; each catalogue item checks the preview's load
and says so, and Beth can move P9e up (the session recommended it be before C-2, when the catalogue
passes ~2,000 rows).

### C-1 The catalogue loader — **gated (schema + migration, the deploy step); UI-touching; preview, then `/review`**

- **Objective:** a catalogue shipped with the app is applied at deploy, missing rows only; the
  database can hold a colour with no published value and a bead's line, and every screen shows
  both honestly; a thread of a several-line brand shows its line wherever it is named. **No new
  catalogue ships here** (the deploy window above) — DMC round-trips through the loader to prove it.
- **Re-briefed 2026-11-02 by `/plan-feature discontinued colours` (D-43 ⑤, D-51).** The mark needs
  two columns and one new Kreinik line, so they join this item's migration, along with the marks on
  DMC colours that already exist. The mark's screens are **C-1m**, after this item's review, so this
  item stays one session.
- **Split 2026-12-03 at the size check (D-53):** the sorter, the line in the label and the two stale
  texts moved to **C-1a**, below, and the line in the label moved on to **C-1e** at C-1a's own size
  check (2026-12-11). Their scope bullets stay here as written, for those two briefs to cite. **The gate-list question below was answered "Gate the program" (D-52).**
- **Opens with one question for Beth:** the loader's code is deploy-time code that writes
  production data on every build, so it belongs with D-38's gated deploy step — propose gating its
  directory (e.g. `^prisma/catalogues/`) **and not** `prisma/fixtures/`, so C-1b, C-1d, C-2 and C-3 stay
  data-only and ungated. A gate-list change is hers (hard rule 6); the open drift row of 2026-10-25
  holds it. Record her ruling before the branch opens.
- **Cited specs:** D-41, D-42, D-51 · `CROSS_STITCH_TRACKER_PLAN.md` §4.2, §9, §10 item 4 · the sources
  table above · `docs/domain/threads.md` THR-007, THR-010–THR-015 and `beads.md` BEAD-001 (the
  `/stitch-fact` row's facts) · F-16a's schema (the thread line; uniqueness per line and code) · `docs/INTEGRATIONS.md`
  Deployment → Migrations (the deploy step, the deploy window, the throwaway Postgres) ·
  `.claude/rules/ui-design-reference.md` (the label is a text change on existing surfaces, not a
  new screen) · `.claude/rules/form-patterns.md` (Zod at every boundary — a fixture is one) ·
  `docs/process/security-checklist.md` · `docs/TESTING.md` "fixtures/" (shipped data gets tests) ·
  `docs/domain/README.md` (provenance vocabulary — the fixtures README uses the same tags).
- **Scope:**
  - **The loader** (`prisma/catalogues/…`, called by `prisma/migrate-deploy.ts` after
    `migrate deploy` succeeds, and by `prisma/seed.ts`). `migrate-deploy.ts` holds no Prisma
    Client (it spawns `npx prisma` and opens a `pg` client for its state check), so the loader
    builds its own — `PrismaClient` + `PrismaNeon` on `prismaConfig.datasource.url`, as `seed.ts`
    does today — and never imports `@/lib/db`; its messages name counts and names, never the URL.
    It scans `prisma/fixtures/*.json`; **parses each file with a Zod fixture schema built from the
    existing brand, thread and bead validations** (codes `.trim()`-normalised, so "002 " cannot land
    beside "002"); for each fixture **resolves everything first** — exactly one brand by name (case
    aside) **and** type, and for a thread fixture every named line under that brand — and only then
    writes, one transaction per fixture (`createMany` with `skipDuplicates`, chunked). A file that
    fails its schema, a brand that is missing, of another type, or matched more than once, or a
    missing line, **skips that fixture with a loud log line** — `[catalogue] Kreinik: skipped — no
line "Very Fine #4 Braid" under brand "Kreinik"` — and the build goes on; the loader never creates a
    brand or a line. Every run logs `[catalogue] <maker>: <n> added, <m> already present` per
    fixture, and per line for a fixture with more than one. Preview builds from any PR write to the shared `preview` branch, as migrations already
    do. **DMC joins the same path**: `dmc-threads.json` takes the self-describing shape (brand,
    type, one line — DMC's, from F-16a); `seed.ts` becomes "create the brands no migration creates (DMC with its one line, as today, and
    Mill Hill, which today's seed leaves out and C-2 needs), then run the loader" — so the seed stops updating DMC names and colours on
    re-run, which today's upsert did (trap ③); a fresh database ends up identical to a deployed one.
  - **Schema + one migration** (`BEGIN;` … `COMMIT;`, written with `migrate dev --create-only` on the throwaway Postgres carrying F-16a's and F-19's migrations): `Thread.hexColor`, `Thread.colorFamily`,
    `Bead.hexColor`, `Bead.colorFamily` nullable; `Bead.line` nullable text (a bead's line is a
    label and a filter, never a length — a text column, not F-16a's relation). TypeScript then lists
    every reader of the four columns; each handles null. **The session's calls here, not D-42's —
    Beth's preview word approves them:** `ColorSwatch` renders a "no published colour" state (the
    existing ring, no fill, an accessible name) — the smallest honest mark, shown to her on the
    preview and logged as a design-track input for DS-5 rather than designed here; the
    colour-family filter gains an "Unclassified" choice (the word is hers to change); sorting and
    `needsBorder` never parse a null. `threadSchema` and `beadSchema` accept a null colour and family, and `supply-form-modal.tsx`
    stops filling them in: today it falls back to `#666666` and GRAY, so saving any edit to a
    no-colour row would write a fake swatch and drop the row from "Unclassified". A row with no
    published colour stays that way until Beth picks one by hand. **No row is null after this item's deploy** — the first null rows are C-1b's, one deploy
    later.
  - **The mark's data (D-51), in the same migration:** `Thread.discontinued Boolean @default(false)`
    and `Thread.substituteNote String?`, then two data steps. **① Kreinik's fourth line, "Size not
    listed"**: length null (THR-011), `USED_WHOLE` (THR-013), a 15-inch cut like every Kreinik line (THR-016), with `ON CONFLICT DO NOTHING`
    on the brand-and-name key. It holds the colours Kreinik gives no size for (C-1b). **② The marks
    on DMC colours that already exist**, matched by brand and code: 504 "Usual swap: 3813", 731
    "Usual swap: 732", 776 "Usual swap: 3326", 781 "Usual swap: 782", 806 "Usual swap: 3760", 971
    "Usual swap: 740", 3773 "Usual swap: 407", and Beth's own 3887 "Usual swap: 3837 or 208" (D-51 ⑤). **Not 868**
    (D-51 ③). The same seven rows in `dmc-threads.json` carry the same two keys, because on a fresh
    database the migration runs before the seed and finds nothing to mark; the fixture schema
    accepts both keys as optional and the loader passes them through `createMany`. 3887 reaches a
    fresh database with C-1d. Nothing shows on screen until C-1m.
  - **The sorter.** `naturalSortByCode` puts every purely numeric code first and every other code
    after, alphabetically — so 002HL and 002V would sort after 5505, at the bottom of every list.
    Extend it to a true natural order (001, 002, 002HL, 002V, 100, 5505, then Blanc, Ecru), with a
    test pinning that DMC's order is unchanged (334 before 500 before 3761; Blanc and Ecru last).
    It is shared by `getThreads` and the catalogue views; ungated; the order is shown to Beth on the
    preview with a throwaway row, since how suffixed codes sit is her eye's to judge.
  - **The line in the label:** wherever a thread is named with brand and code —
    `supply-catalog.tsx`, `supply-table-view.tsx`, `supply-grid-view.tsx`, `supply-form-modal.tsx`,
    `chart-merged-form.tsx` (the picker results), `project-detail/supplies-tab.tsx` and the shopping
    list — a thread whose brand has more than one line shows the line ("Kreinik · Very Fine #4 Braid · 002
    Gold"); a one-line brand shows nothing new (DMC unchanged). **A bead's line the same way**, from
    `Bead.line`. Both are invisible until C-1b and C-2 load data; tested now with fixtures. **Not**
    the stats page: `src/lib/queries/stats/thread-insights.ts` is what names a thread there, and it
    is gated — backlog row "The thread line on the stats page".
  - **The two stale texts** (F-16 trap ⑧): `inline-create-dialog.tsx`'s "e.g. Kreinik Braid"
    example and `supply-brand-list.tsx`'s "Add other brands like Mill Hill or Kreinik" empty state
    — both wrong once Kreinik is a thread with lines; `supply-catalog.tsx`'s "Add beads from brands
    like Mill Hill" line is C-2's.
  - **`prisma/fixtures/README.md`:** one entry per fixture — source, retrieval date, licence basis,
    derivation rules (DMC's entry also gives the seven marks' source, the sources table's DMC row), the loader's rules (missing rows only; what a skip means and every reason for
    one; a rename of a brand or line stops that fixture's later loads until the fixture follows) —
    using `docs/domain/README.md`'s provenance tags. DMC's entry says "in the app, origin unknown"
    (maintenance ledger, 2026-10-25).
  - **Tests:** the fixture schema (a bad row, an untrimmed code, the two mark keys optional and
    a non-boolean mark refused); the seven marked rows pinned in the DMC fixture, 868 unmarked; the
    loader with the repo's Prisma
    mock — writes a fixture's mark keys on a new row, adds only missing rows, resolves before writing, skips (never throws) on each reason
    above, logs the counts, never prints the URL; the DMC fixture's existing tests updated to the
    new shape and pinning its brand block (name, type, line), so a change there is a visible test
    change; the sorter; the label on each surface with a fixture thread of a two-line brand and a
    fixture bead with a line; the swatch's null state; the "Unclassified" filter.
  - **Rehearsal, then preview:** on the throwaway Postgres, the migrations, then the seed's brand step and the loader twice — DMC reads `0 added, 495 present` the second time; every skip reason exercised
    with a throwaway fixture. A second pass proves the marks: F-16a's and F-19's migrations, DMC's
    rows and a hand-entered 3887 inserted, then this migration, which leaves exactly eight rows
    marked with the notes above, 868 unmarked, and four Kreinik lines. The PR's preview build then
    runs the migration and the loader against the `preview` branch as it stands (the loader adds no
    row, so no reset is needed): the loader's log line and a read-only count of the marked rows go
    in the PR.
- **Traps:** ① **Hard rule 8:** `createMany` + `skipDuplicates` through `@prisma/adapter-neon` on
  Prisma 7.10.1, interactive transactions on that adapter, and the parameter count of a ~1,000-row
  insert (chunk at a few hundred; name the size) — verify in `node_modules/`, never from memory.
  ② The loader runs on every deploy; it must be idempotent by construction (the unique indexes do
  the work) and quick (one insert per fixture, not one per row). ③ **Only inserts.** A corrected
  name in a fixture never reaches production by itself; the README says so, and a correction is a
  tiny targeted migration or Beth's own edit in the app. ④ **The deploy window:** this item's
  migration loosens nullability, adds two columns, one Kreinik line and eight marks, none of which
  the outgoing code can notice; it must write **no** null row. ⑤ **Renames.** The loader matches brands and lines by name, and F-16b lets Beth
  rename either; a renamed brand or line makes the loader skip that fixture from then on (logged,
  harmless to what is already loaded) until the fixture is renamed to match in a data PR. Say so in
  the README; a stable key on lines and brands is the upgrade if it ever bites, not something to
  build now. ⑥ The picker's search matches code and name across every brand, so "002" will return
  one row per Kreinik line once C-1b lands — the label is what tells them apart; a unit test on the
  picker proves the line is in the rendered text. ⑦ Kreinik's brand and three lines are F-16a's rows;
  this item must not rename them, and "Size not listed" is the one line it adds (D-51 ②). ⑧ `SupplyBrand.name` is unique case-sensitively, so
  "Kreinik" and "kreinik" can both exist — hence "exactly one match" above. ⑨ **Size:** if the
  size check fires, the seam is the line-in-the-label — ungated UI that can follow as **C-1a**
  before C-1b. Say so at the top of the session. ⑩ Every write here is deploy-time, outside the
  app's cache — no `revalidateTag` applies; the deployment is new. ⑪ **The mark is the migration's
  to write, never the loader's** (the Stage C note above). ⑬ **The loader cannot reach the throwaway Postgres as written:**
  `PrismaNeon` speaks WebSocket to Neon. So the loader takes its `PrismaClient` as an argument, and
  the rehearsal builds one on `@prisma/adapter-pg`, a pinned dev dependency (hard rule 8: check it
  against Prisma 7.10.1 in `node_modules/`), while the deploy step and `seed.ts` keep `PrismaNeon`.
  ⑫ `check:migrations` cannot see the data
  steps: a marked row or the new line is invisible to it, so the rehearsal's second pass is what
  proves them. The columns are safe for the outgoing code, which never names them.
- **Done-when:** Beth's gate-list ruling recorded; then test-first, clause by clause: every fixture
  is parsed before any write; the loader adds only missing rows, a second run adds none, resolves
  before it writes, and skips with a logged reason — never throws — on a bad file, a missing,
  mistyped or doubly-matched brand, and a missing line; `seed.ts` and the deploy step run one
  loader, and DMC's fixture round-trips through it; the four nullable columns, `Bead.line` and the mark's two columns exist, the rehearsal shows the eight marks and the "Size not listed" line,
  a no-colour row saved through the edit form stays no-colour,
  and every reader handles null (the swatch's empty state, the "Unclassified" filter, the sorter);
  the sorter's new order is pinned and DMC's is unchanged; the line shows in a thread's label and a
  bead's label on every surface listed, and DMC's labels are unchanged; the two stale texts are
  gone; the fixtures README exists; the rehearsal counts and the preview build's loader line are in
  the PR; Beth has seen the preview (the supplies pages unchanged; the swatch's empty state and the
  sorter's order on a throwaway row); gate green; stops at `built, awaiting review`; fresh
  `/review C-1`.

### C-1a The natural sort and the two stale texts — **ungated; UI-touching; preview before merge** (split from C-1 by D-53, 2026-12-03; the line in the label split off as C-1e at the size check, 2026-12-11)

- **Objective:** suffixed codes (002HL, 002V) sort among the numbers instead of after them, and the
  two texts that still treat Kreinik as something other than a thread with lines are gone. Lands
  after `/review C-1` merges and before C-1e, C-1m and C-1b, whose suffixed codes need the sorter.
- **Scope, exactly as C-1's brief wrote it:** C-1's two scope bullets **"The sorter."** and **"The
  two stale texts"**, and the sorter's tests from C-1's test list. **Not** the line in the label,
  which is C-1e.
- **Cited specs:** as C-1. `.claude/rules/ui-design-reference.md`: a text change on existing
  surfaces, not a new screen.
- **Found while building (2026-12-11):** ① C-1's bullet says the sorter "is shared by `getThreads`
  and the catalogue views". It was not: the Supplies table (`supply-table-view.tsx`) had a sort of
  its own that stripped every non-digit from a code, so 002, 002HL and 002V tied. It now calls
  `naturalSortByCode`, for every column. ② The specialty dialog's code box read "e.g. 002HL
  (optional)", a Kreinik code and stale the same way as the name beside it; both went on Beth's
  word (D-99: no example, since no source says what she records as a specialty item).
- **Done-when:** test-first, the sorter's new order is pinned and DMC's is unchanged (334 before
  500 before 3761; Blanc and Ecru last); the two stale texts are gone; Beth has seen the preview
  (the sorter's order on a throwaway row; DMC's supplies pages unchanged); gate green; merges on
  her word.

### C-1e The line in the label — **ungated; UI-touching; preview before merge** (split from C-1a at its size check, 2026-12-11)

- **Objective:** a thread of a several-line brand shows its line wherever it is named, and a bead
  shows its `Bead.line`. Lands after C-1a and before C-1m and C-1b: C-1b's lines are told apart only
  by the label (C-1 trap ⑥).
- **Why it was split off:** the label reaches seven surfaces through about seventeen source files
  and their tests, a session of its own beside the sorter and the texts (protocol §2's size check;
  nothing was dropped, and neither piece is gated).
- **Scope, exactly as C-1's brief wrote it:** C-1's scope bullet **"The line in the label"** and its
  tests from C-1's test list (the label on each surface with a fixture thread of a two-line brand
  and a fixture bead with a line). C-1 trap ⑥ applies (the picker's search returns one "002" per
  Kreinik line, so a unit test proves the line is in the rendered text). **Not** the stats page
  (backlog row "The thread line on the stats page").
- **Cited specs:** as C-1, plus C-1's schema as merged (`Bead.line`, nullable colours) and the
  notes entry "The thread line as F-16a built it". `.claude/rules/ui-design-reference.md`: a text
  change on existing surfaces, not a new screen.
- **Where a thread is named today, mapped 2026-12-11 (line numbers will move):** the Supplies page
  — `supply-catalog.tsx` (the BRAND column's accessors and the delete labels, about lines 95–162
  and 423–429), `supply-table-view.tsx` (the phone card, about line 205), `supply-grid-view.tsx`
  (line 42), `supply-form-modal.tsx`; the pickers and the project tab — `portal-autocomplete.tsx`
  (127), `supply-table-add-row.tsx` (168), `supply-table-data-row.tsx` (50), all reading
  `brandName` from `SupplyRow` and `SupplySearchResult` in `supply-table/types.ts`, which are
  filled by `project-detail/supplies-tab.tsx`, `chart-merged-form.tsx`, the search and the add in
  `server-action-adapter.ts`, `local-state-adapter.ts` and `creation-flow-adapter.ts`; the shopping
  list — `getShoppingCartData` (`shopping-cart-actions.ts`) and its types, shown by
  `project-accordion.tsx` (378), `supply-overview.tsx` (272, and its search at 78) and
  `shopping-list-tab.tsx` (42–72); and `use-chart-form.ts` (287), which names a thread in a
  message.
- **Traps:** ① **`line` on a supply row is not the line's name.** `SupplyRow.line` is the skein
  calculator's view (`skeinLineOf`): length, structure and cut. The name needs its own field,
  filled from `thread.line.name` or `bead.line`. ② **"More than one line" can be read off the name.**
  A one-line brand's line is named `""` and never shown (the schema's own comment on `ThreadLine`),
  so "show the line when its name is not blank" needs no count of a brand's lines. Check it against
  what F-16b's form will allow before relying on it. ③ **A draft saved before this deploy has no
  line name** (`use-draft-persistence.ts` checks each saved row's shape): a restored row must still
  load, the same care as C-1n trap ③ (C-1m trap ④ when this was written). ④ **C-1m touches these same surfaces** (its trap ⑥; since the split of 2026-12-12 they are C-1n's) and
  carries two more fields down the same path; build this first. ⑤ **Nothing shows on the preview
  unless a several-line thread exists there:** Kreinik's lines exist (F-16a) but its colours arrive
  with C-1b, so the preview note asks Beth for DMC unchanged, and for the line itself only if a
  Kreinik thread she entered by hand is there.
- **Found while building (2026-12-11):** ① Trap ② holds: a line is shown when its name is not
  blank (`src/lib/utils/supply-label.ts`). F-16b's form can rename lines, which bends that rule, so
  its brief now carries the point as trap ⑥. ② The two pickers built their search results each in
  their own copy; both now call `supply-table/search-results.ts`, so the next field (C-1m's two)
  reaches both at once. ③ The thread form's summary drops the line when Beth moves a thread to
  another brand, since the save gives it that brand's line. ④ The project tab's A–Z order now uses
  the shared sorter (maintenance ledger, 2026-12-11, routed here). ⑤ The line could not be seen at
  phone width with no several-line thread on the preview; C-1b's trap ⑥ checks it.
- **Done-when:** test-first, the line shows in a thread's label and a bead's label on every surface
  C-1 listed, and DMC's labels are unchanged; a draft saved without a line name still restores;
  Beth has seen the preview (DMC's supplies pages, a project's supplies and the shopping list
  unchanged); gate green; merges on her word.

### C-1m The discontinued mark on the Supplies page — **ungated (one screen, one form, one schema); UI-touching; preview before merge** (the project tab, the pickers and the shopping list split off as C-1n at the size check, 2026-12-12)

- **Objective:** a discontinued thread says so on the Supplies page, with what to use instead, and
  Beth can mark or unmark any thread herself (D-43 ④, D-51 ①). Threads only.
- **Why it was split:** as briefed, the mark reached the same ~50 files C-1e did, plus a form and its
  save, more than one clean session (protocol §2's size check). Nothing was dropped and neither piece
  is gated: this piece holds the form, the save and the Supplies page, and **C-1n** carries the two
  fields down to the project tab, the pickers and the shopping list.
- **Cited specs:** D-43 ④, D-45, D-51 · C-1's two columns · `.claude/rules/ui-design-reference.md`:
  **no canon**, and DesignOS `supply-tracking-and-shopping` (`SupplyCatalog`, `ProjectSuppliesTab`)
  and `dashboards-and-views` (`ShoppingCart`) show these surfaces with no such mark. So this is a
  small mark on existing surfaces, on the same footing as C-1's no-colour swatch: Beth chose its
  shape from the mock in D-51 ①, her preview word approves it, and it is a DS-5 input · `form-patterns.md`
  (`optionalText`) · `component-implementation.md` (semantic tokens, no raw colour scales).
- **Scope:**
  - **One component,** `src/components/features/supplies/discontinued-mark.tsx`, a Server Component:
    the word "Discontinued" in an outline `Badge`, and under the colour's name `substituteNote`
    in `text-muted-foreground`, exactly as stored. The word carries the meaning, never colour alone.
  - **Word and note:** Supplies' list view (`supply-table-view.tsx`). **Word only:** the small cards
    in `supply-grid-view.tsx`. **Not** the stats page, which is gated (the same call as C-1's line
    label).
  - **The form:** a "Discontinued" tick box and a substitute note box on the thread form in
    `supply-form-modal.tsx`. Beads and specialty items get neither.
  - **The data path:** `supply-catalog.tsx` (`getGridItems`, `getTableItems`, and `handleEdit`, whose
    `initialData` decides what the form saves). `threadSchema` gains `discontinued` and
    `substituteNote` (`optionalText`, 300 characters, which Kreinik's longest note fits), and
    `createThread` and `updateThread` write them.
- **Traps:** ② A note shows only beside the mark, so unticking hides it without deleting it, and
  ticking again brings it back. ③ **Long notes wrap.** Kreinik's note for 4006 runs to about 130
  characters and must wrap inside the row at phone width, never widen a table. Check on the preview
  with a throwaway note. ⑤ `updateThread` revalidates `/charts` and `/shopping` only when a need
  changed, and a tick changes no need, so those pages could keep showing the old mark. Revalidate
  both when the mark or the note changes. Its `revalidateTag('stats')` test stands, and this adds no
  new mutation.
- **Found while building (2026-12-12):** ① **Left out, the two fields keep what is saved.** The brief
  named `optionalText`, whose default is null, so a caller that sends neither (the chart form's quick
  add calls `createThread`) would wipe a note on an update. The schema uses
  `optionalTextKeptWhenLeftOut`, `optionalText`'s rule with `undefined` kept (beside
  `optionalChoiceKeptWhenLeftOut` in `fields.ts`), and `discontinued` is `z.boolean().optional()`; a
  new thread takes the column's default, unmarked. ② The form's `ThreadInitialData` requires both
  fields, so an edit always sends the saved mark back. ③ The note box shows only while the box is
  ticked, and its text is kept while unticked (trap ②). ④ **The Add Thread form kept the last thread's values** between
  opens (it was never remounted), so a new thread would have inherited the last one's tick; it now
  opens blank each time. ⑤ The grid card's edit button names the card for a screen reader, which
  replaces the text inside it, so its name now ends ", discontinued" (layer-1 review).
- **Done-when:** test-first: the word and the note show in the list view and the word alone on the
  grid card; a thread with no mark looks exactly as it does today; the form ticks and unticks the
  mark and saves the note; an edit that leaves the mark alone keeps it; ticking a no-colour thread
  leaves it no-colour; a bead and a specialty item are unchanged; a tick or a changed note refreshes
  `/charts` and `/shopping`; the mark and the note are logged as a DS-5 input in `backlog.md`, beside
  C-1's swatch state; **Beth saw 3887 marked with "Usual swap: 3837 or 208" on the Supplies page, and
  ticked and unticked a colour** on the preview; gate green; merges on her word.

### C-1n The discontinued mark on a project, in the pickers and on the shopping list — **ungated (screens); UI-touching; preview before merge** (split from C-1m at its size check, 2026-12-12)

- **Objective:** the mark C-1m built shows wherever else Beth meets a thread: a project's Supplies
  tab, the pickers and the shopping list (D-43 ④, D-51 ①). Threads only.
- **Cited specs:** as C-1m, plus C-1m's `DiscontinuedMark` and form as merged.
- **Scope, exactly as C-1m's brief wrote it:**
  - **Word and note:** a project's Supplies tab (`supply-table/supply-table-data-row.tsx`), the
    pickers (`portal-autocomplete.tsx`, which serves the project tab and the chart form, and
    `supply-table-add-row.tsx`) and the shopping list (`project-accordion.tsx`, `supply-overview.tsx`,
    `shopping-list-tab.tsx`). All are client components, so `DiscontinuedMark` (a `Badge`, which
    uses Base UI's `useRender`) renders in them as it does on the Supplies page.
  - **The data path:** none of those screens reads a thread directly, so the two fields are carried
    by hand through `SupplyRow` and `SupplySearchResult` in `supply-table/types.ts` and everything
    that fills them (`project-detail/supplies-tab.tsx`, `chart-merged-form.tsx`, both the search and
    the add in `server-action-adapter.ts`, `local-state-adapter.ts`, `creation-flow-adapter.ts`; both
    pickers' searches build their results in `supply-table/search-results.ts` since C-1e); and
    `getShoppingCartData` with its types. C-1e's diff (PR #223) walked `lineName` down this same path.
- **Traps:** ① **The mark changes nothing else.** A discontinued thread still counts in Need, in
  kitting and on the shopping list; it is a warning, not a removal. ② **Long notes wrap.**
  `supply-table-data-row.tsx` truncates the name, so the note needs its own markup; check at phone
  width on the preview with a throwaway note (C-1m trap ③). ③ The picker and the project tab read the
  mark from the thread they hold; a chart draft saved in the browser before this deploy carries no
  mark (`use-draft-persistence.ts` checks each saved row's shape, as C-1e's trap ③ found for the line
  name), so a restored row must still load, unmarked until the thread is read again. ④ **Which
  pages a tick refreshes.** C-1m's `updateThread` calls `revalidatePath("/charts")` and
  `revalidatePath("/shopping")` when the mark or the note changes, the same calls its need refresh
  already made. `revalidatePath("/charts")` names the list page, not `/charts/[id]`, where a
  project's tab shows the mark (C-1m's layer-1 review). Check whether the project page is rendered
  per request; if a stale mark can show there, widen the call (`revalidatePath("/charts/[id]",
"page")`, checked against Next.js 16 in `node_modules/`, hard rule 8), test-first.
- **Found while building (2026-12-12):** ① **Trap ④ needs no change.** The build's route table
  marks `/charts/[id]` and `/shopping` dynamic (ƒ, rendered on demand: both read the signed-in
  session), there is no `cacheComponents`, and Next.js 16's client cache keeps a dynamic page for
  0 seconds (`staleTimes.dynamic`, `config-shared.js`), so each visit reads the thread afresh.
  ② **The two fields are optional** on `SupplyRow`, `SupplySearchResult` and `ShoppingSupplyNeed`:
  absent reads as unmarked, which is what a bead, a specialty item and an old draft are, and it
  spares every test fixture an edit. A restored draft row is checked (`discontinued === true`, a
  string note) like its line name, on a thread row only. A draft keeps the mark it was saved
  with, as it keeps the line name: a mark changed since shows once the chart is saved and its
  project tab reads the thread. Optional fields also mean `tsc` cannot catch a fill site that
  forgets them; each fill site has its own test instead (layer-1 review). ③ **One shared line,
  `DiscontinuedLine`,** beside `DiscontinuedMark`: the word and the note on their own wrapping line
  under a name that truncates, the shape C-1m's phone card already used. A newly created thread is
  unmarked, so the create paths carry nothing. ④ **Layer-1 review:** a colour already added in the
  picker shows neither its name nor its mark; a bought item on the shopping list dims its mark with
  its name; the test-only `LocalStateAdapter` carries the mark too.
- **Done-when:** test-first: the word and the note show on each surface listed; a thread with no mark
  looks exactly as it does today; a colour picked in either picker carries its mark into the new row;
  a tick shows on the project tab and the shopping list; a draft saved without the mark still
  restores; a bead and a specialty item are unchanged; Need, kitting and the shopping list treat a
  marked thread as they did before; **Beth saw 3887 marked with "Usual swap: 3837 or 208" on one of
  its two projects and on the shopping list** on the preview; gate green; merges on her word.

### C-1c Corrections come from the list: the mark and the loader (split 2026-12-12; the screens are C-1f) — **gated (`prisma/catalogues/`, `prisma/schema.prisma`, `prisma/migrations/`); preview, then `/review C-1c`; runs before C-1b (D-85)**

_**Split at the size check, 2026-12-12 (D-64, D-91 ②):** this piece is the database side: trap ①'s
mark, scope ②–④ and the README. Scope ① (the lock in `updateThread` and on screen) and ⑤ (the two
dialogs) are **C-1f**, ungated and UI-touching, built on this piece once merged. **Trap ① answered
(D-101):** a stored `fromCatalogue` on `Thread` and `Bead`, set by the loader. **Trap ② answered
(D-101):** case and spaces ignored, leading zeros count._

- **Objective (D-85, Beth, 2026-12-06: "List is the truth (Recommended)"; A-2a's A2-4):** a
  catalogue colour's code and brand come from its fixture. Today the loader decides "missing" by the
  exact pair of line and code (`createMany … skipDuplicates`, `prisma/catalogues/load-catalogues.ts:160`)
  while `updateThread` (`supply-actions.ts:152-178`) lets Beth change a colour's code or brand, so
  the next deploy re-adds the original beside her corrected row; and a colour she entered by hand
  with a near-identical code becomes a silent second row when C-1b, C-2 and C-3 load. D-54 ruled on
  deletes only.
- **Scope (D-85):** ① code and brand are read-only on a catalogue row, refused by the server and not
  offered on screen; a hand-entered colour stays editable · ② a fixture correction moves the
  existing row rather than adding a second · ③ the loader's match ignores only the differences trap
  ② clears · ④ **DMC's two known faults** (ledger row 2026-11-02, `dmc-threads.json`) are
  the first corrections, two separate ones: 868 (which never existed) removed if no project line
  uses it, and 967 (missing) added and matched to Beth's hand-entered row; each on her word. 868 is
  not a mistyped 967, so nothing moves one onto the other · ⑤ the two delete dialogs that say the
  wrong thing (A2-4): deleting a catalogue thread removes every project line that used it
  (`ProjectThread.thread` cascades, `schema.prisma:276`) while the dialog says only "from your supply
  catalog", and since D-54 the colour returns at the next deploy while the project lines do not; and
  the brand dialog promises "N supply item(s) from this brand will also be deleted"
  (`designers/delete-confirmation-dialog.tsx:55`) where the database refuses the delete and the toast
  says only "Failed to delete brand".
- **Cited specs:** drift D-85, D-54, D-52, D-51 ③ · A2-4 · C-1's brief (the loader) ·
  `prisma/fixtures/README.md` (`:53` tells the reader a fix is "Beth's own edit in the app") · the
  ledger row of 2026-11-02 · `.claude/rules/testing-requirements.md` (stats invalidation).
- **Traps:** ① **The first question is answered from the code, not assumed** (D-85): how a
  catalogue row is told apart from a hand-entered one. If the schema holds no reliable mark, stop: a
  new field is a schema change and a migration, and its shape goes to Beth. ② **What the match may
  ignore is a fact about real codes, never a guess.** The candidates are case, leading zeros and
  inner spaces. Each is adopted only after every fixture (DMC's today, and the Kreinik chart C-1b
  reads) is searched for two real codes it would merge. Kreinik's codes keep their zeros and letters
  (`002`, `002HL`, `001J`, THR-015), so a rule that drops zeros or folds a letter may join two
  colours. A collision is a stop-and-ask, with the pair named. ③ **Never delete a row that has
  project lines.** 868 is on none of Beth's projects; 967 is on three of her project lines as a
  hand-added row, so loading 967 must match that row, not add a second (row 2026-11-02). ④ **The lock
  is a server rule first**, with a plain message; the read-only box is the second half. ⑤ The
  dialogs' wording is Beth's, on the preview; the brand dialog says plainly what blocks the delete,
  rather than promising one. ⑥ `updateThread`'s reset of needs when a code or brand changes stays for
  hand-entered colours, with its `revalidateTag("stats")` test. ⑦ This item writes data at deploy:
  before its preview build Beth resets `preview` from production (shown the dialog first), and the
  loader's lines go in the PR.
- **Gate changes:** none. **Review-gated paths touched:** `prisma/catalogues/`; `prisma/schema.prisma`
  and `prisma/migrations/` only if trap ① needs a field.
- **Done-when (this piece):** test-first: the loader marks every row a fixture names · a fixture correction run twice on
  the throwaway Postgres leaves one row, moved · each difference the match ignores has a test from a
  real code, and the README records which candidates were rejected and why · 868 and 967 as Beth
  ruled, with 967 matched to her existing row · the README says a correction is made in the list ·
  the ledger row of 2026-11-02 Resolved · gate green; the preview build's loader lines in the PR;
  status `built, awaiting review`; `/review C-1c` merges.

### C-1f The list's colours on screen: code and brand locked, two delete dialogs that tell the truth (split from C-1c, 2026-12-12) — **ungated; UI-touching; preview before merge; runs after C-1c merges, before C-1b**

- **Objective (D-85 ① and ⑤, A2-4):** the screen half of C-1c. A colour the loader has marked
  `fromCatalogue` (C-1c, D-101) keeps the code and brand its list gives: the server refuses a change
  to either, and the edit form shows them read-only. A colour Beth entered herself stays editable.
  The two delete dialogs say what actually happens.
- **Cited specs:** drift D-85, D-101, D-54 · A2-4 · C-1c's brief (the scope numbering is its) ·
  `prisma/fixtures/README.md` ("The loader's rules") · `.claude/rules/testing-requirements.md`
  (stats invalidation).
- **Scope:** ① `updateThread` (`supply-actions.ts`) refuses, with a plain message, a change of code
  or brand on a marked thread, and the thread edit form shows both read-only on one, with a line
  saying the list sets them; `updateBead` and its form the same for a marked bead · ⑤ deleting a
  catalogue thread says that every project line using it goes too (`ProjectThread.thread`
  cascades) and, for a marked colour, that it returns from the list at the next deploy without
  those project lines (D-54); the brand dialog
  (`designers/delete-confirmation-dialog.tsx:55`) stops promising "N supply item(s) from this brand
  will also be deleted", where the database refuses the delete and the toast says only "Failed to
  delete brand", and says plainly what blocks it.
- **Traps:** ① **The lock is a server rule first** (C-1c trap ④); the read-only box is the second
  half. Compare against the stored row, so a save that resends the same code and brand still
  passes. ② `updateThread`'s reset of needs when a code or brand changes stays for hand-entered
  colours, with its `revalidateTag("stats")` test (C-1c trap ⑥). ③ The dialogs' wording is Beth's,
  on the preview (C-1c trap ⑤). ④ Hard rule 4: the edit form and the dialogs exist; this changes
  fields' state and words, not layout. If the read-only state needs more than the form's existing
  disabled style, that is a design-track input.
- **Gate changes:** none. **Review-gated paths touched:** none.
- **Done-when:** test-first: changing a marked colour's code or brand is refused by the server and
  not offered on screen, while a hand-entered colour's still saves, for a thread and a bead · both
  dialogs say what happens · gate green; Beth has seen the preview and given her word; merged;
  status `built`.

### C-1b The Kreinik catalogue — **ungated (data and tests); UI-touching; preview before merge**

- **Objective:** Kreinik's colours are in the three lines F-16a creates — Blending Filament, Very
  Fine #4 Braid and Fine #8 Braid (D-43 ①, corrected ⑥) — exactly the colours the chart says come
  in each size, so a Kreinik thread in any of them is a search-and-select with its line in the
  label. Its discontinued colours load too, marked, with Kreinik's substitute where it names one
  (D-43 ④, D-51 ②). Ribbon waits for F-16b, where its line can first be added.
- **Cited specs:** D-42 ①–③ · D-43 · D-51 · the sources table (Kreinik) and the paragraph below it
  · THR-012 (the line names, those exact strings), THR-014 (one number, one colour across sizes),
  THR-015 (a finish letter is part of the code) · F-16a (the lines exist) · C-1's loader, README and
  "Size not listed" line · C-1m and C-1n (the mark).
- **Scope:** `prisma/fixtures/kreinik-threads.json`, built by a committed script from the official
  chart: **for "Blending Filament", "Very Fine #4 Braid" and "Fine #8 Braid", every colour whose
  row in the page-2 matrix has a star in that size's column** (BF, #4, #8) — from the main matrix
  (Basic, HL, V, F and L colours) and from the Japan matrix, whose braid columns put Japan colours
  into the braids too. Names come
  from page 1 (names split across lines in the PDF, e.g. "Mid-night", are rejoined and
  spot-checked against the rendered page). **Discontinued colours (D-51 ②):** a colour with stars on an archived
  copy goes into the lines its newest starring copy gives: 026L, 027L and 029L into all three, and
  9132 into Blending Filament and Fine #8 Braid (the 2021 copy). The other **32** of the 36 go once
  each into **"Size not listed"**. All 36 carry `discontinued: true`. **033L and 042L**, which left
  the matrix with no table entry, go into the three lines the archived copies star, marked, with the
  note "No longer on Kreinik's chart (gone since 2022); Kreinik names no substitute" (D-51, the session's call). The
  script lists every BF, #4 or #8 colour on the 2022 copy that today's chart neither stars nor
  tables, and stops if it finds any beyond those two. **051F–055F** stay in the
  lines the matrix stars for them, marked, with the note "Temporarily discontinued (Kreinik, May
  2026). Kreinik hopes to bring it back." `substituteNote` follows one rule from the table:
  `= <code name>` becomes "Kreinik suggests <code name>", `= NM` becomes "Kreinik: no close match",
  and `= NM (…)` becomes "Kreinik: no close match (…)", all as printed. 9132 has no table entry, so
  it has no note. Cords, Micro Ice Chenille and Petite Facets stay out, with no line to hold them.
  No hex, no family (D-42 ③). The README records the rule, both retrieval dates, the archived copy's
  URL, the 36 colours, and the F colours' notice. Fixture tests
  (`src/__tests__/fixtures/`): shape; no duplicate code within a line; the same code allowed across
  lines; a count floor per line; exactly 32 rows in "Size not listed"; 026L, 027L, 029L, 033L and 042L in the
  three lines and not in "Size not listed"; 9132 in Blending Filament and Fine #8 Braid only; 3540 Bolero Black with "Kreinik suggests 005 Black", 664
  Magenta Blue with "Kreinik: no close match", 9300 Orchid with its bracket whole, 9132 Lemon Grass
  marked with no note, 052F marked as temporary; no code ending in `C` anywhere; spot entries read
  off the chart — 001 Silver in all three lines
  (the matrix stars all nine sizes), 556 Fly By Night and 5765 in exactly those of the three lines
  the matrix stars for them, 002HL Gold Hi Lustre, 001L Solar Silver, 001J Silver wherever the
  Japan matrix stars BF, #4 or #8 — numbers and names as the chart prints them. **This item writes data at deploy**, so
  before its preview build: ask Beth to reset the Neon `preview` branch from production (show her
  the dialog first); the preview build's loader line — `Kreinik: <n> added` per line, all four —
  goes in the PR.
- **Traps:** ① **The matrix's columns are positions, not text.** Plain text extraction of page 2
  yields each row as a code followed by its stars with the column lost (001 shows nine stars, 556
  four — but not which four). The script must read word coordinates (`pdfplumber` or equivalent)
  and map each star to its column by x-position, then the rendered page 2 is checked by eye for the
  spot rows above. A row whose star count disagrees with its mapped columns fails the script. ② The
  fixture's line strings are the `/stitch-fact` strings verbatim — a mismatch makes the loader skip
  the whole fixture, which the preview log shows and which is a stop before merge. ③ Codes are
  **strings**: "002" keeps its zeros, "002HL" keeps its letters. ④ The chart is an image-heavy PDF:
  the script extracts text and positions, never pixels (D-42 ③ — no colours are read off swatches).
  ⑤ `/supplies` loads the whole catalogue (P9b): check the preview's load with the new rows and say
  what you saw. ⑥ Hard rule 4 is already satisfied by C-1 — nothing visual is new here; if the
  preview shows the label needs more than C-1 built, that is a design-track input, not a fix in
  this item. This is the first preview with a several-line thread on it (C-1e built the label
  unseen): look at a project's Supplies tab at phone width, where the brand and line stay on one
  line (`whitespace-nowrap` in `supply-table-data-row.tsx`) and could widen the table. ⑦ **The substitutions table is two columns packed against other matrices.** Plain text
  runs them together, so read it by word position (bullets near x=894 and x=1053 of 1224), rejoin
  wrapped entries ("with- out" becomes "without"), and fail the script unless it reads 52 entries
  and keeps 35. The left column ends at 271 Plum: the "Bead-like yarn" text under it is the Facets
  section's, never part of a note. ⑧ **The archived chart:** `https://web.archive.org/web/20221010095836id_/https://www.kreinik.com/PDF/Metallic_Color_Reference_Chart.pdf`
  (`id_` serves the original bytes). The 2021-02-03 capture is the other complete copy; the 2025
  capture is today's file gzipped, and the 2020 and 2022-09 captures are cut short. Read the five
  rows and 9132's by eye on both copies. 9132 already differs (2021 stars it, 2022 prints
  "discontinued"), which D-51 settles: the stars win. Any other disagreement is a stop-and-ask.
  ⑨ **One code in three lines ties in the sort** (found at C-1a, 2026-12-11): `getThreads` orders by
  code alone, so the three "002" rows come back in whatever order the database gives them, and it
  can differ from one load to the next. Give the tie a fixed order, and show Beth that order on the
  preview: which line comes first is her eye's to judge, as the suffixes were.
- **Runs after C-1c** (D-85, Beth: "List is the truth (Recommended)"): C-1c makes the loader match
  near-identical codes rather than add a silent second row, where its rule covers the difference
  (D-101: case and spaces only; leading zeros count, so a hand-typed `2` is not Kreinik's `002`). Read the `n added` lines against her hand-entered
  Kreinik rows: an add that should have been a match is a stop before merge.
- **Also carries (D-89):** ledger row 2026-12-03 (`supply-catalog.tsx`, the Color Family column): a
  thread with no colour family shows a blank cell while the colour filter calls it "Unclassified".
  Kreinik's colours are the first such rows (no family, D-42 ③), so print "Unclassified" in the
  cell, test-first, and Beth sees it on this preview; the row Resolved. `supply-catalog.tsx` is not
  review-gated, so the header stands.
- **Done-when:** test-first: the fixture passes its tests and holds, under each of the three lines,
  every colour the chart marks for that size and no other, plus the colours the archived copies
  size; "Size not listed" holds the other 32 once each; every discontinued colour is marked, with
  the note its rule gives; the loader on
  the throwaway Postgres adds them and a second run adds none; the preview build loaded them into
  the reset `preview` branch; **Beth named five Kreinik threads she owns in those three sizes
  (number, name, size) and found each under the right line on the preview**, and searched 3540,
  found it once under "Size not listed" with its mark and substitute; gate green; merges on her
  word.

### C-1d DMC's discontinued colours — **ungated (data and tests); UI-touching; preview before merge**

- **Objective:** the sixteen colours DMC sold in 2013 as 3880–3895 are in the app under DMC, marked,
  each with its usual swap, so a chart that calls for one is a search-and-select (D-43 ④, D-45,
  D-51 ④).
- **Cited specs:** D-42 ③ · D-43 · D-45 · D-51 · the sources table (DMC) · C-1's loader and README ·
  C-1m and C-1n (the mark).
- **Scope:** sixteen rows added to `prisma/fixtures/dmc-threads.json`, each with `hexColor: null` and
  `colorFamily: null` written out (D-42 ③; the fixture test's `toHaveProperty` needs the keys present)
  and `discontinued: true`. Where the two replacement lists differ, the note gives the newer first
  (D-51 ⑤).

  | code | name (the 2013 review's)    | note                     |
  | ---- | --------------------------- | ------------------------ |
  | 3880 | Medium Very Dark Shell Pink | Usual swap: 3722 or 223  |
  | 3881 | Pale Avocado Green          | Usual swap: 3364 or 164  |
  | 3882 | Medium Light Cocoa          | Usual swap: 801 or 839   |
  | 3883 | Medium Light Copper         | Usual swap: 722          |
  | 3884 | Medium Light Pewter         | Usual swap: 4 or 535     |
  | 3885 | Medium Very Dark Blue       | Usual swap: 312          |
  | 3886 | Very Dark Plum              | Usual swap: 35 or 3685   |
  | 3887 | Very Dark Lavender          | Usual swap: 3837 or 208  |
  | 3888 | Medium Dark Antique Violet  | Usual swap: 3041 or 3740 |
  | 3889 | Medium Light Lemon          | Usual swap: 445          |
  | 3890 | Light Bright Turquoise      | Usual swap: 3846 or 3766 |
  | 3891 | Dark Bright Turquoise       | Usual swap: 3844 or 995  |
  | 3892 | Medium Light Orange Spice   | Usual swap: 970 or 740   |
  | 3893 | Very Light Mocha Beige      | Usual swap: 543          |
  | 3894 | Very Light Parrot Green     | Usual swap: 907          |
  | 3895 | Medium Dark Beaver Gray     | Usual swap: 648 or 646   |

  **3887 is Beth's name, not the review's** ("Ultra Very Dark Lavender"), so a fresh database matches
  production, where the loader finds her row present and leaves it alone. **3890 and 3891** are
  unnamed in the review, so theirs are Lord Libidan's. The README records the sources, the retrieval
  date, that neither replacement list can be checked with DMC, that the newer list writes 4 as "04",
  that the names disagree between sources, and the provenance tag `[from a cited source …, not confirmed by Beth]`. Fixture tests:
  the sixteen codes present and marked; 511 rows in all; every code a note names is a row in the
  fixture. **This item writes data at
  deploy**, so before its preview build ask Beth to reset the Neon `preview` branch from production
  (show her the dialog first). The preview build's loader line, `DMC: 15 added, 496 already present`,
  goes in the PR.

- **Traps:** ① **The build re-fetches the sources.** If either list now disagrees with the table
  above, that is a stop-and-ask. ② These fifteen rows are the first DMC colours
  with no swatch and no family, so they show C-1's empty swatch and sit under "Unclassified".
  ③ 3887 kept the grey stand-in swatch quick-add gave it (#79796e). Beth ruled it a leftover to clear
  (`/tweak`, 2026-12-12: "Leftover — clear it"), her own edit in the app, not this item's: on the
  preview, 3887 shows the empty swatch if she has cleared it and the grey if not. ④ `/supplies` loads the whole catalogue (P9b): check the preview's load and say what you
  saw.
- **Done-when:** test-first: the fixture passes its tests; on a fresh throwaway Postgres the loader
  adds all 511 and a second run adds none; the reset `preview` shows `DMC: 15 added, 496 already
present`, and Beth's 3887 is unchanged; **Beth searched three of these numbers on the preview and
  found each with its mark and swap**; gate green; merges on her word.

### C-1g Beth's own 3884 joins DMC's — **gated (`prisma/migrations/`); preview, then `/review C-1g`** (from C-1d's preview, 2026-12-13, D-103)

- **Objective:** one 3884 Medium Light Pewter in the app, DMC's from the list, carrying every
  project line Beth's hand-entered 3884 had.
- **Cited specs:** D-103 · D-45 and migration `20261031120000_thread_lines` step 5 (3887's move,
  the pattern) · D-85 and `prisma/fixtures/README.md`, "The loader's rules" · D-42 ③ · C-1f's
  delete dialog.
- **Where things stand once C-1d merges:** production holds DMC's 3884 (marked from the list,
  discontinued, "Usual swap: 4 or 535", no swatch) and Beth's own 3884 under "Custom (Thread)"
  (name "Medium Light Pewter", grey swatch, entered by her after 2026-10-31, on how many projects
  unknown). The loader matches codes within one line only, so it could not see hers.
- **Scope:** a migration, wrapped in `BEGIN;` … `COMMIT;`, that moves each `ProjectThread` from the
  Custom 3884 to DMC's 3884 (keeping its stitch count, need and every other column), then deletes
  the Custom row. Guarded as step 5 was: exactly one DMC thread brand with its `""` line, exactly
  one Custom 3884 and one DMC 3884, otherwise it changes nothing. DMC's row keeps its empty swatch
  (D-42 ③: the grey was quick-add's stand-in, as 3887's was). Only 3884: Beth ruled on that colour
  alone.
- **Traps:** ① `ProjectThread` is unique on `(projectId, threadId)`: a project holding **both**
  3884s cannot simply be repointed. If the preview shows one, that is a stop-and-ask (add the two
  lines' figures, or keep one). ② **Read the data first:** open by asking Beth to reset `preview`
  from production, then read it read-only. Auto mode has refused the `.env` script before, so ask
  Beth before running it (memory). Count the Custom 3884's project lines, and list every other
  "Custom (Thread)" colour whose code DMC's list holds. Any such colour is a stop-and-ask, never
  swept in. ③ Deleting the Custom row cascades its `ProjectThread`s, so the move must come first,
  in the same transaction. ④ A migration that can fail on data gets `preview` reset first
  (protocol §2 step 5), which ② already does.
- **Done-when:** test-first where any TypeScript changes; `check:migrations` green; rehearsed on the
  embedded Postgres with a Custom 3884 on two projects and a DMC 3884 (both lines moved, the Custom
  row gone, a second run changes nothing, a database without the Custom row unchanged); the reset
  `preview` shows one 3884, under DMC, on the same projects as before; **Beth saw it on the
  preview**; gate green; merged by a fresh `/review C-1g`.

### C-1h DMC's variegated and Color Variations colours — **ungated (data and tests); UI-touching; preview before merge** (planned 2026-12-13, D-104)

- **Objective:** every DMC variegated and Color Variations colour is in the app under DMC, so one a
  chart calls for is a search-and-select; the older variegated colours DMC no longer lists are
  marked Discontinued.
- **Cited specs:** THR-019, THR-020 (they behave as ordinary DMC floss, so they join DMC's unnamed
  line) · D-104 ④ ⑤ ⑦ · D-42 ③ · D-51 (the mark) · Stage C, "DMC's other threads, planned
  2026-12-13" (the sources) · C-1's loader and `prisma/fixtures/README.md` · C-1d (the pattern) ·
  D-103 and C-1g (a hand-entered twin).
- **Scope:** **98 rows** added to DMC's `""` line in `prisma/fixtures/dmc-threads.json`, each with
  `hexColor: null` and `colorFamily: null` written out (D-42 ③).

  **Variegated, 18, not marked** — DMC's own list ("DMC Variegated Embroidery Floss Art. 117"),
  names as its breakdown list prints them, "Variegated" first (the January 2021 numerical list calls
  93 "Variegated Med Blue"; the breakdown list wins, being the one that names all eighteen the same
  way — the session's rule, D-104):

  48 Variegated Baby Pink · 51 Variegated Burnt Orange · 52 Variegated Violet · 53 Variegated Steel
  Gray · 67 Variegated Baby Blue · 69 Variegated Terra Cotta · 90 Variegated Yellow · 92 Variegated
  Avocado · 93 Variegated Cornflower Blue · 94 Variegated Khaki Green · 99 Variegated Mauve · 105
  Variegated Tan/Brown · 106 Variegated Coral · 107 Variegated Carnation · 111 Variegated Mustard ·
  115 Variegated Garnet · 121 Variegated Delft Blue · 125 Variegated Seafoam Green

  **Variegated, 20, `discontinued: true`, no note** — on at least two of the three stitchers' lists
  and not on DMC's; every list says "no replacement". Names are Sirithre's with "Variegated" put
  first to match DMC's eighteen, and 127 without her "(Limited Edition)" (the session's rules,
  D-104):

  57 Variegated Red · 61 Variegated Topaz · 62 Variegated Dusty Rose · 75 Variegated Cranberry · 91
  Variegated Turquoise · 95 Variegated Purple · 101 Variegated Spring Green · 102 Variegated Dark
  Violet · 103 Variegated Royal Blue · 104 Variegated Lemon · 108 Variegated Yellow Orange · 112
  Variegated Salmon · 113 Variegated Wedgewood Blue · 114 Variegated Lime Green · 116 Variegated
  Cyclamen Pink · 122 Variegated Olive Green · 123 Variegated Teal · 124 Variegated Periwinkle · 126
  Variegated Lavender · 127 Variegated Dark Blue

  **Color Variations, 60, none marked (D-104 ⑤)** — DMC's own list ("DMC Color Variations®
  Embroidery Floss Art. 417F", 2021):

  4000 Espresso · 4010 Winter Sky · 4015 Stormy Skies · 4017 Polar Ice · 4020 Tropical Waters · 4022
  Mediterranean Sea · 4025 Caribbean Bay · 4030 Monet's Garden · 4040 Water Lilies · 4042 Very Merry
  · 4045 Evergreen Forest · 4047 Emerald Isle · 4050 Roaming Pastures · 4060 Weeping Willow · 4065
  Morning Meadow · 4066 Amazon Moss · 4068 Camouflage · 4069 Margarita · 4070 Autumn Leaves · 4072
  Toasted Almond · 4073 Buttercup · 4075 Wheat Fields · 4077 Morning Sunshine · 4080 Daffodil Fields
  · 4090 Golden Oasis · 4095 Cupcake · 4100 Summer Breeze · 4110 Sunrise · 4120 Tropical Sunset ·
  4122 Fall Harvest · 4124 Bonfire · 4126 Desert Canyon · 4128 Gold Coast · 4129 Peanut Brittle ·
  4130 Chilean Sunset · 4135 Terra Cotta · 4140 Driftwood · 4145 Sand Dune · 4150 Desert Sand · 4160
  Glistening Pearl · 4170 Whispering Wind · 4180 Rose Petals · 4190 Ocean Coral · 4200 Wild Fire ·
  4205 Caliente · 4210 Radiant Ruby · 4211 Azalea · 4212 Mixed Berries · 4214 Cotton Candy · 4215
  Northern Lights · 4220 Lavender Fields · 4230 Crystal Water · 4235 Arctic Sea · 4237 Laguna Blue ·
  4240 Mid Summer Night · 4245 Twilight · 4250 Berry Parfait · 4255 Orchid · 4260 Enchanted · 4265
  Purple Pansy

  **Five names are not the 2021 list's.** It prints 4066 "Fresh Cut Grass", 4211 "Amour", 4237
  "Northern Lights" (4215's name again), 4250 "Amethyst Ripple" and 4255 "Royal Plum"; DMC's live
  pack pages and all the stitchers' lists that name them print the five above. The rule: the 2021
  list's name unless a live DMC page prints another (the session's rule, D-104). So 4245 stays
  "Twilight", the 2021 list's, though Sirithre calls it "Mystical Midnight"; the README notes it.

  **Left out, and the README says why:** 49 (Lord Libidan's list only). The README records every
  source with its retrieval date, both rules above, that the 24 Color Variations the stitchers'
  lists call discontinued are unmarked on Beth's ruling, Lord Libidan's "1996" against DMC's 2021
  list for the eighteen, the permission ruling with DMC's terms quoted (D-104 ⑦), and the
  provenance tag `[from a cited source …, not confirmed by Beth]`. Fixture tests: **609 rows** in
  DMC's line; the 98 codes present; exactly the 20 marked among them and none with a note; no code
  twice. **This item writes data at deploy**, so before its preview build ask Beth to reset the Neon
  `preview` branch from production (show her the dialog first). The preview build's loader line,
  `[catalogue] DMC: 98 added, 511 already present`, goes in the PR (a colour Beth typed under DMC
  herself would show as one fewer added and `1 marked as from the list`: trap ②).

- **Traps:** ① **The build re-fetches every source** (the Wayback URLs for DMC's lists; the three
  stitchers' pages). A code or name that now disagrees with the lists above is a stop-and-ask.
  **Do not fetch `dmc.com/…/api/…`**: DMC's `robots.txt` disallows it, so the live shade picker
  stays unread. ② **A hand-entered twin (D-103).** The loader matches codes within a line: a colour
  Beth typed under DMC is matched and keeps her name; one under "Custom (Thread)" gets a twin
  beside it. The 2026-12-13 read of the reset preview found no Custom colour but 3884, since
  merged. If the preview's search shows two of any of these numbers, that is a stop-and-ask and a
  follow-up like C-1g, never a fix inside this item. ③ **Nothing tells the two kinds apart but the
  number and, for the variegated, the name**: all 98 sit on DMC's unnamed line and read "DMC 4010
  Winter Sky". That is THR-020's consequence and Beth's to judge on the preview; a line of their
  own would be a new item, not a change here. ④ No swatch and no family: 98 more rows under
  "Unclassified" with C-1's empty swatch. ⑤ **127's name differs** (Sirithre "(Limited Edition)
  Dark Blue", Lord Libidan "Variegated – Just Cross Stitch") and Studio Koekoek omits 62 and 127;
  the README says so. ⑥ `/supplies` loads the whole catalogue (P9b), and the builder cannot sign in
  to a preview (C-1d could not see its load): with her three searches, ask Beth only whether the
  Supplies page opened as usual, and record her answer. ⑦ **Three existing tests are worded for
  today's list** (`src/__tests__/fixtures/dmc-threads.test.ts`): "holds 511 colours in all", "marks
  nothing but the seven older colours and the sixteen of 2013", and "marks exactly the seven older
  discontinued colours, each with its usual swap", whose filter lets the 20 new marks through.
  Rewording a title is a removal to CI's check. **Beth approved the rewording at planning (D-104
  ⑧)**, so do not stop for it: reword them to the new figures, as strict as before, and put the
  trailer below in a commit's last paragraph, on one line. Any other test that must lose its title
  is a fresh stop-and-ask. C-1j must not change the 609.

  ```
  Test-Removal-Approved: D-104 ⑧ — Beth, 2026-12-13: "Yes, reword them (Recommended)"
  ```

- **Done-when:** test-first: the fixture passes its tests; on a fresh throwaway Postgres the loader
  adds all 609 to DMC's line and a second run adds none; the reset `preview`'s build log shows
  `[catalogue] DMC: 98 added, 511 already present` (or trap ②'s variant, explained); **Beth searched
  three of these numbers on the preview
  (one of the 18, one of the 20, one Color Variations) and found each, the old variegated one
  marked**; gate green; merges on her word.

### C-1i DMC's Light Effects line — **gated (`prisma/migrations/`, `prisma/catalogues/seed-brands.ts`); `/review C-1i`** (planned 2026-12-13, D-104)

- **Objective:** DMC has a second thread line, **"Light Effects"**: an 8 m skein of six strands,
  cut at 15 inches (THR-021), on production and on a fresh database alike, so C-1j's colours have a
  home and a Light Effects need is worked out with Beth's cut. **No colour ships here.**
- **Cited specs:** THR-021 · D-104 ② · `prisma/schema.prisma` `ThreadLine` ·
  `docs/process/work-log/notes.md`, "The thread line as F-16a built it" · migrations
  `20261031120000_thread_lines`, `20261101185151_the_length_beth_cuts` and
  `20261204032216_catalogue_loader` step 1 ("Size not listed", the pattern) ·
  `prisma/catalogues/seed-brands.ts` · C-1e and `src/lib/utils/supply-label.ts` (the label) · F-16b
  trap ⑥.
- **Scope:** ① a migration, wrapped in `BEGIN;` … `COMMIT;`, that inserts one `ThreadLine` — name
  `Light Effects` (that exact string: C-1j's fixture names it), `skeinLengthMm` 8000,
  `strandStructure` `SIX_STRAND`, `cutLengthInches` 15 — under the DMC thread brand. Guarded as
  C-1g's was: exactly one brand named DMC, of type THREAD, with its `""` line and no line of this
  name already; otherwise it changes nothing. ② `seed-brands.ts` upserts the same line, because on
  an empty database DMC does not exist when migrations run (the seed creates it), and its header
  comment stops saying DMC has one line. ③ One test, first, and it is the only one that can fail
  first: `seedBrands` (which has no test yet) gives DMC both lines with those three values, a second
  run changes nothing, and the calculator credits the line it created with **240** usable inches a
  skein (20 whole cuts of 15, 12 stitched from each — THR-021's arithmetic, worked by hand, D-65).
  The label needs no new test: `brandWithLine` reads one line's name and its tests already cover a
  blank and a named one. The refusal needs none either if a test already covers `createThread` under
  a several-line brand: name it in the PR; if none does, add it. ④ Every stale
  "DMC's one line" in code comments and docs the change makes untrue, fixed here: the fixtures'
  `README.md`, and the comment on `INCHES_LOST_PER_CUT` in `src/lib/utils/skein-calculator.ts` ("the
  two she has described" becomes three, THR-021; that file is gated, as this item already is).
  `docs/domain/` is not this item's to edit, and **the test title "names its brand, its supply type
  and DMC's one line" stays**: it is still true of `dmc-threads.json`, and renaming it is a removal.
- **Traps:** ① **DMC becomes a several-line brand.** `resolveThreadLine` (`supply-actions.ts`) then
  refuses a thread hand-added under DMC, and a thread re-branded to DMC, until F-16b's line picker.
  Beth accepted this (D-104 ②): quick-add files under "Custom (Thread)" and is not affected. Say it
  again in the PR. **Grep for every reader that assumes a brand, or DMC, has one line**
  (`threadLines[0]`, a `findFirst` on `threadLine` by brand alone, a hard-coded `name: ""`), in
  `src/`, `prisma/` and the tests' factories; one that would now pick the wrong line is in scope if
  it is on a path this item already touches, and a stop-and-ask if fixing it widens the item.
  ② **Read the data first.** Open by asking Beth to reset `preview` from production (show her the
  dialog), then read it read-only; auto mode has refused the `.env` script before, so ask her before
  running it (memory). List every thread, under any brand, whose code is `E` followed by digits or
  one of 5269–5291. **Any hit is a stop-and-ask**: one on DMC's unnamed line would need moving to
  the new line with its project lines, and its saved needs were worked with the 24-inch cut; one
  under "Custom (Thread)" would get a twin from C-1j (D-103). ③ **The line holds nothing until
  C-1j**, so nothing new shows on any screen, and the loader's unmarking step (which touches only
  marked rows outside every list) has nothing to touch. ④ `check:migrations` compares shape, not
  rows: a wrong value passes it. The rehearsal is what proves the row. ⑤ A migration that can fail
  on data gets `preview` reset first (protocol §2 step 5), which ② already does. ⑥ The brand list
  and the brand modal (`supply-brand-list.tsx`, `supply-brand-form-modal.tsx`): the builder cannot
  sign in to a preview, so read from the code what each shows for a brand with two lines and say so
  in the PR; anything that would read wrongly for DMC is a stop-and-ask.
- **Done-when:** test-first; `check:migrations` green; rehearsed on the embedded Postgres, every
  earlier migration replayed first: a database shaped like production (DMC with its `""` line) gains
  exactly one line with 8000 · `SIX_STRAND` · 15 and no other row changes; a second run changes
  nothing; a database with no DMC, with two brands named DMC, with DMC as a bead brand, and with the
  line already there are each left exactly as found; a fresh `seed` gives the same line; the reset
  `preview`, read read-only after its deploy, shows DMC with both lines and every DMC thread still
  on the unnamed one; a test (named in the PR) shows `createThread` under a two-line brand returning
  the refusal; gate green; **no preview step for Beth beyond the reset**; merged by a fresh
  `/review C-1i`.

### C-1j DMC's Light Effects colours — **ungated (data and tests); UI-touching; preview before merge; runs after C-1i merges** (planned 2026-12-13, D-104)

- **Objective:** every DMC Light Effects colour is in the app on its own line, labelled "DMC · Light
  Effects"; the older blends are marked Discontinued with Sirithre's Kreinik suggestion; and the
  eleven old metallic numbers are findable, each marked with the E-number it is sold as now.
- **Cited specs:** THR-019, THR-021 · D-104 ③ ④ ⑥ ⑦ · D-42 ③ · D-51 (the mark) · Stage C, "DMC's
  other threads, planned 2026-12-13" (the sources) · C-1i (the line exists) · C-1's loader and
  `prisma/fixtures/README.md` · C-1b (a note's wording rule) · C-1e, C-1m and C-1n (label and mark).
- **Scope:** a new fixture, **`prisma/fixtures/dmc-light-effects-threads.json`** — brand `DMC`, one
  line, `Light Effects` — holding **69 rows**, each with `hexColor: null` and `colorFamily: null`.
  **A file of its own, not a second line in `dmc-threads.json`:** the loader skips a whole file
  when one of its lines is missing and then unmarks every line no file covered, so a shared file
  would put DMC's 609 marks at the mercy of this one line. The loader allows it (it claims one file per
  line, not per brand: `writeFixture`), and this item's README section says so.

  **36, not marked** — DMC's own list ("DMC® Light Effects Floss Colors – Numerical listing of
  available colors", the same 36 codes as today's 36-skein pack):

  E130 Gemstones · E135 Golden Dawn · E155 Amethyst · E168 Silver · E211 Lilac · E301 Copper · E310
  Ebony · E316 Pink Amethyst · E317 Titanium · E321 Red Ruby · E334 Blue Topaz · E415 Pewter · E436
  Golden Oak · E677 White Gold · E699 Green Emerald · E703 Light Green Emerald · E718 Pink Garnet ·
  E746 Cream · E747 Baby Blue · E815 Dark Red Ruby · E818 Soft Pink · E825 Blue Sapphire · E898 Dark
  Oak · E940 Glow-in-the-Dark (trap ⑨) · E966 Lime · E967 Soft Peach · E980 Neon Yellow · E990 Neon
  Green ·
  E3685 Rosewood · E3747 Sky Blue · E3821 Light Gold · E3837 Purple Ruby · E3843 Light Blue Sapphire
  · E3849 Aquamarine Blue · E3852 Dark Gold · E5200 White

  **10 sold in packs, not marked** (no source says they are gone) — DMC's live Tropical Glow pack:
  E985 Lemon Zest · E987 Key Lime Splash · E995 Melon Blast · E1024 Tangerine Zing · E1026 Blueberry
  Blast · E1055 Raspberry Rush; DMC's archived 2016 Fluorescent pack: E1010 Tropical Pink · E1020
  Bright Orange · E1040 Electric Blue · E1050 Luminous Lavender.

  **12 older blends, `discontinued: true`** — on neither DMC list; Lord Libidan dates them 2013.
  The note is Sirithre's suggestion as that page prints it, by one rule (D-104 ⑥): "Sirithre
  suggests <what the page prints>", or "Sirithre: no good match". Names below are Sirithre's and
  **six are disputed (trap ①)**:

  | code | name (Sirithre's) | note                                                                   |
  | ---- | ----------------- | ---------------------------------------------------------------------- |
  | E131 | Holiday Sparkle   | Sirithre suggests Kreinik 3250 Aventurine                              |
  | E133 | Midnight Madness  | Sirithre: no good match                                                |
  | E136 | Emerald Isle      | Sirithre suggests Kreinik 5982 Forest Green                            |
  | E138 | Caribbean Ripples | Sirithre suggests Kreinik 044 (lighter) or Kreinik 3506 Blue Samba     |
  | E140 | Carnivale Fun     | Sirithre suggests Kreinik 033L Royal Blast                             |
  | E141 | All That Jazz     | Sirithre suggests Kreinik 024L Fiery Fuchsia                           |
  | E144 | Majestic Metals   | Sirithre suggests Kreinik 002L Chromo Gold or Kreinik 3250 Adventurine |
  | E146 | Tropical Delight  | Sirithre suggests Kreinik 002L Chromo Gold or Kreinik 3250 Adventurine |
  | E148 | Purple Essence    | Sirithre suggests Kreinik 1223 Passion Plum                            |
  | E150 | Deep Water Blue   | Sirithre suggests Kreinik 044 or Kreinik 3506                          |
  | E152 | Pink Shimmer      | Sirithre suggests Kreinik 007L Power Pink                              |
  | E154 | Opalescent Rays   | Sirithre suggests Kreinik 9294 Periwinkle                              |

  The table is the planning session's reading of a summary: **the build takes each note's words
  from the page itself**, spelling included.

  **11 old numbers, `discontinued: true`, note "Now sold as <E-number>" (D-104 ③)** — the eleven
  that Sirithre, Studio Koekoek and Lord Libidan all give; names are Lord Libidan's:

  5269 Green Emerald → E699 · 5270 Dark Red Ruby → E815 · 5272 Bright White → E5200 · 5279 Copper →
  E301 · 5282 Light Gold → E3821 · 5283 Silver → E168 · 5284 Dark Gold → E3852 · 5287 Titanium →
  E317 · 5288 Pink Amethyst → E316 · 5289 Purple Ruby → E3837 · 5290 Light Blue Sapphire → E3843

  **Left out, and the README says why** (a number only one list names stays out — the session's
  rule, D-104): 5291 → E3825 (Sirithre only; E3825 is on no DMC list); E170, E305, E3868 and E3870
  (Lord Libidan only); and Lord Libidan's discontinued mark on E3821, which DMC's list and today's
  pack both carry. The README gets a section for this file: every source with its retrieval date,
  the rules above, the disputed names and how trap ① came out, that DMC says nothing about which
  colours are discontinued, the permission ruling with DMC's terms quoted (D-104 ⑦), and the
  provenance tag. Fixture tests: 69 rows; exactly 23 marked; every marked row has a note; every
  E-number an old number's note names is an unmarked row of this file; every Kreinik code a note
  names is a row of `kreinik-threads.json` or is listed in the README as not; no code twice;
  `dmc-threads.json` still 609 rows. One loader test beside the others
  (`src/__tests__/catalogues/load-catalogues.test.ts`): two files for one brand on different lines
  both load, and neither unmarks the other's rows. It passes today; it pins what this item relies
  on. **This item writes data at deploy**: ask Beth to reset
  `preview` from production first (show her the dialog). The loader labels a one-line file with its
  brand alone, so the preview build's log carries two lines that differ only in their numbers, and
  both go in the PR: `[catalogue] DMC: 69 added, 0 already present` (this file) and `[catalogue]
DMC: 0 added, 609 already present` (`dmc-threads.json`). A clearer label would be a change to the
  gated loader, not this item's.

- **Traps:** ① **Six names are disputed.** Sirithre and Lord Libidan give different names to E131,
  E138, E140, E141, E146 and E154 (Lord Libidan: Carnivale Fun, Opalescent Rays, Tropical Delight,
  Holiday Sparkle, Caribbean Ripples, All That Jazz); Studio Koekoek lists none. Look first for
  DMC's own pack pages on the Internet Archive ("Blended Favorites" and "Classical Blends" Light
  Effects collections, `dmc-usa.com`, about 2016). If DMC's page prints the names, use DMC's and
  say so; if nothing of DMC's is found, **stop and ask Beth, never pick** (she may own the skeins,
  though a skein's label carries the number). The notes go by code, so they do not move with a
  name. ② **Two codes DMC's own archived page prints without the E** ("Bright Orange (1020)",
  "Luminous Lavender (1050)"): the fixture uses E1020 and E1050, on DMC's own rule ("There is simply
  an 'E' prefix in front of the color number") and Sirithre's list. ③ **E140's suggestion is a
  Kreinik colour that has itself left Kreinik's chart** (033L, marked by C-1b). The note still shows
  as printed; say so on the preview note. ④ **The line must exist.** If the preview's loader says
  `skipped — no line "Light Effects"`, C-1i is not deployed there: stop. ⑤ **The build re-fetches
  every source**; a disagreement with the lists above is a stop-and-ask. **Do not fetch
  `dmc.com/…/api/…`** (`robots.txt`). ⑥ **A hand-entered twin**: C-1i's read of Beth's data named
  any E-number or 52xx colour she had typed; whatever it found and Beth ruled binds here.
  ⑦ **First sight of a brand with a named and an unnamed line**: "DMC · Light Effects · E3821 Light
  Gold" beside "DMC 310". Hers to judge on the preview (F-16b trap ⑥). ⑧ `/supplies` loads the whole
  catalogue (P9b), and the builder cannot sign in to a preview: with her three searches, ask Beth
  only whether the Supplies page opened as usual. ⑨ **E940 has no name on DMC's list**, only its
  family heading, "Glow-in-the-Dark Effects (1 color)", and a colour needs a name. The fixture uses
  "Glow-in-the-Dark" (the session's call, D-104) unless the re-fetched list prints one; the README
  says which.
- **Done-when:** test-first: the fixture passes its tests; on a fresh throwaway Postgres
  (`seedBrands` run, so both lines exist and are empty) the loader adds 609 to DMC's unnamed line
  and 69 to "Light Effects", and a second run adds none to either; the reset `preview`'s build log
  shows `[catalogue] DMC: 69 added, 0 already present` and `[catalogue] DMC: 0 added, 609 already
present`; **Beth searched three on the preview (an E-number such as E3821, an old
  number such as 5282, and one of the twelve blends) and saw the label, the mark and the note**;
  gate green; merges on her word.

### C-2 The Mill Hill bead catalogue — **ungated (data, tests, and the label C-1 built); UI-touching; preview before merge**

- **Objective:** every bead on Wichelt's inventory sheet is in the app under Mill Hill, with its
  line, so a bead a chart calls for is a search-and-select.
- **Cited specs:** D-42 ①, ④ · the sources table (Mill Hill) · `docs/domain/beads.md` BEAD-001
  (the twelve line names are hers) and BEAD-002 (a pack size is not a different bead) · C-1's
  loader and README · `prisma/schema.prisma` `Bead`
  (`@@unique([brandId, productCode])`).
- **Scope:** first, look for an official sheet newer than 2010 (`millhill.com`, `wichelt.com`) and
  record in the README which one was used and why; then `prisma/fixtures/mill-hill-beads.json` by a
  committed script from the sheet's text: code, name, line (BEAD-001's twelve names, which Beth
  confirmed as hers; a sheet heading that reads differently from BEAD-001 is a stop-and-ask), no
  hex, no family; the 2xxxx economy numbers and the 11xxx magnifica packs are **not** rows
  (BEAD-002); the `•`/`*`/`×`/`≈`/`+` marks are dropped, not carried into
  names. A `BEAD` brand named "Mill Hill" with no beads was on the `preview` copy of August's data
  on 2026-10-25 — **confirm it on the reset `preview` before the preview build**; the loader never
  creates a brand, so if production lacks it, Beth adds "Mill Hill" as a bead brand in the app
  first (her supplies → brands screen), and the README says the fixture expects it.
  `supply-catalog.tsx`'s "Add beads from brands like Mill Hill" empty-state line is retired. Fixture
  tests: shape, the brand block pinned, codes unique across the whole file, leading zeros kept
  ("00020"), a count floor, one spot entry per line read off the sheet (00020 Royal Blue, 03002
  Midnight, 02058 Crayon White, 60020 Fr. Royal Blue, 40020 Royal Blue, 05002 Yellow Creme, 16002
  Midnight, 18002 Midnight, 70020 Royal Blue, 80020 Royal Blue, 90020 Royal Blue, 10001 Ice — as
  printed). Writes data at deploy: reset `preview` from production before the preview build, as
  C-1b did.
- **Traps:** ① "Royal Blue" is six different beads (eight with Cr. and Fr. Royal Blue, C-2 found) — the label C-1 built is what keeps them
  apart; a picker test proves the line is in the rendered text. ② The sheet abbreviates ("Fr.",
  "Mt.", "Bril.", "Opal Sm. Topaz"): keep the sheet's spelling, never expand by guess — the README
  says so. ③ A bead's quantity is typed by hand (no calculator), so nothing in the skein maths is
  touched. ④ `getBeads` orders by `productCode` in SQL and `/supplies` loads all of it (P9b) —
  check the preview's load with the new rows and say what you saw. ⑤ Fetch the sheet over plain
  `http://` (the `https://` host's certificate is expired) and check its sha256 against the one in
  the sources table; a different hash means a newer sheet — read it, and record which was used.
- **Done-when:** test-first: the fixture passes its tests; the loader on the throwaway Postgres
  adds every bead in the fixture (its count, pinned by the test's floor) under Mill Hill and a
  second run adds none; the preview shows the catalogue with lines in the labels and the
  empty-state line gone; **Beth named five beads she owns and found each with the right name and
  line on the preview**; gate green; merges on her word.
- **What the build found (2026-12-14, D-107).** Wichelt serves a newer sheet, "updated 2026"
  (`https://www.wichelt.com/freegraphs/bead_inventory.pdf`), so the fixture reads it, and the
  2010 sheet only for the 22 beads the 2026 one dropped. The 2026 sheet adds a thirteenth heading,
  Glow in the Dark: Beth made it a type of its own (BEAD-003). She ruled the 22 loaded now,
  unmarked, and a discontinued mark for beads built next: **C-2b**. 540 beads in all; the sheet
  also adds a care mark, `~` (sun), dropped like the others (`prisma/fixtures/README.md`).

### C-2b The bead discontinued mark: the schema, the migration and the 22 — **gated (schema, a migration, the loader's fixture schema)** (the screens split off as C-2c at the size check, 2026-12-15)

- **Objective:** a bead can carry the discontinued mark and its note, as a thread does, and the 22
  beads C-2 loaded from the 2010 sheet only carry the mark, on the deployed database and a fresh one.
- **Why it was split:** as briefed, the item held two separable jobs, the gated data (schema,
  migration, fixture schema, fixture) and the ungated screens, which took two sessions for threads
  (C-1m, C-1n). This piece is the data, invisible until **C-2c** puts it on screen. Nothing was
  dropped, and C-2c adds no `/review`.
- **Cited specs:** D-107 ② · D-111 (Beth's two answers at the start: the note, and no `preview`
  reset) · D-51 · C-1's migration `20261204032216_catalogue_loader` (how marks reach rows that
  already exist) · `prisma/fixtures/README.md`, the Mill Hill section (the 22 codes).
- **Scope:** `Bead.discontinued` and `Bead.substituteNote` in `prisma/schema.prisma`, with a
  migration that also marks the 22 where they exist under Mill Hill (the loader only inserts, so a
  fixture mark never reaches a loaded row, D-51); the fixture schema (`prisma/catalogues/`, gated)
  accepts both on a bead; `mill-hill-beads.json`, and the script that builds it, carry
  `"discontinued": true` on the 22 for a fresh database, with no note.
- **Traps:** ① a bead Beth has unticked is never re-marked: the migration runs once, and the loader
  never writes marks to an existing row. ② The migration writes data at deploy: rehearse it on the
  embedded Postgres. Beth ruled no `preview` reset (D-111 ②): read the preview build's log instead.
- **Done-when:** test-first; the migration rehearsed (the 22 marked, nothing else changed, a second
  run changes nothing); the preview build's log shows the migration applied; gate green; stops at
  `built, awaiting review`.

### C-2c The bead discontinued mark on the Supplies page — **ungated (one screen, one form, one schema); UI-touching; preview before merge** (split from C-2b at its size check, 2026-12-15; runs after C-2b merges. The project tab, the pickers and the shopping list split off as C-2d at its own size check, 2026-12-15)

- **Objective:** a bead Mill Hill no longer makes says so on the Supplies page, as a thread does,
  and Beth can mark or unmark any bead and write its note herself (D-107 ②, D-111 ①).
- **Why it was split:** as briefed, the item reached every surface C-1m and C-1n gave threads, two
  sessions' work for threads, and its trap ⑦ named this split. Nothing was dropped and neither piece
  is gated: this piece holds the form, the save and the Supplies page, and **C-2d** carries the two
  fields down to the project tab, the pickers and the shopping list, as C-1n did for threads.
- **Cited specs:** C-2b's two columns as merged · C-1m's brief and its "Found while building" notes ·
  `src/components/features/supplies/discontinued-mark.tsx` (`DiscontinuedMark`) ·
  `.claude/rules/ui-design-reference.md`: **no canon**; the same footing as C-1m, the thread mark's
  shape Beth approved on its preview, so a bead reads the same.
- **Scope:** Supplies' list view (word and note) and grid card (word); the data path in
  `supply-catalog.tsx` (`getGridItems`, `getTableItems`, `handleEdit`); the tick box and note box
  on the bead form in `supply-form-modal.tsx`; `beadSchema` gains both fields as `threadSchema` has
  them (`optionalTextKeptWhenLeftOut`, `z.boolean().optional()`), and `createBead` and `updateBead`
  write them.
- **Traps:** ① left out, the two fields keep what is saved; ② a note shows only beside the mark, kept
  while unticked; ③ long notes wrap at phone width; ④ a tick or a changed note refreshes `/charts` and
  `/shopping`, as `updateThread` does, so C-2d's screens are fresh the day they show it.
- **Found while building (2026-12-15):** ① `BeadInitialData` requires both fields, as
  `ThreadInitialData` does, so an edit always sends the saved mark back. ② The note box has no
  example text on a bead: the thread's ("Usual swap: 3813") names a DMC code, and Mill Hill names no
  substitutes (D-111). ③ The form's test "offers no mark on a bead" pinned the behaviour D-107 ②
  changed, so its bead row went, with Beth's D-107 words as the commit's test-removal trailer. ④ The
  Beads tab opens in table view, so the card tests switch to grid first.
- **Done-when:** test-first: the word and the note show in the list view and the word alone on the
  grid card; a bead with no mark looks exactly as it does today; a thread and a specialty item are
  unchanged; the form ticks and unticks the mark and saves the note; an edit that leaves the mark
  alone keeps it; a tick or a changed note refreshes `/charts` and `/shopping`; **Beth saw 02044
  Allspice marked on the Supplies page, and ticked and unticked a bead** on the preview; gate green;
  merges on her word.

### C-2d The bead discontinued mark on a project, in the pickers and on the shopping list — **ungated (screens); UI-touching; preview before merge** (split from C-2c at its size check, 2026-12-15; runs after C-2c merges)

- **Objective:** the mark C-2c gave beads shows wherever else Beth meets a bead: a project's Supplies
  tab, the pickers and the shopping list, as C-1n did for threads (D-107 ②, D-111 ①).
- **Cited specs:** C-2c as merged · C-1n's brief and its "Found while building" notes (every trap it
  met) · `DiscontinuedLine` in `src/components/features/supplies/discontinued-mark.tsx`.
- **Scope:** the screens already draw `DiscontinuedLine` from the row they hold
  (`supply-table-data-row.tsx`, `portal-autocomplete.tsx`, `supply-table-add-row.tsx`,
  `project-accordion.tsx`, `supply-overview.tsx`, `shopping-list-tab.tsx`), so the work is the data
  path: the bead arm of every fill site of `SupplyRow`, `SupplySearchResult` and
  `ShoppingSupplyNeed` (`project-detail/supplies-tab.tsx`, `search-results.ts`,
  `server-action-adapter.ts`, `local-state-adapter.ts`, `creation-flow-adapter.ts`,
  `chart-merged-form.tsx`, `getShoppingCartData` and `shopping-list-tab.tsx`'s own mapping), and
  the restored draft row's check in `use-draft-persistence.ts`, which today reads the mark on a
  thread row only. The comments on those types that say "absent on beads" change with them.
- **Traps:** ① **The mark changes nothing else** (C-1n trap ①): a marked bead still counts in Need,
  in kitting and on the shopping list. ② A chart draft saved before this deploy still restores,
  unmarked (C-1n trap ③). ③ Each fill site has its own test, since the fields are optional and `tsc`
  cannot catch a site that forgets them (C-1n's layer-1 review). ④ Long notes wrap at phone width.
- **Found while building (2026-12-15):** ① Six fill sites and the draft check, each with its own failing test first:
  the project tab's `beadToSupplyRow`, `beadSearchResult` (the one both pickers' searches share, so
  `server-action-adapter.ts` and `chart-merged-form.tsx` read it alike), both in-memory adapters'
  `addBead`, `getShoppingCartData`'s bead map and `shopping-list-tab.tsx`'s own; the draft check
  now marks any row but a specialty item's. ② The overview, the project list on `/shopping` and the
  picker draw the mark from whatever row they hold, so their bead tests passed on writing: they
  pin the bead sections, not new code. ③ The create paths (`createAndAddBead`, the chart form's
  `createBead`) carry nothing: a bead made there is unmarked, as C-1n found for threads. ④
  `getShoppingCartData`'s test "leaves a bead without one" pinned what D-107 ② changed; renamed to
  say a bead carries its mark and a specialty item does not, with Beth's D-107 words as the
  commit's test-removal trailer, as C-2c did.
- **Done-when:** test-first: the word and the note show for a bead on each surface listed; a bead
  with no mark looks exactly as it does today; a bead picked in either picker carries its mark into
  the new row; a draft saved without the mark still restores; a thread and a specialty item are
  unchanged; Need, kitting and the shopping list treat a marked bead as they did before; **Beth saw
  a marked bead on a project's Supplies tab and on the shopping list** on the preview; gate green;
  merges on her word.

### C-3 The Anchor catalogue — **ungated (data and tests); preview before merge**

- **Objective:** Anchor's stranded-cotton colours are in the app under the Anchor brand F-16a
  created, codes and names only.
- **Opens with one question for Beth:** the dataset's only licence statement is a one-word field
  in its `package.json` ("ISC"), with no licence file and a header that calls its own sourcing
  unverified (the sources table). Whether that is basis enough to ship its names in her app is
  hers; the alternative is an official Anchor list, if one can be found at build time, or leaving
  Anchor until one is. Record her answer in the README and the work log before the branch opens.
  _Since 2026-10-29: Beth goes by number for Anchor; names are a nice extra at most (THR-017). So
  put a third option beside those two: **codes only, no names**. It still serves how she shops, and
  leaves out the names this question asks about (the brief's framing above, not a legal view). Its
  cost, said with the option: `Thread.colorName` is a required `String` and `supply.ts` requires
  it, so codes only needs a schema change after C-1's migration has shipped — C-3 would turn gated
  or need a small gated item first. A placeholder name would be a guess, so it is not an option._
- **Cited specs:** D-42 ①, ③ · the sources table (Anchor) · THR-008 (Anchor is 8 m six-strand —
  F-16a's line) · THR-017 (she goes by number) · C-1's loader and README.
- **Scope:** `prisma/fixtures/anchor-threads.json` by a committed script from the dataset's
  `ANCHOR_RAW` rows: code and name, under Anchor's one line; the RGB columns are **not** carried
  (D-42 ③); the eight codes in the data's `_ANCHOR_CONTESTED_IDS` tag are listed in the README, and
  the licence basis is recorded there in the words of Beth's answer. If an official Anchor list is
  found at build time, it is the source instead and the README says so. Fixture tests: shape, the
  brand block pinned, no duplicate codes, a count floor, five spot entries (1 White, 2 Ivory White,
  6 Very Light Pink, 8 Pink, 9576 Light Salmon — as the dataset prints them). Writes data at deploy:
  reset `preview` from production before the preview build.
- **Traps:** ① The dataset's 704 rows may include multicolour and ombre ranges beyond the solid
  stranded cotton; load what its header calls the stranded-cotton catalogue and note any range
  left out. ② Anchor codes are numeric strings ("1", "9576") and sort like DMC's. ③ The brand and
  its line are F-16a's rows, matched by name and type — never created here; a mismatch is a logged
  skip on the preview, and a stop before merge. ④ `/supplies` is paged since P9e, but the
  project pickers still load every match: check their search on the preview with the new rows.
- **Done-when:** Beth's licence answer recorded; then test-first: the fixture passes its tests; the
  loader adds every colour in the fixture (its count, pinned by the test's floor) under Anchor on
  the throwaway Postgres and a second run adds none; the preview build loaded them; **Beth named
  five Anchor skeins she owns and found each on the preview**; gate green; merges on her word.

### C-4a Weeks Dye Works' floss colours — **ungated (data and tests); UI-touching; preview before merge** (split from C-4, 2026-12-26, D-136)

- **Objective:** every Weeks Dye Works six-strand floss colour is in the app under Weeks Dye Works, so
  one a chart calls for is a search-and-select.
- **Opens with two questions for Beth**, her answers recorded as a ruling in `drift.md` and in the README:
  1. **May the list go in?** The maker's site says "Copyright © 2026 Weeks Dye Works - All rights
     reserved." and nothing more specific was found. Tell her what she was told for DMC (D-104 ⑦): the
     repository is public, and the session is not a lawyer. Recommended: yes, numbers and names only, as
     for DMC. If no: she adds the colours she needs by hand, and this item closes unbuilt.
  2. **Is an empty swatch right for a hand-dyed thread?** D-42 ③ (no stand-in colour) was ruled for
     Kreinik, Mill Hill and Anchor, and C-4 left hand-dyed threads hers to say. Weeks publishes no colour
     value. Recommended: the same empty swatch.
- **Cited specs:** D-136 ④ (six-strand only) · THR-007, THR-009 (5 yards, six strands) · THR-016 (her
  cut) · D-42 ③ (no stand-in swatch, if question 2 extends it) · D-51 (the discontinued mark) · C-1's loader and
  `prisma/fixtures/README.md` · C-1b and C-2 (the pattern: a committed script builds the file).
- **The source, read 2026-12-26:** the maker's own shop,
  `https://weeksdyeworks.com/products/product-category/embroidery-floss/6-strand-floss`, "Showing 1–60 of
  364 results" over seven pages (`…/6-strand-floss/page/2` onward). Each product is titled number and
  name: "6-Strand Floss – 1123 Cornsilk". Its filter lists the same 364 numbers. Its `robots.txt` allows
  these pages. It gives no colour value, no DMC match, no discontinued mark and no date.
- **Scope:** `prisma/fixtures/weeks-dye-works-threads.json`, built by a committed script beside the
  Kreinik and Mill Hill ones: number and name under the brand's one line (`""`), `hexColor` and
  `colorFamily` `null`. The README gets the source, the retrieval date, the rules below and Beth's answer.
  Fixture tests: shape, the brand block, no number twice, the count, and five entries as the maker prints
  them (1092 Grits, 1122 Winter Wheat, 1122a Coquina, 1123 Cornsilk, 1181 Cape Cod). **Writes data at
  deploy:** ask Beth to reset the Neon `preview` branch from production before the preview build (show her
  the dialog first).
- **Traps:** ① **The page's description says 358 colours, its list 364**, and only 1083 to 1181 were read
  by name while planning. Read all seven pages; the names must cover the filter's numbers exactly, and
  any gap or extra is a stop-and-ask. ② Some titles open "NEW!": drop it, it is not part of the name.
  ③ **A letter is part of the number:** 1122 and 1122a are two colours. ④ Names carry curly apostrophes
  ("Queen Anne’s Lace"). Check that the supply search finds one typed with a straight apostrophe and with
  a curly one; if not, that is a ledger row, not a change here. ⑤ The shop has 2-strand and 3-strand
  floss, pearl cotton and wool in lists of their own: none is loaded. ⑥ The maker does not say which
  colours are discontinued, so none is marked; Beth can tick one. ⑦ The brand and its line are F-16a's
  rows, never created here; a "skipped" in the loader's log is a stop before merge. ⑧ A colour Beth typed
  under Weeks Dye Works meanwhile is matched by its number and keeps her name; one typed under another
  brand gets a twin (D-103), which is a stop-and-ask. ⑨ Nothing visual is new: C-1 built the empty
  swatch and its label, so no canon is needed (hard rule 4). With no colour family every row files under
  "Unclassified". The project pickers load every match: check their search with the new rows.
- **Done-when:** Beth's answer recorded; then test-first: the fixture passes its tests; on a throwaway
  Postgres the loader adds every colour in the fixture and a second run adds none; the reset preview's log
  shows them added under Weeks Dye Works; **Beth searched three Weeks colours from her own charts on the
  preview and found each**; gate green; merges on her word.

### C-4 The rest of the brands she buys — **not briefed; Beth's ruling D-42 ① ("Hand-dyed brands later")**

The remaining THR-007 brands (Weeks Dye Works is C-4a, above): The Gentle Art, Classic Colorworks, Rainbow Gallery,
The Caron Collection, Gloriana and Au Ver à Soie. Beth's option read "Hand-dyed brands later";
which of these are hand-dyed, and what a hand-dyed thread's catalogue should show for colour, are
hers to say — the planning session's guess that several are is not a fact. Needs its own
`/plan-feature`: no source per maker has been looked for yet. Queue it when Beth asks.

---

## Stage S — SALs and sets: one project, several parts (created by the 2026-12-26 `/plan-feature pieces`; Beth's rulings D-136, D-139)

**What Beth gets:** a project can hold several **parts**: the months of a SAL, the windows of a
12-month set, the designs of a trio on one piece of fabric. Each has its own name, pattern file, size,
picture, finish date and colours. Any project can have parts, ticked as a SAL or not; one without
them looks and works exactly as it does today.

**Order:** DS-7 → S-1 → S-2 → S-2b → S-2c → S-3 → S-3c (S-3b dropped, D-164), then S-4 to S-12 as numbered, S-5b after S-5, S-6b after S-6, S-10b and S-10c after S-10. DS-7 goes first because a layout can ask for a
column, and a second migration is a second `/review`. S-6 needs S-4's splits. What a finish counts for
arrives with S-6, so no part is ever marked finished before that counts for anything. S-13 and S-14 came from DS-7's
canon and run last: S-13 needs S-5, S-6, S-8 and S-9, and S-14 needs S-6.

**Out of scope, and Beth knows:** turning charts already entered into parts. She has almost none and will
re-add them (D-139 ⑫).

**Reviewed before any code** by a fresh Fable reviewer at Beth's request (D-139 ⑧): two blockers and
eight fixes. The checklist pass on this plan's PR then corrected S-R4's sum. All worked in here.

### S-0 The rules every Stage S item keeps — not an item; read with `npm run -s brief S-0` before any of them

From D-136 and D-139. An item cites these by number and never restates them.

- **S-R1 One project.** One status, one fabric, one supply list, and one place in the finished count.
- **S-R2 The total.** The chart's own count wins. Blank, it is the parts' sum once every expected part is
  in and has a stitch count of its own; until then it is width × height (SES-003); with neither, it is the
  sum of the parts that have a count, marked **"so far"**, which gives no percentage, no past-100% warning,
  no finish estimate and no size badge. **Only real stitch counts add up** (D-163): a part's width × height
  never enters the sum, since a SAL's frame can be the size of the whole design (VOC-013). No "parts
  expected" number means the parts entered are all of them. A part's own size is still its count, or its
  width × height (SES-012), and can be changed at any time, finished or not.
- **S-R3 Logging.** Picking a part is never forced: stitches given to no part count for the project only. A
  session shared between parts stays **one** session, with one date, time, photo and total.
- **S-R4 Finished means finished** (SES-011). A finished part reads 100%, and what its sessions fall short by is
  topped up into the project's progress, unless stitches given to no part could be that shortfall:
  1. Take the finished parts in the order they were finished: by finish date, or the day she marked it when blank.
  2. A part's shortfall is its **stitch count** less what was logged to it, never below 0. A part with only a
     width × height has no shortfall (D-173, SES-013): it reads 100% and tops up nothing until it has a count.
  3. The stitches that may already cover it are: starting stitches, and, counting only
     sessions dated on or before that day, stitches given to no part and whatever any part, finished or not, was
     logged beyond its stitch count (one without a count is never beyond it); less what earlier parts used up.
  4. The top-up is the shortfall less those, never below 0.

  Worked, parts of 1,000 (run 2026-12-26): 850 logged then finished → 1,000; then 150 given to no part the next month →
  1,150; 5,000 given to no part, then five finished → 5,000; those 5,000 all moved to part 1 → still 5,000. **A
  simpler sum over all parts at once fails the second and the fourth.** Part A finished in January with nothing
  logged, part B unfinished with 1,500 logged in March → 2,500. **The lean, on purpose:** stitches given to no part
  before a finish are taken as that part's, so it can count low when they were another part's, until that one is
  finished or the session is given to it. It never counts twice.
  She stitched them, so top-ups count in "Total Stitches" on both dashboards, and the Stats page names them once
  as untracked (S-12). No one knows the day, so they stay out of every figure tied to days: averages, today
  to this year, streaks, biggest session (D-139 ⑬, ⑭).

- **S-R5 Nothing about a part changes the project's status.** Finishing the last expected part offers to finish
  the project and never does it.
- **S-R6 Removing a part** keeps its sessions' stitches on the project and its file on the chart. Its picture and
  colour ticks go, and a total, a top-up or a skein need that came from it changes. The dialog says all of that.
- **S-R7 The word on screen is "part"**, never "piece", which is fabric's word. No release date.
- **S-R8 For the builder.** A write to more than one row, its recalculation included, is one transaction. A test that
  reads the stats queries lives in `src/__tests__/`, because `src/lib/queries/stats/` is review-gated, its tests
  included. **An item that finishes queues the next one**, after its own `/review` row when it is gated.
- **S-R9 The look is the canon,** `docs/design/screens/parts.md`, layout only (DS-7; D-140 to D-142). Read the
  sections its last table gives your item, and open their drawings, before building. Each of its "session's calls"
  is built as written and shown to Beth on the preview; a "Not drawn" row is always asked before it is built. A control
  whose item has not landed is left off, never shown doing nothing.

### DS-7 The parts screens — **`/design-session`; Lane: Fable; layout only, its canon is what the Stage S screens are built from**

- **Objective:** Beth has chosen how parts look and work, in the app's current colours and type. DS-1 has
  not run, so the canon says it is layout only and DS-1 may recolour it.
- **Shows her,** at phone, iPad and desktop width, with a set of twelve, a SAL with three parts in, and a trio:
  1. **Starting:** where "add parts" is, from a saved chart and from ticking SAL, which does nothing today.
  2. **Twelve without a slog:** names filled in (January to December, Part 1 to 12), several files matched to
     parts in order, several marked finished in one step, "same colours as the last part", "all colours".
  3. **One part open,** and what it reads uncounted, sized by width × height, finished, finished with no date.
  4. **Logging on a tired evening:** one part is one tap with no number typed twice; for two, she types 150 and
     80 and the 230 adds itself; the last-used part comes first and finished ones are tucked away.
  5. **Finding the PDF mid-stitch:** the part in hand on top, its file one tap away.
  6. **Numbers that disagree or are partial:** typed 10,000 while the parts add to 12,400, with one tap to
     use the parts' sum; "3 of 12 in"; "so far", and its mark on a skein figure in the shopping list.
  7. **Parts added to a project already under way:** giving earlier sessions to a part, several at once.
  8. **Elsewhere:** whether the gallery card, dashboards or What's Next say "7 of 12". Decided, not left out.
  9. **The Stats figures:** parts finished, all time and this year; "Stitches logged" with "plus 3,000 untracked".
- **Cited specs:** D-136, D-139 · DesignOS's SAL list (`ChartDetail.tsx`, `FilesTab`), the only drawing.
- **Size:** she asked for a short session. Items 1 to 5 and item 6's "3 of 12 in" come first; if she tires, the rest is a second sitting,
  and only S-1 and S-2 may start before it.
- **Done-when:** `docs/design/screens/` created with the approved canon in it, her approval recorded, and the two notes
  that say no canon exists corrected (`CLAUDE.md`, `.claude/rules/ui-design-reference.md`); every
  Stage S brief re-read against it and corrected in the same PR; anything she picks that no item
  builds is briefed.

### S-1 The parts tables — **gated (`prisma/schema.prisma`, `prisma/migrations/`); `/review S-1`; nothing visible**

- **Objective:** the database can hold parts, and refuses a split or tick that crosses projects.
- **Cited specs:** S-0 · D-136 ② · D-139 ③, ⑨ to ⑪ · VOC-011
- **Scope:** `Project.partsExpected Int?` · `ProjectPart` (project, name, sort order, `stitchCount Int?`,
  `stitchesWide Int?`, `stitchesHigh Int?`, `finishedAt?` (when she marked it, null when unfinished), `finishDate?` (hers, may be blank), picture and thumbnail keys) ·
  `StitchSessionPart` (session, part, stitches; once per pair) · `ProjectPartThread`, `ProjectPartBead`,
  `ProjectPartSpecialty`, each pointing at the project's supply row, the thread one with `stitchCount Int?`
  for S-11 · `ChartFile.partId?` · `Project.partsSumKept Int?`, the parts' sum she last kept her own count
  against, so the canon's "Keep 10,000" stays put away until that sum changes (D-142 ②; canon §10; S-3c writes
  it). All additive, so the outgoing code runs beside it.
  Also `docs/domain/README.md`'s manifest rows for VOC-011, VOC-012, SES-011 and SES-012, held back to keep the planning PR notes-only.
- **Traps:** ① Three tick tables, not one polymorphic (CLAUDE.md). ② Splits and ticks share the project's id
  through composite keys, as `Thread.line` shares its brand's: `@@unique([id, projectId])` on the five
  tables they point at. ③ **`ChartFile.partId` is a plain single-column key, set null on delete:** a file hangs
  off the chart, and a composite key with set null would null its required `chartId` too. S-8 checks the
  project in code. ④ Null is "unknown"; a check refuses 0 and below. ⑤ Sort order is not unique, or
  reordering fights the database. ⑥ On delete: a part takes its splits and ticks, never the session or
  the file; a supply row takes its ticks.
- **Done-when:** `check:migrations` green, migration in one transaction; on the embedded Postgres
  (`src/__tests__/stats-database.ts` is the precedent) a cross-project split and tick are refused, ⑥
  holds, and a chart whose part has a file, a split and a tick deletes cleanly; gate green; stops at
  `built, awaiting review`.

### S-2 Parts on a project — **ungated; UI-touching; preview before merge; split 2026-12-27, "Parts expected" is S-2b and the order S-2c**

- **Objective:** Beth adds, names, sizes and removes parts on a project's page.
- **Cited specs:** S-0 (S-R6, S-R7, S-R9) · D-139 ⑥, ⑪ · D-140 ①, ②, ③, ⑤ · SES-012 · canon §2, §3, §4
- **Scope:** `part-actions.ts` and its Zod schemas: add several at once, add one, edit, remove. On screen: the
  Parts tab and the ⋯ menu's "Add parts"; the rows; a part open where it is, with its size; Edit, for name and
  size; both add boxes and the note after them.
- **Traps:** ① Every write checks the project is hers **and** the part is that project's. ② Each write has its
  `revalidateTag("stats")` test. ③ The remove dialog is S-R6, saying only what is true so far; S-9, S-10
  and S-11 each add their line. ④ The row's file button, the picture, the colours and the finish controls are
  S-8's, S-9's, S-10's and S-6's: each is left off until then, and the words that name them ("Sizes, files and
  pictures come after", the note after adding) grow back with them. ⑤ The Parts tab shows on a project ticked
  SAL or one that has parts, and on no other (canon, call 2).
- **Done-when:** each action test-first: signed out, not hers, another project's part, invalid, happy path; twelve
  added in one go; one added the month after, its name the next in the pattern; a failed save keeps her typing; a
  project ticked SAL with no parts has the Parts tab and its empty state; a project without parts and not ticked
  is unchanged.

### S-2b Parts expected — **split from S-2 2026-12-27; ungated; UI-touching; preview before merge; split again the same day, the parts' order is S-2c**

- **Goal:** Beth says how many parts to expect, and sees how many are still to come.
- **Evidence:** D-139 ⑨: "We can go with A to start - we can tweak it if it doesn't end up working": she types the
  number. D-140 ⑤ (2026-12-27) accepts the chart form's drawing: "5A, but I'm not sure how adding colours and the
  actual parts after these screens would work?" Canon §4, "From the chart form", with calls 4 and 6, and §2's header and dashed box. S-2 left these off:
  `parts-tab.tsx` counts "12 parts" only, and `add-part-dialog.tsx` has no "Part 4 of 12". `Project.partsExpected`
  exists (S-1); a check in the database refuses 0 and below. The form is `chart-merged-form.tsx`,
  `use-chart-form.ts` and `use-draft-persistence.ts`; the cards are `form-primitives/pattern-type-cards.tsx`.
- **Standard:** S-0 (S-R7, S-R9). In it: "Parts expected" on the chart form, new and edit; "3 of 12 in", "9 more to come" and "Part 4 of 12";
  "Add parts" starting from the number expected.
- **Traps:** ① Fewer expected than entered is allowed: show it, never refuse. ② SAL is a card on the chart form beside
  Kit, not a tick box; "Parts expected" shows only while it is ticked (call 6).
- **Done-when:** "Parts expected" typed on the chart form saves, reopens and can be cleared, new and edit; a project
  with 3 parts in and 12 expected reads "3 of 12 in" and "9 more to come", and one with more in than expected reads
  neither; "Add part" there says "Part 4 of 12".

### S-2c The parts' order — **split from S-2b 2026-12-27; ungated; UI-touching; preview before merge**

- **Goal:** Beth can change the order a project's parts are in.
- **Evidence:** canon, "Not drawn": "Changing the parts' order (S-2c). Nothing in the app reorders a list today."
  S-2 built the order parts are added in: `ProjectPart.sortOrder`, written by `appendParts` in `part-actions.ts` and
  read by `getChart`. The rows are `part-row.tsx` inside `parts-tab.tsx`.
- **Standard:** S-0 (S-R7, S-R8, S-R9), and what S-2 kept for every part write. In it: a reorder action and its control.
- **Traps:** ① The control is not drawn: ask Beth before building it, with a recommendation. ② The canon is drawn at
  phone, iPad and desktop widths: the control works by touch and by keyboard. ③ The number in a row's square,
  "Part 4 of 12" and the next name "Add part" offers all follow the order. ④ A part added or removed in another tab
  since the page loaded must not be lost or given two places.
- **Done-when:** the order, changed as Beth picks, is the same after a reload; the new action is test-first: signed
  out, not hers, another project's part, invalid, happy path, stats refreshed.

### S-3 The parts fill in the total — **gated (`src/lib/queries/stats/`); `/review S-3`; UI-touching; split 2026-12-28: the unsized chart and "so far" were S-3b, dropped (D-164); the notice is S-3c**

- **Objective:** a blank total follows S-R2 on every screen alike.
- **Cited specs:** S-0 (S-R2) · D-139 ②, ⑨ · D-163 · SES-003, SES-012 · VOC-012, VOC-013
- **Scope:** one rule in `size-category.ts` (`chartTotal`); every select that feeds it carries the parts and the
  expected number; the collection's total and the largest project, which looked only at charts with a width and
  height, brought in; the chart form's empty count box.
- **Traps:** ① Make a missed select a type error. ② A query for charts with no count must not also ask for a width
  and height: it misses a chart whose only sizes are on parts. ③ A "so far" total reaching
  `calculateProgressPercent` reads 100%: pass it as unknown. No screen can show one, since a chart
  cannot be saved with no size.
- **Done-when:** test-first on worked figures, parts of 1,000: typed 10,000 with parts adding to 12,400 → 10,000; twelve of twelve counted
  → their sum, over width × height; three of twelve, with width × height → that; three of twelve, without →
  3,000 "so far", no percentage, warning, estimate or badge; a trio with no expected number → 3,000, final; twelve in with
  one uncounted → "so far"; none → unknown. The same answer on the gallery, project page, lists, dashboards,
  session picker, shopping and Stats.
- **Back from review, 2026-12-28 (D-163; PR #351 open, branch `item/S-3-parts-fill-total`, reviewed at `e7ec9c1e` and
  passing but for this; built 2026-12-28, awaiting the delta's `/review`):** Beth: "only real stitch counts add up". A SAL's frame part carries the whole design's width
  × height, so adding it to the other parts counts them twice. **To build, test-first:** in `chartTotal`, a part enters
  the sum only by its own stitch count; the sum is final once every expected part is in and has a count; a part with
  only a width × height holds the total at the project's own width × height, as an unsized part does. Worked: a 200 ×
  300 frame and eight parts of 5,000, nine expected, project 200 × 300 → 60,000, approximate; the frame given a count
  of 9,000 → 49,000. **Also:** S-R2's wording; the form hint's test; the PR's description; her SAL-frame fact through
  `/stitch-fact`. **Say back to Beth on the preview**, as the reviewer's reading and not her words: with no project
  width × height either, the counted parts read "so far". **Said to her, 2026-12-28:** a SAL always has one
  (VOC-014), and so does every chart, so it does not come up (D-164). Then `/review S-3` again, the delta only.

### S-3b A chart with no size, and "so far" on screen — **dropped 2026-12-28 by Beth's word (D-164), never built**

Every chart has a width × height (VOC-014), so a project's total never reads "so far". Its brief is in git.

### S-3c When her count and the parts disagree — **split from S-3 2026-12-28; ungated; UI-touching; preview before merge**

- **Objective:** Beth is told when the parts add up to something other than the count she typed, and picks which one holds.
- **Cited specs:** S-0 (S-R2, S-R9) · D-141 ⑤ · D-142 · canon §10, "Her count and the parts disagree", and call 17
- **Needs:** S-3. **Settled with Beth (D-165):** a chart may be saved with a count and no width × height, and "Use
  12,400" would then leave it with neither, which the form refuses at her next edit. Such a chart's notice asks for its
  width × height, and offers "Use" once it has one.
- **Scope:** the notice on the Parts tab, with "Keep 10,000" and "Use 12,400", and an action for each.
- **Traps:** ① **"Use 12,400" clears her typed count** (D-142 ①), so the total follows the parts from then on: it never types
  12,400 in for her. ② "Keep" writes S-1's `partsSumKept`, and the notice returns when the parts' sum differs from it
  (D-142 ②). ③ The notice shows only when S-R2 would use the parts' sum, every expected part in and counted (canon,
  call 17): 3 of 12 in never offers "Use 3,000". ④ "Keep" and "Use" are writes like any other: each checks the project is hers
  and has its `revalidateTag("stats")` test.
- **Done-when:** "Keep" survives a reload and the notice returns when a part's size changes; after "Use", her count is blank,
  the total is 12,400 and a part resized by 100 makes it 12,500. Each of the two test-first: signed out, not hers,
  happy path, and its stats invalidation, with a refused write invalidating nothing. No notice with 3 of 12 parts
  in, or with twelve in and one with no count, its width × height known or not (D-163).

### S-4 One session, split between parts: the logging box — **ungated; UI-touching; preview before merge**

- **Objective:** Beth logs 150 on March and 80 on April as one session of 230.
- **Cited specs:** S-0 (S-R3, S-R9) · D-139 ① · D-140 ④ · SES-002 · canon §8
- **Scope:** session schema and actions take an optional list of part and stitches; the box offers parts only on a
  project that has them, as a number box beside each part (4B): three unfinished parts with the last one
  stitched first, "Not for a part", the rest and the finished ones behind one line, and a total that adds
  itself in place of the single count.
- **Traps:** ① **A list left out keeps the saved split; an empty list clears it** (`optionalChoiceKeptWhenLeftOut`
  is the precedent). Both callers build the edit shape by hand (`project-sessions-tab.tsx:81`,
  `sessions-page-client.tsx:35`; an F-33 row, so fix it once), so a missed one would otherwise wipe it. ② The total is the
  rows' sum, so lowering it is editing a row, never a refusal; a stale form whose total is under a
  kept split is refused with a reason. ③ Parts reach the box by two routes: the picker's four statuses,
  and `lockedProjectTotals`. ④ Switching project clears the rows. ⑤ Stats read `StitchSession` alone. ⑥ The
  box is a centred dialog at every width, never a sheet, and stays one. ⑦ "The last part stitched" is one
  helper, which S-13 uses too, and the canon's call 14 is its one definition: test the newest session being for
  no part while an older one names a part, a shared session, and no session naming a part at all.
- **Done-when:** test-first: one part, two, some to no part, none; both edit callers keep a split when only the date
  changes; edit and delete leave progress right; another project's part refused; a failed save keeps
  her typing; one split session is one in the sessions count and 230 in the biggest session. The box lists three
  unfinished parts with the last one stitched first, and finished ones only behind its line. The helper, on call
  14's cases: newest session for no part and an older one for March → March; March then finished → the unfinished
  part stitched before it; a shared 150 and 80 → the 150; a shared tie → the earlier part; no session names a
  part → none.

### S-5 A part's progress — **ungated; UI-touching; preview before merge; split 2026-12-28: parts in the session lists are S-5b**

- **Objective:** each part shows its stitches and percentage.
- **Cited specs:** S-0 (S-R3, S-R9) · D-139 ① · SES-012 · canon §2, §3
- **Scope:** the rows' and the open part's progress; the logging box asks when a session takes a part past its size.
- **Traps:** ① An unsized part shows stitches and no percentage. ② Past a part's size warns, never refuses, as the
  project's does.
- **Done-when:** test-first: sized, unsized, past its size, shared session.

### S-5b Parts in the session lists — **split from S-5 2026-12-28; ungated; UI-touching; preview before merge**

- **Objective:** the session lists say which parts were worked on, and earlier sessions can be given to a part.
- **Cited specs:** S-0 (S-R3, S-R9) · D-139 ① · D-141 ⑥ · SES-012 · canon §11
- **Scope:** the "Part" column of `session-table.tsx` on the project's Sessions tab, with "31 sessions logged · 28 for
  no part"; giving earlier sessions to a part, several at once, from "Select".
- **Traps:** ① The Stats page's session history reads a gated query and is
  left as it is: DS-7 drew no parts there. ② `session-table.tsx` also draws the Sessions page, which lists
  every project and was not drawn: ask Beth before the column shows there. ③ Any session can be given to a part,
  one already given to another included, and the whole session goes (canon, call 12). ④ Giving sessions can take a part
  past its size, which warns and never refuses, as the logging box does since S-5: ask Beth where the words go, as no
  drawing shows it.
- **Done-when:** test-first: giving five sessions to a part leaves the
  project's total and every date unchanged; a session shared 150 and 80 between two parts, given to a third, is
  one row of 230 for that part; the project's Sessions tab reads "March 150 · April 80" for a shared session and
  "No part" for one given to none.

### S-6 Finishing a part — **ungated; UI-touching; preview before merge; split 2026-12-29: several at once and the offer to finish the project are S-6b**

- **Objective:** Beth marks a part finished, with a date or without, and it counts in full.
- **Cited specs:** S-0 (S-R4, S-R9) · D-139 ⑩, ⑪, ⑬ · D-141 ② · SES-002, SES-008, SES-011 · canon §3, §6
- **Scope:** "Mark finished" on the open part, which asks for the date in place; "Undo finish"; add or change the
  date; the Parts tab's "· 2 finished" and the violet tick; "2,480 logged in
  sessions, 220 untracked", whose second figure is that part's top-up (canon, call 5); S-R4's top-up.
- **Traps:** ① `recalculateProgress` is private to a `"use server"` file: move it to a plain module, since an export
  there is an endpoint. ② It must run after every write that moves the top-up: finish, undo, a changed size,
  remove, and every session write. ③ **"Total Stitches" on both dashboards sums
  `stitchesCompleted`** (`dashboard-actions.ts:193`, `project-dashboard-actions.ts:160`), so it carries the
  top-ups by itself: keep it so. The Stats page's "Stitches logged" sums sessions, and stays what it says. ④ Completion estimates use it for
  what remains, which is right, and average sessions only (SES-008). ⑤ An unsized finished part tops up
  nothing, and does once she gives it a size. ⑥ A date can be blank, never in the future (SES-002). ⑦ The
  remove dialog gains its line: a finished part's untracked stitches go with it, and progress can drop further, since
  its sessions now belong to no part. ⑧ `finishedAt` is an instant: compare it as her own calendar date (SES-002).
  ⑨ The finish step's photo box is S-9's: until then the step asks for the date alone. ⑩ Safari draws today's date into an empty date box (backlog, design-track
  inputs), so "Clear it if you don't remember the day" must visibly work there. ⑪ Where stitches given to no
  part cover a finished part's shortfall, its top-up is nothing and its line names no untracked stitches: the
  parts' untracked figures always add up to S-12's line.
- **Done-when:** test-first on worked figures, parts of 1,000: 850 logged then finished → 100%, project +150; 150 more
  to no part the next month → +150 again; 5,000 to no part, then five marked finished → still 5,000, and still 5,000
  after S-5b gives them all to one part; twelve finished, none logged → 12,000; S-R4's January and March case → 2,500; a finished part's
  size changed 1,000 → 1,120 → progress follows; undo restores. Both dashboards' "Total Stitches" rise by the
  top-up; averages, this month, this year and biggest session do not move.

### S-6b Finishing several parts at once — **split from S-6 2026-12-29; ungated; UI-touching; preview before merge**

- **Objective:** Beth marks several parts finished in one step, and is offered the project's own finish after the last.
- **Cited specs:** S-0 (S-R4, S-R5, S-R9) · D-139 ⑩, ⑬ · canon §6 and its call 16, "Not drawn"
- **Scope:** "Select" on the Parts tab, which turns the header into "3 selected" · "Finish date (optional)" ·
  "Cancel" · "Mark 3 finished"; S-R5's offer when the last expected part is finished, from here or from S-6's step.
- **Traps:** ① S-R5's offer is not drawn: ask Beth before building it, and it never changes the project by itself.
  ② One write for all of them, inside one `writeThenRecalculate`: `finishPart` does it for one part.
  ③ One date for all, blank or not in the future. Whether a part already finished can be ticked is not drawn: ask with ①.
  ④ An emptied date box must look empty in Safari, as `finish-part-form.tsx` makes it. ⑤ `give-sessions-bar.tsx` is
  the same bar on the Sessions tab.
- **Done-when:** test-first: five of twelve finished in one step with one date, and with none; the project's progress
  is what finishing them one by one gives; one part gone in another tab → none is changed; the offer shows only
  once every expected part is finished, and refusing it changes nothing.

### S-7 Stitches done before the app — **ungated; UI-touching; preview before merge**

- **Objective:** Beth can type how many stitches a project already had, which no screen lets her do today.
- **Cited specs:** S-0 (S-R4, S-R9) · D-139 ⑤ · SES-008 · canon, "Not drawn"
- **Scope:** a box on the chart form for `startingStitches`, new and edit, for any project.
- **Traps:** ① Create writes it and leaves `stitchesCompleted` at 0, and edit ignores it (`chart-actions.ts:112`,
  `:435`; ledger 2026-12-23, "A new chart saved with a starting count"): both recalculate. ② S-R4 already nets it off, so parts
  and the box never count twice. ③ **No drawing places the box:** DesignOS drew only a "Starting stitches" line on
  the project's page (`ChartDetail.tsx:182`), and DS-7 drew neither. Opens by asking Beth (canon, "Not drawn"),
  recommended: on the chart form, under Total Stitch Count.
- **Done-when:** test-first: new and edited projects show it at once; 3,000 typed with three finished parts of 1,000 →
  3,000; averages unchanged; the ledger row resolved.

### S-8 A part's pattern file — **ungated, because `src/lib/actions/storage/` is not touched; UI-touching; preview before merge; split 2026-12-29: many files at once is S-8b**

- **Objective:** a pattern file belongs to a part, is one tap away there, and is still listed with the chart's files.
- **Cited specs:** S-0 (S-R6, S-R9) · D-136 ② · D-140 ⑥ · D-169 · CHF-001, CHF-002 · canon §2, §3, §4, §7
- **Scope:** the file uploads to the chart as today, then an action in `part-actions.ts` gives it to a part; move it;
  the row's file button and "+ File"; the Pattern lines of the open part and of Edit; the Pattern box in "Add part";
  the canon's word for files in the "Add parts" hint and the note after adding, which S-2 left off.
- **Traps:** ① It stays a `ChartFile`, so the digital-copy dot, the kitting line and `deleteChart` keep working.
  ② Nothing in the database ties a file's part to its chart (S-1 ③): the action checks both. ③ Changing
  `addChartFile` instead makes this item gated. ④ The project's page has no Files tab: the chart's files are the
  "Working Copies" card at the foot of the Overview, and a part's file stays listed there. ⑤ **A part can have
  several files** (D-169).
- **Done-when:** test-first: give, move, take away; remove the part and keep the file; another project's file and part
  refused; an upload that lands but is not given to its part is still on the chart, and says so.

### S-8b Many pattern files at once — **split from S-8 2026-12-29; ungated; UI-touching; preview before merge**

- **Objective:** she adds every file she has in one go and picks one beside each part.
- **Cited specs:** S-0 (S-R9) · D-140 ⑥ · D-141 ④ · D-169 · canon §7 (10B, `s=files&v=bypart`)
- **Scope:** the button "Add pattern files" beside "Select" on the Parts tab (her pick, D-169) and the box it opens.
- **Traps:** ① **Files are given by hand** (D-140 ⑥: "can I upload all the parts I have and then assign them to the
  part, rather than needing to rename them?"). Where a file's name says which part it is, that part's picker is
  filled in as a guess she can change, as 10B drew it (D-141 ④), and nothing is saved until she saves. ② A part can
  have several files (D-169): the box adds to what a part has and never takes one away. ③ `uploadWorkingCopy` and
  `savedButNotGiven` (`working-copies.ts`) do the upload and its wording; `givePartFiles` gives one part's files, so
  giving many parts theirs in one save needs its own action, one transaction (S-R8). ④ Three buttons in the header
  row: look at it at 390px.
- **Done-when:** test-first: several files each given to the part picked beside it, in one save; one given to no part
  stays on the chart; another project's file or part refused and nothing given. The guess, which compares names
  ignoring case and everything but letters and digits, keeps two numbers side by side apart, and takes a part's name
  only where no further digit follows it: `february_FINAL.pdf` → February; `chart Part 1 v2.pdf` and `Part 1 (2).pdf`
  → Part 1 and `QTLB-part-12.pdf` → Part 12, never Part 1; `scan0043.pdf` → none; two files naming March → neither is guessed.

### S-9 A part's picture — **gated (`src/lib/actions/storage/`); `/review S-9`; UI-touching**

- **Objective:** each part has its own picture, shrunk and cleaned up as a cover is.
- **Cited specs:** S-0 (S-R6, S-R9) · D-136 ② · D-141 ②, ⑩ · canon §3, §6
- **Scope:** the picture in the open part, large, with "Change photo" (8B); "Add picture" there and in Edit; the
  "Finished photo" box of S-6's finish step. **One picture per part** (D-141 ⑩): her finished photo replaces the
  designer's picture. Rows never show it. The "Add parts" hint gains the
  canon's word for pictures, which S-2 left off.
- **Traps:** ① `processAndStoreImage` knows only covers and sessions. ② Give parts a category of their own: a key
  under `covers/` could be claimed as a chart's cover, then deleted. ③ Clean up on replace, on removing the
  part, and in `deleteChart` before the cascade. ④ Check the key belongs to the part. ⑤ `Project.finishPhotoUrl`
  is another thing, a column nothing reads or writes (ledger, 2026-08-17): leave it alone.
- **Done-when:** test-first: add, replace, remove, remove the part, delete the chart, and no stored object left behind;
  another project's key refused.

### S-10 A part's colours — **ungated; UI-touching; preview before merge; split 2026-12-29: the warnings before a tick is lost are S-10b, a colour not on the project yet is S-10c**

- **Objective:** Beth ticks which of the project's threads, beads and specialty items a part uses.
- **Cited specs:** S-0 (S-R1, S-R9) · D-136 ② · D-139 ③ · D-141 ③ · canon §5, §4
- **Scope:** the colours box, opened by "Choose", with its tick list and "Same as", "All colours" and "None"; the
  Colours lines of the open part and of Edit; the colours choice in "Add part"; the canon's "and its colours" in the
  note after adding, which S-2 left off; "Remove part" says the ticks go.
- **Traps:** ① A colour already ticked keeps its row, and with it the stitches S-11 will put there. ② A save sends what
  changed, never the whole list, so a stale page undoes nothing.
- **Done-when:** test-first: tick, untick, all, same as another part; a colour in six parts is one shopping line;
  another project's supply row refused.

### S-10b A warning before a colour's ticks are lost — **split from S-10 2026-12-29; ungated; UI-touching; preview before merge**

- **Objective:** Beth never loses a part's ticks without being told which parts they were on.
- **Cited specs:** S-0 (S-R1, S-R9) · D-136 ②
- **Scope:** on the project's Supplies tab, removing a colour some part uses asks first and names the parts; deleting a
  thread, bead or specialty item on the Supplies page says that it goes from parts too.
- **Traps:** ① The Supplies tab's remove button has no dialog today (`supply-table.tsx`, `handleDelete`): a colour no part
  uses keeps going in one tap. ② The table is shared with a new chart's supplies step, which has no parts. ③ The
  catalogue's dialog (`supply-catalog.tsx`) is the same cascade from the other end. ④ Part names come from the page's own
  `colourIds` (`PartData`), so no new query is needed on the project's page.
- **Done-when:** test-first: a colour in two parts names both, and Cancel keeps it; a colour in none goes in one tap; the
  catalogue's dialog says so for all three kinds, and only when a part uses the item.

### S-10c A colour not on the project yet — **split from S-10 2026-12-29; ungated; UI-touching; preview before merge**

- **Objective:** a colour added from a part joins the project's list, so Beth never enters it twice.
- **Cited specs:** S-0 (S-R1, S-R9) · D-136 ② · D-141 ③ · D-150 · canon §5
- **Scope:** under the colours box's tick list, "A colour not on the project yet": a search by number or name, with "It
  joins the project's Supplies list too, so you never enter a colour twice."; and the box opening on a project with no
  colours, which S-10 leaves at "No colours on the project yet".
- **Traps:** ① A colour already on the list is ticked, never added twice. ② The project's search lists every match by
  brand (D-150): use the same list and order (`supply-search-list.ts`, `search-order.ts`), never a second search. ③ The
  box is not a form, because Edit opens it from inside its own. ④ In Edit nothing is saved until "Save", so a colour added
  there needs a decision: on the project at once, or with the form.
- **Done-when:** test-first: add an existing colour, add a new one, add one already on the list (ticked, no second row); a
  refused add keeps her ticks; the Supplies tab shows the colour.

### S-11 Stitches per colour, per part — **gated (`src/lib/queries/stats/thread-insights.ts`); `/review S-11`; UI-touching; split 2026-12-29: the kitting percentage is S-11b**

- **Objective:** where a pattern gives a colour's stitches part by part (VOC-012), Beth types them there and the skeins
  follow.
- **Cited specs:** S-0 (S-R2, S-R9) · D-139 ③ · D-141 ③, ⑤ · VOC-012 · KIT-005 · canon §5, §10
- **Scope:** a stitches box on each ticked colour in S-10's colours box, always there and never required (canon,
  call 8); "so far" on the project's supplies and on the shopping list, with its line saying why.
- **Traps:** ① A colour's own number wins; blank, it is its ticked parts' sum, "so far" until each is counted and every
  part she expects is in (D-170 ②). ② The
  need is worked out on the client and saved as sent (`supply-actions.ts:935`), while the reworks skip a count
  of 0 (`thread-need-rework.ts`): both sides must see the parts' sum. ③ Three readers of the raw
  count: `thread-insights.ts:24`, `charts/[id]/edit/page.tsx:36`, `supply-actions.ts:284`. ④ A need typed
  by hand is never recalculated. ⑤ A colour with no count anywhere keeps today's need of 1. ⑥ "So far"
  reaches the shopping list, or she under-buys. ⑦ The list already has a partial mark, "+ unknown"
  (`quantity-control.tsx`, THR-011), which is never fulfilled and never clamped: "so far" behaves the same
  (canon, call 11). A figure that is both reads "+ unknown", with the "so far" reason on the line below (D-170 ①).
- **Done-when:** test-first on worked figures: 420 and 260 give the skeins of 680; a typed 700 wins; one part uncounted
  reads "so far" on the project and the shopping list; a hand-typed need survives; removing a part reworks
  the need.

### S-11b A "so far" colour in the kitting percentage — **ungated; UI-touching; preview before merge; split from S-11 2026-12-29; built on S-11 merged**

- **Objective:** a colour whose need is only "so far" adds nothing to the kitting percentage, so a project never reads
  100% kitted while the shopping list still wants more of it.
- **Cited specs:** D-170 ③ (2026-12-29): "Nothing until it's known (Recommended)" · KIT-005, KIT-007, KIT-008 · S-0 (S-R2)
- **Scope:** `summariseProjectSupplies` (`src/lib/queries/project-supplies.ts`) and everything that reads its rollup: the percentage,
  the gallery card's dots and "Kit up first", and the Supplies tick in the Overview's Kitting Checklist. The fact is recorded through `/stitch-fact`, beside KIT-007.
- **Traps:** ① The rollup groups rows in the database and never sees a part, so a "so far" line has to be found by a read of its own
  and taken out of what is in hand; the whole table must not come back to be counted in code. ② The rule is
  `colourStitches` (`src/lib/utils/colour-stitches.ts`): a count of her own, or a need she typed, is never "so far", and
  neither is a colour with no count anywhere. ③ `shopping-cart-actions.ts` hands `canKitUpFirst` the rows without their "so far", so
  the shopping page's "Kit up first" must change with the gallery's; `overview-tab.tsx` hands `areSuppliesReady` the same bare rows. ④ A formal kit's floss is in hand whatever is known (KIT-008).
- **Done-when:** test-first against a real database: fabric, three threads bought and one "so far" with its skeins in hand read
  80%; counting its last part makes it 100%; a SAL with parts still to come stays below 100%; "Kit up first" is offered on the gallery
  and the shopping page alike, and the Overview's Supplies tick waits with them; a formal kit is unchanged.

### S-12 Parts finished, on Stats — **gated (`src/lib/queries/stats/`); `/review S-12`; UI-touching**

- **Objective:** the Stats page shows how many parts Beth has finished, all time and this year, apart from finished
  projects, and says how many of her stitches were never logged.
- **Cited specs:** S-0 (S-R4, S-R9) · D-139 ④, ⑭ · D-141 ⑧, ⑨ · canon §13
- **Scope:** a fifth Lifetime card on the Overview tab, "Parts finished", with this year's figure under it (14A);
  on the Records tab, under "Stitches logged" (`records-overview.tsx`), "plus 3,000 untracked": S-R4's
  top-ups and S-7's starting stitches together, which is every project's `stitchesCompleted` less its
  sessions (S-R4). Nowhere else: the averages carry no such note (D-139 ⑭).
- **Traps:** ① A part with no finish date counts in all time only. ② "Completed" is unchanged. ③ The card row is four
  wide today (`lifetime-counters.tsx`, `grid-cols-2 sm:grid-cols-4`): five need the canon's grid, five across
  on a wide screen, three on an iPad, two on a phone with the fifth filling its row. ④ With no sessions at all, that screen shows "No records yet" and
  neither figure: leave it so. ⑤ With nothing untracked, no line.
- **Done-when:** test-first: dated, undated, last year's; completed projects unchanged; 42,500 logged and 45,500 on
  the dashboards → "plus 3,000 untracked", and the two always add up; none untracked → no line; averages
  unchanged; preview seen.

### S-13 The reminders on a project's page — **ungated; UI-touching; preview before merge; from DS-7's canon**

- **Objective:** opening a project, Beth sees which parts are finished and how far along each one is, and has the
  part she last stitched on top with its pattern one tap away.
- **Cited specs:** S-0 (S-R2, S-R9) · D-140 ① · D-141 ① · canon §1, §9
- **Needs:** S-4 (the last part stitched, the logging box), S-5 (percentages), S-6 (finished), S-8 (the file), S-9
  (a finished part's picture in its square).
- **Scope:** the "Parts" card, first on the Overview: the count line, a square per part with its percentage under
  it, "See all parts"; the "Last stitched" strip between the hero and the tabs, with "Open pattern" and "Log
  Stitches".
- **Traps:** ① "The last part stitched" is S-4's helper, never a second rule. ② No session names a part: no strip,
  and no "Last stitched" line in the card. ③ "To go" counts against the expected number, or against the parts
  entered where there is none or where more are in than expected: never a negative figure (canon §9). ④ No percentage under a part with no size or one not out yet. ⑤ "Open pattern"
  is left off when that part has no file (D-171). ⑥ A project with no parts has
  neither the card nor the strip. ⑦ "Log Stitches" opens S-4's box on this project.
- **Done-when:** test-first: twelve parts, two finished → "2 of 12 finished · 10 to go"; a SAL with 3 of 12 in and
  two finished → "· 9 not out yet" and nine dashed squares; a trio with no expected number → "0 of 3 finished · 3
  to go"; a part with no size → no percentage; the strip names the part of her newest session and opens its
  file; no sessions → no strip; twelve expected with fourteen in and two finished → "2 of 14 finished · 12 to go"
  and no "not out yet"; a project without parts is unchanged; preview seen at phone width.

### S-14 Parts on the cards elsewhere — **ungated; UI-touching; preview before merge; from DS-7's canon**

- **Objective:** the gallery, What's Next and the dashboards say how a project's parts stand without opening it.
- **Cited specs:** S-0 (S-R2, S-R9) · D-141 ⑦ · canon §12
- **Needs:** S-6 (finished).
- **Scope:** one line, "2 of 12 parts finished", on the gallery card and on the dashboards' Currently Stitching
  cards (`currently-stitching-card.tsx`); one on the What's Next card, "12 parts" or "3 of 12 parts in".
- **Traps:** ① What's Next is a tab of Pattern Dive and lists projects not started yet, and started ones marked "Kit up
  first" (`pattern-dive-actions.ts`), so its line says how many parts there are, never how many are finished. ② The gallery's line shows on a project
  being stitched or on hold and on no other status (canon, call 13; D-172). ③ The count rides on the query that already feeds
  each card: no query per card, and never the parts themselves, since `/charts` loads everything at once
  (backlog, design-track inputs). ④ Find every card that lists a project being stitched on both dashboards;
  `main-dashboard.tsx` is the one known. ⑤ A figure that can only come from `src/lib/queries/stats/` makes this
  item gated: stop and say so.
- **Done-when:** test-first: a project being stitched with parts → its line; one without parts → the card
  unchanged; one with parts and not started → no line on the gallery; What's Next for twelve, a SAL with 3 of
  12 in and a trio; twelve expected with fourteen in → "of 14" on the gallery and "14 parts" on What's Next; each
  dashboard card; preview seen.

### S-15 The colours-box tests that fail now and then — **from `/stage-review S`; ungated; tests only; nothing visible**

- **Goal:** two tests read the screen before a save has settled, and fail on a busy machine while the app is
  right. They turned main red on 2026-12-30. A check that fails by chance teaches every session to run it again,
  which is how a real failure gets through.
- **Evidence:** main's run 52799383445 (S-14's merge, 2 of 5,725): in
  `src/components/features/charts/project-detail/parts-tab-colours.test.tsx`, "only ticks a colour that is on the
  project already" read "Adding..." where it expected the message (`:547`), and "holds Done on a figure no count can
  be" threw "clear() is only supported on editable elements" (`:423`): the box was still held by the save before
  it. Ledger, 2026-12-29 row for this file: its third sighting, and its first of the second test. S-14 did not
  touch the file; it passes three runs in a row on a quiet machine. The pending state is `isPending` in
  `add-colour-field.tsx`; two tests above the first one, `await colours.findByRole("status")` waits, and is the
  pattern.
- **Standard:** the tests change and nothing else: no app code, no title changed, no assertion loosened or dropped
  (`test-removal.md`). Wait for what Beth would see (`findBy…`, or the box enabled again), never for a length of
  time. Read the whole file for the same shape, an assertion or typing straight after a click that starts a save,
  and fix each one found.
- **Done-when:** both tests wait for the settled screen; the file passes twenty runs in a row while the whole suite
  runs beside it; the ledger row is resolved.

### S-16 A finished part with only a width × height tops up nothing — **from `/stage-review S`; ungated; no screen changes, the figures do**

- **Goal:** marking a SAL's frame finished must not count the whole design as stitched. Today it does, and the
  project reads 100% with eight parts to go.
- **Evidence:** D-173 (Beth, 2026-12-30), picked as put to her: "A finished part with only a width × height still
  reads 100% and shows as finished, but adds no untracked stitches to the project: only what you logged counts. The
  moment you give it a real stitch count, the top-up applies as usual." It carries D-163 (2026-12-28), "only real
  stitch counts add up", from the total to the top-up; VOC-013 is the frame. The code: `partTopUps` in
  `src/lib/utils/part-top-ups.ts` sizes a part with `partSize(part).count`, which falls back to width × height, for
  the shortfall and for "logged past its size". The same sizing is read by `topUpChange`
  (`src/components/features/sessions/over-total.ts`, the question asked before a save), by the part row's
  "untracked" line and by `whatElseChanges` in `remove-part-dialog.tsx`.
- **Standard:** S-R4, with its second step reading "a part's shortfall is its **stitch count** less what was logged
  to it". One helper says what a part can be topped up to, and every reader above uses it. The reviewer's reading
  in D-173, not Beth's words: such a part is also never "logged past its size" in step 3. A part's own row is
  unchanged: its width × height is still its size and its percentage until it is finished (SES-012), and finished
  it reads 100% (SES-011). S-R4's wording in S-0 follows; the fact is recorded through `/stitch-fact`, beside SES-011.
- **Traps:** ① `part-top-ups.test.ts`, "sizes a part by width × height when it has no count", pins the old rule.
  Changing it rests on D-173, and the commit carries the trailer (`test-removal.md`). ② The parts' "untracked"
  figures must still add up to the Stats page's line (S-6 trap ⑪). ③ **One field carries both sizes today:**
  `LoggingPart.size` (`logging-parts.ts`) is `partSize(part).count`, and `over-total.ts` reads it for the top-up
  (`topUpChange`) and for the part's own past-its-size question (`partPastSize`). Only the first changes: a part
  of 45 × 40 still asks at 1,800, and `session-parts.test.ts`, "gives the logging box each part's figure and its
  size, by either list", stays as it is.
- **Done-when:** test-first, on the example S-3's brief worked for D-163, against a real database: project 200 × 300, nine expected, a frame
  sized only 200 × 300 with 9,000 logged and marked finished, eight parts of 5,000 → progress 9,000 of 60,000; the
  frame reads finished and 100% with no untracked line; Stats shows no untracked stitches; a further 5,000 logged to
  part 2 raises no past-100% question. The frame then given a count of 10,000 → its line reads "1,000 untracked",
  progress rises by 1,000 and the total is 50,000. A part sized only 50 × 60 with 3,500 logged covers no other part's shortfall. S-R4's five worked cases and
  S-6's done-when figures are unchanged.

### S-17 The removal boxes say everything that changes — **from `/stage-review S`; ungated; UI-touching; preview before merge**

- **Goal:** S-R6 promises that the box Beth confirms a removal in "says all of that". Three items each added a
  line and none added the total's, so it can tell her nothing else changes while her project's total drops.
- **Evidence:** S-R6: "Removing a part keeps its sessions' stitches on the project and its file on the chart. Its
  picture and colour ticks go, and a total, a top-up or a skein need that came from it changes. The dialog says
  all of that." As built:
  - `remove-part-dialog.tsx` (`whatElseChanges`) ends on "Everything else on the project stays as it is." It is
    not given the chart, so with her own count blank and three parts of 1,000 it says so while the total goes
    3,000 → 2,000, and with "parts expected" at 3 while it falls back to width × height. On a part with ticks the
    same sentence is followed by "Its colour ticks go too". No line says the part's sessions stay on the project.
  - Taking a part off a project whose expected parts were all in turns each part-counted colour back to "so far"
    and lowers the kitting percentage (D-170 ②, KIT-009); the box speaks of colours only when that part had
    stitches typed.
  - `supply-table/remove-supply-dialog.tsx` and the catalogue's `designers/delete-confirmation-dialog.tsx`
    (`supply`) name the parts a colour comes off and not the stitches typed for it there, which go with the ticks.
    S-11 gave "Remove part" that sentence and not these two.
  - `overview-tab.tsx` puts "Auto-calculated from N sessions" under "Completed", which since S-6 and S-7 is also
    starting stitches and top-ups.
  - `parts-tab.tsx` shows the "12 parts added" note whenever the number just added equals the number of parts, so
    add twelve, remove one, add one brings it back.
- **Standard:** every line shows only when it is true of that part or colour (S-2 trap ③), and the total line comes
  from `chartTotal` before and after, never a second rule. The words are the builder's, shown to Beth on the preview.
  The canon follows in the same PR where it gives a box's words, and four stale lines in
  `docs/design/screens/parts.md` are corrected with it: §2's header lists "Select" and "Add part" without "Add
  pattern files" (D-169, its own §7); §10 says "Every chart has a width × height" three lines under D-165's chart
  without one; §4 says Stitching Progress shows "first" and §9 says the Parts card is first, which is what is built;
  and the build-time asides ("this line said 9 until S-4", "A control whose item has not landed…") go.
- **Done-when:** test-first: a trio with a blank count and three parts of 1,000, one removed → the box says the
  total goes from 3,000 to 2,000; her own count typed → no total line; three expected and three in, one removed →
  it names the width × height figure the total falls back to; "Everything else … stays" never sits beside a line
  that says something changes; a part with sessions says their stitches stay on the project; a colour with 420 and
  260 typed on two parts says those go, from the project's Supplies tab and from the catalogue; the Overview's
  caption is true for a project with a top-up or starting stitches and unchanged for one with sessions alone; the
  "added" note does not come back; the canon's four lines; preview seen.

### S-18 The keyboard's place on the Parts and Sessions tabs — **from `/stage-review S`; S-18b split off (2026-12-30, the size check: touch and long text); ungated; UI-touching; preview before merge**

- **Goal:** Beth uses the app in Safari on a Mac, an iPad and an iPhone. Where a button replaces itself the
  keyboard's place is lost.
- **Evidence:** the Impeccable audit at `/stage-review S`, read from the code; **each seen in WebKit at S-18**:
  - Focus is dropped, with nothing handing it on, at "Select" and "Cancel" on Parts (`parts-tab.tsx`,
    `finish-parts-bar.tsx`) and on Sessions (`project-sessions-tab.tsx`, `give-sessions-bar.tsx`); "Mark finished"
    opening the finish step and its Save or Cancel (`part-row.tsx`); Edit's Save or Cancel; "Clear date", which
    removes itself (`finish-date-box.tsx`); "See all parts" (`parts-card.tsx`). `part-amount-rows.tsx` hands focus
    on for the logging box's "more parts" line, and is the pattern. S-18 found "Undo finish" does it too.
- **Standard:** the canon's layout is unchanged, and no colour or typeface is touched. Look in WebKit at 390, 820
  and 1280.
- **Done-when:** test-first, by `toHaveFocus`: after "Select" the bar has focus, its first control the next Tab,
  and after "Cancel" or a finished step "Select" has it again, on both tabs; the same for the finish step, Edit,
  "Clear date" and "See all parts"; two sessions on one date have tick boxes a screen reader can tell apart;
  preview seen. **Changed at S-18:** the brief first asked for the bar's first control itself. On Parts that is an
  empty date box, in which Safari draws today's date while it has focus (D-23), so the bar, the finish step and
  the date's group take it, as the logging box's rows do.

### S-18b Touch and long text on the Parts and Sessions tabs — **split from S-18 (2026-12-30, the size check); from `/stage-review S`; ungated; UI-touching; preview before merge**

- **Goal:** Beth uses the app in Safari on a Mac, an iPad and an iPhone. Three pickers make an iPhone zoom in, some
  links are a single line of text to tap on an iPad, and a long name can run out of its box.
- **Evidence:** the Impeccable audit at `/stage-review S`, **read from the code and not seen on a screen**:
  - Three pickers are 14px at every width: `add-pattern-files.tsx`, `add-parts-dialog.tsx`,
    `give-sessions-bar.tsx`. The app's `Input` is `text-base md:text-sm` so that iPhone Safari does not zoom.
  - `min-h-11 md:min-h-0` on a bare text button (`part-row.tsx`, `part-picture.tsx`, `parts-card.tsx`) leaves a
    20px line from 768px up, and an iPad upright is 820px. The Colours links wrap with no gap between rows.
  - "<file name>: Upload failed…" has no wrapping in `part-edit-form.tsx`, `add-part-dialog.tsx` and
    `finish-part-form.tsx`; `add-pattern-files.tsx` has `wrap-anywhere`.
- **Standard:** the canon's layout is unchanged, and no colour or typeface is touched (DS-1's; the audit's contrast
  figures are in the backlog under it). Look in WebKit at 390, 820 and 1280.
- **Traps:** ① Every line above was read, not seen: check each on a screen first, and drop one that does not
  happen, saying so in the PR.
- **Done-when:** the three pickers do not zoom the page on an iPhone; each link in the open part is 24px tall or
  clear of its neighbour at 820px; a 60-character file name with no space wraps in all three error lines; the
  buttons of "Remove part" and "Remove colour" are 44px on a phone, as the stage's others are; a 200-character
  part name in a box's title stays clear of its close button; preview seen.

### S-19 The Parts card shows a part's small picture — **from `/stage-review S`; ungated while `src/lib/actions/storage/` is not touched; UI-touching; preview before merge**

- **Goal:** S-9 makes and stores a small copy of every part's picture, and nothing shows it. The Overview's
  squares load the full-size picture for a 36px square, so a SAL with twelve finished photos loads twelve.
- **Evidence:** `thumbnailKey` is written at `storage/part-picture.ts` and `storage/image-storage.ts`, and read only
  by the clean-up and the ownership check. `src/app/(dashboard)/charts/[id]/(detail)/page.tsx` signs `pictureKey`
  alone; `parts-card.tsx` and Edit's small preview draw from it. A cover already has the two (`coverThumbnailUrl`).
- **Standard:** the page signs the small copy through the function it already calls. A change inside
  `src/lib/actions/storage/` makes this item gated: stop and say so. The look is unchanged.
- **Done-when:** test-first: the Parts card's squares use the small copy, and the full picture where a part has
  none; the open part's large picture is still the full one, and so is Edit's preview (D-174: the small copy is cut
  square, and Edit shows the whole picture); preview seen.

### S-20 Tests for what the stage relies on — **from `/stage-review S`; S-20b split off (2026-12-30, the size check: where items meet); ungated; tests only; nothing visible; runs after S-16**

- **Goal:** the stage's tests are strong item by item. The review took lines out and found some no test notices.
  The code is right today; this is what keeps it right.
- **Evidence:** each found by taking the line out, or by reading both ends, at `/stage-review S`:
  - (a) `giveSessionsToPart` (`session-actions.ts`): `writeThenRecalculate` swapped for a bare transaction and all
    5,725 pass. `part-finish.test.ts`, "never counts 5,000 twice", is 5,000 before the give and after.
  - (b) `part-top-ups.ts`, the guard that skips a part with no size in "logged past its size": removed, all pass.
  - (c) the same file's tie-break by the moment she marked a part, for two finished on one day: removed, all pass.
  - (d) `holdProject` in `changePartColours` and `changePartPicture` (`part-actions.ts`) and
    `updateProjectSupplyQuantity` (`supply-actions.ts`) can each be deleted. `part-pictures.test.ts`, "two are saved
    at the same moment", cannot see it: the embedded database has one connection (`stats-database.ts`, `max: 1`), so
    two transactions run one after the other whatever is held. `part-actions.test.ts`, "a write that moves the
    project's progress holds the project first", pins the others by the order of calls.
  - (e) `shopping/project-accordion.tsx`'s "so far" (S-11) has no test; the other two shopping views do.
  - (f) `stats/page.tsx` hands `untrackedStitches` to `RecordsOverview`, which `page.test.ts` replaces with nothing:
    `untrackedStitches={0}` passes everything and "plus 3,000 untracked" never shows.
  - (g) `supplies-tab.test.tsx`, "shows a plain figure once each is counted, or she types her own", renders only
    the typed case.
  - (h) `server-action-adapter.test.ts` expects `threadNeed(5000, …)`, the code's own sum (D-65: "an expected value
    comes from somewhere other than the code under test").
- **Standard:** tests only. **A new test that fails on today's code is a finding: stop and say so, never bend the
  test.** Figures are worked by hand. Each pin is shown to fail with its line taken out, as `/review S-12` did,
  and the line put back. `docs/TESTING.md` gains one sentence: the embedded database is single-connection, so a
  claim about two saves at once is pinned by the order of calls.
- **Done-when:** (a) 850 logged and finished → 1,000; 150 for no part the next month → 1,150; that session given to
  the part → 1,000, the part "1,000 logged" with nothing untracked. (b) A of 1,000 finished with nothing logged, B
  with no size and 400 logged earlier → A's top-up is 1,000. (c) two parts finished on one day, the earlier-marked
  one covered first. (d) to (h) each pinned.

### S-20b Tests where the stage's items meet — **split from S-20 (2026-12-30, the size check); from `/stage-review S`; ungated; tests only; nothing visible**

- **Goal:** the review found no test in which several of the stage's items meet. The code is right today; this is
  what keeps it right.
- **Evidence:** S-R4 and S-R6 (`npm run -s brief S-0`) give the sums and what a removal takes. The rulings behind them:
  - SES-011, a finished part of 1,000 with 850 logged reads 100%: _"Yes, finished means finished."_ The top-up is in
    her lifetime stitches _"since I stitched them, just forgot to log a session?"_, and in no figure tied to days.
  - D-170 (2026-12-29), a colour counted in all 3 parts that are in, of a SAL's 12, still reads "so far": _"Yes, until
    all 12 are in (Recommended)"_.
  - The writes the cases cross: `removePart`, `finishPart`, `changePartPicture`, `givePartFiles` and
    `changePartColours` (`part-actions.ts`), `createSession` and `updateSession` (`session-actions.ts`), and the chart's
    edit, which saves "parts expected" (`chart-actions.ts`). `part-finish.test.ts`, `part-pictures.test.ts` and
    `so-far-kitting.test.ts` already set up most of what they need.
- **Standard:** tests only, against the real database (`docs/TESTING.md`), in `src/__tests__/` (S-R8). **A new test
  that fails on today's code is a finding: stop and say so, never bend the test.** Figures are worked by hand. Each
  test is shown to fail with a line it rests on taken out, and the line put back.
- **Done-when:** five cases, each its own test:
  - a part removed that was finished with 850 of 1,000 logged, a picture, a file, and black counted 420 beside
    February's 260 → progress 1,000 → 850, the file on the chart with no part, the need 3 → 2 skeins, both stored
    pictures gone, Stats untracked 150 → 0 and parts finished 1 → 0;
  - "parts expected" set to 12 on a fully kitted project with part-counted colours → below 100%, "Kit up first" on
    the gallery and the shopping page alike, and blank again → 100%;
  - starting stitches 2,500, three parts of 1,000 finished, then a session of 300 dated the day after the last
    finish → 3,300 on the project and both dashboards, Stats 300 logged and 3,000 untracked;
  - a session shared 150 and 80, the first part finished (1,080), the second removed → 1,000;
  - a part of 1,000 finished with nothing logged, then 300 for no part the day after (1,300), that session's date
    moved to before the finish → 1,000.

### S-21 Small faults in the part and session writes — **from `/stage-review S`; ungated; nothing visible but two messages**

- **Goal:** five small faults in the stage's own writes. None loses anything Beth would see today with one tab
  open; each is a place where two tabs, or an odd row, get a wrong answer or a blank one.
- **Evidence:** read in the code at `/stage-review S`, none reproduced on a screen:
  - `countStitches` (`src/lib/actions/part-colours.ts`) is a raw SQL statement with no safety comment. Security
    checklist §3: "No raw SQL without an ownership check and a safety comment". Nothing is exposed: every value is
    a bound parameter and both callers have checked the part and project are hers. The stage's other two raw
    statements carry one (`project-progress.ts`, `session-actions.ts`).
  - `finishPart` (`part-actions.ts`) also serves "change the date", so "Mark finished" with the date blank, sent from
    a tab loaded before another tab finished that part with a date, clears the date. `finishParts` refuses this
    case: "its own date would be replaced unseen".
  - `keepOwnCount` and `followPartsSum` check `stillAsSeen` and then write, with nothing held between the two.
  - `updatePart` is sent a part's name and size whole, so an Edit left open can blank a size set in another tab.
    Files and colours are sent as what changed (S-10 trap ②).
  - `createSession` and `updateSession` check a session's parts before the transaction opens, so a part removed in
    between meets the database's own refusal (S-1) and reads "Failed to update session". `giveSessionsToPart` on a
    session of 0 stitches fails the same way, since a split of 0 is refused; the form has always asked for at
    least 1, so such a row would have come in some other way.
- **Standard:** S-R8. Each refusal says what happened in the words its neighbours use ("no longer on this
  project"), and a refused write changes nothing and refreshes nothing.
- **Done-when:** test-first: the comment; a part finished in another tab with a date keeps it when a stale "Mark
  finished" arrives, and "change the date" still works; "Keep" and "Use" hold the project, pinned by the order of
  calls; a stale Edit that changes only the name leaves a size set elsewhere alone; a part removed mid-save and a
  session of 0 each get their own message.

## Stage G — shared projects: separate projects, one lot of supplies (created by the 2026-12-27 `/plan-feature sharing`; Beth's rulings D-136, D-148)

**What Beth gets:** projects she picks can be **shared projects**: each keeps its own chart, status,
sessions and place in the finished count (D-136 ③), and together they have one supply list, bought and
ticked once, and may sit on one piece of fabric. Her Day of the Dead trio, cut apart when stitched, is
the first. A project that shares with nothing looks and works exactly as it does today.

**Order (Beth's ruling D-184, 2026-12-31: "Supplies first (Recommended)"):** DS-8 → DS-8b → G-1 → G-2 → G-2b → G-3,
then the supplies side G-9 → G-10 → G-10b → G-16 → G-11 → G-11b → G-12 → G-13 → G-14, then G-15, then the fabric side
G-4 → G-8. DS-8 goes first because a layout can ask for a column and a second migration is a second `/review`.
The fabric side was first only while the supplies side waited for S-11, which changes how a colour's
stitches are counted and what the shopping list marks; Stage S was sealed on 2026-12-30, and the shared
supply list is where her colours go (D-179 ⑤). Until G-6b a piece of fabric holds one project, as today.
Nothing here blocks her adding charts: the
trio goes in as three projects today. **It arrives in steps, and every step's figures are true:** from
G-2 the three are grouped and named; the screens read the shared need one by one from G-10 to G-14,
and until a screen's item lands it shows each project's own figures as today. A have is never kept in
two places (G-R4), so nothing she buys or ticks in between is lost.

**Out of scope, and Beth knows:** the app judging whether several designs fit one piece (D-148 ④; her
later wish for a best-fabric finder is in `backlog.md`). A stash count of skeins she owns, which the
plan (§4.2) leaves out.

**Reviewed before any code** by a fresh reviewer, as she asked of Stage S (D-139 ⑧): three blockers and
eleven fixes, all worked in here. The blockers: a have kept with the group lost or double-counted
skeins when a project joined or left; a typed shared need could under-buy after a project joined; and
purchases ticked between two items would have been ignored.

### G-0 The rules every Stage G item keeps — not an item; read with `npm run -s brief G-0` before any of them

**Beth's rulings, D-148 (2026-12-27), in her words.** Where her answer was an option's label, what the option said
follows it, in short.

- **① Who shares:** "Any projects I pick (Recommended)": she chooses the projects one by one, from one
  series, several or none; a series stays what it is.
- **② One cut off:** "Nothing changes (Recommended)": the piece stays on record for every project on
  it, finished ones included; she can edit its size by hand and the app never asks.
- **③ Shopping:** "One entry for the set (Recommended)": one line per colour, one need and one have for
  all the projects together, the designs' thread added first and rounded up once; each project's own
  Supplies tab "would still list its colours, marked as shared with the set".
- **④ Fit:** "We can go with the first option for now, but I would like to build a feature later that
  sorts out the best fabric for a project - single piece or shared." The first option was "I choose, app shows
  sizes (Recommended)": the app lists each design's stitched size at the piece's count beside the
  piece's own size and gives no verdict.
- **⑤ Fabric:** "Yes, allow both (Recommended)": shared projects always share their floss; for fabric,
  one piece for all of them or a piece each.
- **⑥ The need:** "Add up, my number wins (Recommended)": where a chart gives no stitches per colour the
  lines are added together, and she can type the shared need, which the app then keeps. It may ask for
  more than she needs, never less.
- **⑦ Beads and specialty items:** "Share everything (Recommended)": one need and one have for every
  kind of supply.
- **⑧ The word:** "Shared projects", typed by her over "Set", "Shared set" and "Group".

**The rules.** An item cites these by number. Where one is the planning session's call and not her
ruling it says so, and DS-8 puts it to her.

- **G-R1 What is shared and what is not.** Each project keeps its chart, status, sessions, progress,
  parts, strands, over-count, waste and stitches per colour. Shared: the need and the have of every
  supply line. **Which shared colours a project uses is a tick on its own line** (the canon's call 4,
  D-183 ②): unticking keeps the line, with its stitches and its have, and marks it not in use; a
  colour the project has no line for reads as unticked too, and ticking it makes the line. **Every
  reader of a project's supply lines skips a line not in use,** with the exceptions `docs/ARCHITECTURE.md`
  gives ("Supply lines a project does not use", the rule's home; D-187), Stage
  G's or not: G-16 finds them by search, before G-11b lets her untick (known on 2026-12-31:
  `queries/stats/thread-insights.ts`, which is review-gated, `project-dashboard-actions.ts`, and a
  part's colours in `part-colours.ts`). The
  session's calls: a project is in one group at most; a group of one is allowed; a
  group left with no project is deleted.
- **G-R2 The word on screen is "Shared projects"** (⑧), never "set" or "group", which are this plan's
  working words and the code's. She names each one. DS-8 settles how the words read in each place.
- **G-R3 A shared line's need.** One line per supply any project in the group lists, ticked or not.
  **Only ticked lines count in the need** (the session's call, D-183 ②): a supply with none ticked reads "Not in any
  project" and needs nothing (13A, D-181).
  1. Worked out, for a thread: the lines whose need comes from a stitch count are added **before
     rounding** and rounded up once (③), with one floor of 1; every other line (typed on its project,
     or with no stitch count) adds its own need on top. Each line is worked at its own project's
     count, strands, over-count and waste. For a bead or specialty item: the projects' needs added up
     (⑦). Adding before rounding can never come to less than the thread needs.
  2. A need she types for the group wins (⑥), and the app keeps the worked-out figure it was typed
     against. **While the worked-out figure is no higher than that, hers stands. When it rises** (a
     project joins, a project adds the colour, a stitch count goes up) **the line shows both and counts
     the larger until she keeps one**, so it never asks for less than it should (⑥). The session's
     call, after the parts' kept sum (`Project.partsSumKept`, D-142 ②).
  3. A line whose need is unknown (THR-011) makes the worked-out figure unknown: shown as unknown and
     counted as still to buy (KIT-007) until she types one. Hers, once typed, stands until the figure
     becomes known and is higher.
  4. What she typed for a supply goes when the last line listing it goes, ticked or not: she removed
     the colour from the shared list, its last project left or was deleted, or sharing stopped.
     Unticking removes no line, so a colour in no project keeps what she typed (13A; corrected at
     DS-8's fourth sitting, D-181 and D-183).

  Worked by hand, DMC at her 24-inch cut (THR-008, THR-016: 13 cuts of 21 usable inches, 273 a skein),
  14 count, 2 strands, 20% waste: 500 stitches is 500 × 2 × 1.2 ÷ (14 × 273) = 0.314 of a skein. Three
  projects with 500 each are 0.942 together, **1 skein**, where their own lines read 1 each. With 900
  each, 1.695 together, **2**, where their own read 3. Two with 500 each and one typed "2" on its
  project: 0.628 → 1, plus 2, **3**. Two lines with no
  stitch count, each typed "2" on its project, are 4 worked out; she types 3 for the group; a third
  project joins with a line typed "2": worked out is now 6, above the 4 hers was typed against, so the
  line shows her 3 and the app's 6, and counts 6.

- **G-R4 A shared line's have is its projects' own haves added up, and is kept nowhere else.** Every
  line counts, ticked or not: an unticked line keeps the skeins recorded on it, takes no part
  in a share-out while a ticked line exists, and is the last drawn down (the session's calls, D-183 ②). So
  joining, leaving and ending move nothing and lose nothing: a project leaves with what its own ticked
  lines hold. **One exception, Beth's ruling D-183 ③ (2026-12-31): "Stays with the Trio (Recommended)".**
  Skeins on a leaving project's unticked line stay with the group, moved in the same transaction (the
  canon's §11 says where, and what the box says when sharing stops and no project uses the colour);
  deleting the project's chart leaves them the same way (D-188, 2027-01-01). A have typed for the shared line is shared out across those lines: each filled to its own need,
  known needs first; what is left over goes to a line of unknown need, which has no ceiling, and
  otherwise onto the first line; taking away works back the same way. The limit is on the total,
  against the shared need, and not on each line (G-10); a supply no project is ticked for has no limit,
  and its have is what she types (the session's call, 2026-12-31). The screens show the one total. (The session's
  call, and the review's fix for a have that was lost or counted twice. `supply-overview.tsx` shares a
  typed total out known needs first today, and drops what is left over.)
- **G-R5 Every project in the group counts,** finished or not, in a shared line's need and have: what
  she bought for the finished one is in the same total. The group leaves the shopping list when every
  project in it is finished. (Both the session's calls.)
- **G-R6 Fabric.** Since G-4 a piece can hold several projects. Where a piece already on another
  project is refused today (adding or editing a chart, Pattern Dive), it still is, unless the two are
  shared projects together; the fabric form, which today moves a piece from one project to another,
  still does for projects that do not share. Each project has at most one piece, and its thread needs
  are worked at that piece's count as today. **Leaving or ending changes no fabric link**: every project
  keeps the piece it is on (②). No verdict on fit for a piece with more than one project (④); FAB-006,
  FAB-007 and FAB-009 govern a piece offered to one project, unchanged. (Sharing a piece only between
  shared projects, and keeping the links on leaving, are the session's calls.)
- **G-R7 A formal kit cannot be shared** (KIT-008: "Kits are kitted up with fabric and floss already").
  Adding one is refused with a sentence saying why, and so is marking a shared project's chart a formal
  kit (the session's call).
- **G-R8 Kitting.** A shared project's kitting figures count its own ticked lines once each (KIT-005), each
  judged by the shared need and have, and a have above the need is one line in hand, no more. Its
  fabric is its own link. Kitted stays a status she sets (KIT-006). The session's call, with what
  follows from it: another project's line of unknown need makes the shared line unknown for all of
  them (KIT-007).
- **G-R9 For the builder.** Every action checks that the group and each project named are the signed-in
  user's. A write to more than one row is one transaction. Three tables for what she types for a
  group's supplies, never one polymorphic (CLAUDE.md). A figure worked out is worked out at query time;
  only what she typed is stored. **A project joins and leaves by writing `groupId`, never by Prisma's
  `connect` or `disconnect`** (G-1): `connect` copies the group's owner onto the project, so the database
  accepts another user's group and the project changes hands. **The same write sets `groupJoinedAt`,**
  which the database insists on: it is the projects' order in the group, oldest first (Beth's ruling
  D-185, 2026-12-31: "Order they joined (Recommended)"; the canon's call 21 names the order and does not
  say what it is), and a project that joined after a typed need was saved is the one its warning names,
  "since Guitar joined" (canon §5). **An item that finishes queues the next one**, after its own `/review`
  row when it is gated.
- **G-R10 The look is DS-8's canon,** `docs/design/screens/shared-projects.md` (landed 2026-12-31). Its
  last table gives each item its sections, and G-2 to G-16 were read against it on 2026-12-31 (DS-8b). A control
  whose item has not landed is left off, never shown doing nothing, **and so is a sentence that sends her to
  one:** the item that builds the control adds the sentence (the session's call at DS-8b; the canon's
  call 25 lists them). Words that only say what sharing is go in as drawn (D-184 ②).

### DS-8 The shared-projects screens — **`/design-session`; Lane: Fable; layout only, its canon is what the Stage G screens are built from; DS-8b split off 2026-12-31**

- **Goal:** Beth has chosen how shared projects look and work, in the app's current colours and type,
  so G-2 to G-14 are built from her picks and not from imagination. DS-1 has not run, so the canon says
  it is layout only and DS-1 may recolour it, as `parts.md` does.
- **Evidence:** G-0 (D-148 in her words) · D-136 ③: "I need both" · `docs/design/screens/parts.md` for
  the shape of a layout-only canon, and `notes.md`, "Design drawings", for how DS-7's pages were made ·
  what exists to start from: the project page's Supplies tab and Overview (`project-detail/`), the
  shopping list's three views (`features/shopping/`; DesignOS `ShoppingCart.tsx`), the fabric page
  (`fabric-detail.tsx`; DesignOS `FabricDetail.tsx`), Pattern Dive's Fabric Requirements tab.
- **Standard:** shown at phone, iPad and desktop width with the trio on one piece, and with three small
  projects sharing floss on a piece each. She sees and rules on:
  1. **Starting:** where "share with…" is on a project, picking the others, naming it.
  2. **The group's own page:** its projects with their statuses, its fabric, its one supply list.
  3. **A shared project's Supplies tab:** stitches per colour still its own; need and have marked as
     shared; typing a have; typing the shared need, the way back to the worked-out one, and the line
     that shows her number beside a higher worked-out one (G-R3 ②).
  4. **The shopping list,** all three views, with shared projects as one entry; a have above the need
     ("3 of 1" on joining); what fabric reads when none of the group has a piece: one piece, or one each.
  5. **Fabric:** one piece for all from the group's page, a piece each, and the sizes list (D-148 ④);
     the fabric page and form with several projects on a piece; Pattern Dive's fabric tab.
  6. **Leaving and ending:** the dialog's words for what each project goes back to (G-R3, G-R4, G-R6).
  7. **Elsewhere:** whether a gallery card, the dashboards, What's Next and the storage pages mark a
     project as shared. Decided, not left out.
  8. **The session's calls,** each said plainly and hers to overturn: G-R1's one group at most, G-R3 ②,
     G-R4, G-R5 (sharing with a project finished long ago puts its thread into the need), G-R6, G-R7,
     G-R8 with its unknown line, and G-7's stitched size with no border.
- **Traps:** ① Full pages go to her as private artifact links, never the Design pane (protocol §8).
  ② Nothing is filed in Claude Design, which has closed: the artifact pages are the archive (D-182;
  `notes.md`, "Design drawings").
- **Done-when:** `docs/design/screens/shared-projects.md` holds the approved canon with her approval
  recorded and a table giving each Stage G item its sections; G-0 and G-1 are corrected against it in
  the same PR (the other briefs, and briefing what no item builds, are DS-8b's); a ruling that
  changes G-0 has its drift row; the two notes that say one screen family has canon are corrected
  (`CLAUDE.md`, `.claude/rules/ui-design-reference.md`); and her word is recorded as **VOC-015** by
  `/stitch-fact`'s steps, said back to her first: "Shared projects", typed over "Set", "Shared set" and
  "Group" (D-148 ⑧), with D-136 ③ and D-148 ① and ⑤ for what they are, and "It varies" as **VOC-016**
  (D-179 ②). It was held back from the
  planning PR to keep that notes-only, and a build session never writes a fact.

### DS-8b The Stage G briefs against the canon — **`/design-session`; Lane: Fable; notes only; split from DS-8 on 2026-12-31 by the size check, as its fifth sitting**

- **Goal:** G-2 to G-14 say what the canon says, so no build session finds its brief and its spec
  disagreeing, and everything Beth picked has an item that builds it.
- **Evidence:** `docs/design/screens/shared-projects.md`, whole, its last table first · D-179, D-180,
  D-181 and D-183 (`drift.md`), each one's "What it changes" · G-0 and G-1 as corrected on 2026-12-31 ·
  D-181 (2026-12-31), her picks: "Ok, 6B, 7B (I like the visuals…), 8A, for 9, it looks good, 10B, 11B, 12A
  (but only for sets, not for series), 13A. The rest looks like a very solid start." · D-180 (2026-12-31):
  "Start unticked, but with a select/deselect all for easy unticking/ticking" · D-183 ① (2026-12-31):
  "Ticked for all (Recommended)" · D-183 ③ (2026-12-31): "Stays with the Trio (Recommended)".
- **Standard:** every brief from G-2 to G-14 is re-read against the canon and corrected where it
  disagrees, in the brief's five-part shape, with each ruling it now rests on quoted. Known to move, as a
  start and not the list: G-2 gains the Add Chart box and both ways in (§1); G-3 builds 10B's table and
  D-183 ③; G-6b builds the Fabric card's rows and the "Fabric for…" box; G-7 draws to scale on the piece's
  page; G-8 gains "Shared piece" and the offer; G-9 counts ticked lines in the need and every line in the
  have; G-10 gains adding and removing a colour on the shared page (12A, 13A) and loses "each of the four
  paths" where unticking is not one; G-11 gains the ticks, "Not in", the two buttons and the search row, and G-R1's duty to make
  every other reader of the line tables skip an unticked line (one of them is review-gated),
  and its Standard's "removing one takes it off only when no other project lists it" goes; G-12 counts
  ticked colours; G-13 and G-14 name each project that needs fabric and leave a colour in no project off.
  What no item builds is briefed and added to the canon's table: §12's gallery line has none. The
  Up-next queue gains a row for anything new.
- **Traps:** ① The Add Chart box tells her "the colours are added once, on the shared page", and the
  shared page's supply list is G-10's, which runs after S-11 and long after G-2. Either G-2 leaves that
  sentence and the shared page's Supplies heading off until G-10 (G-R10: a control whose item has not
  landed is left off) or the order changes: say which in G-2's brief, and ask Beth if it changes what
  she can do in between (found when the canon was written). ② A brief is corrected, never rewritten:
  live briefs keep their wording where the canon does not touch it (`build-plan.md`, its opening).
- **Done-when:** each of G-2 to G-14 either changed or noted in the PR as read and unchanged; every row
  of the canon's table names an item that exists; G-R10's "not yet re-read" sentence is gone; a ruling
  that changes G-0 has its drift row; the queue's rows are in step.

### G-1 The shared-projects tables — **gated (`prisma/schema.prisma`, `prisma/migrations/`); `/review G-1`; nothing visible**

- **Goal:** the database can hold a group of shared projects and what she types for its supplies' needs,
  and refuses a project in another user's group. Additive, so the live code keeps running beside it.
- **Evidence:** G-R1, G-R3, G-R4, G-R9 · D-148 ⑥ (2026-12-27): "Add up, my number wins (Recommended)" · ⑦: "Share
  everything (Recommended)" · S-1 (PR #316) is the pattern: composite keys that hold two rows to one
  owner (`@@unique([id, projectId])`), database checks, and their tests on the embedded Postgres
  (`src/__tests__/parts-database.test.ts`); `Project.partsSumKept` is the kept-figure pattern G-R3 ②
  copies · DS-8's canon, for any column it asks for.
- **Standard:** a group (owner, name); `Project` points at its group through a key that carries the
  owner, so the two cannot differ, and is freed when the group is deleted; three tables for a group's
  typed need per thread, bead and specialty item, each with the worked-out figure it was typed against
  (blank when that was unknown), once per group and supply, refusing a need below 1, and going with the
  group or with the catalogue colour. **One column on each of the three supply-line tables**
  (`ProjectThread`, `ProjectBead`, `ProjectSpecialty`) says the line is not in use, false on every row
  there is and by default (G-R1; the canon's call 4, the session's call recorded in D-183 ②). **No have is stored for a group** (G-R4), and nothing about
  fabric is here: 6B reads it from the links and asks for no column (D-181), and the link itself is
  G-4. Nothing reads or writes the new tables or the new column yet.
- **Traps:** ① A key that carries the owner cannot simply be set to null when the group goes: that
  would blank the project's owner too. Free the projects in the ending action, or name the one column
  in raw SQL, and show which in a test (the plan's review).
- **Done-when:** the migration is additive and replays clean (`npm run check:migrations`); tests on the
  embedded Postgres show a project joined to its owner's group, refused for another user's, and freed
  when the group is deleted; a typed need refused twice for one group and supply and at 0; its rows gone
  with the group and with the catalogue colour; every supply line that exists reads in use after the
  migration, and a new one does by default.

### G-2 Making shared projects from a saved project — **ungated; UI-touching; preview before merge; from DS-8's canon; the Add Chart box split off 2026-12-31 as G-2b**

- **Goal:** Beth can start shared projects from a project, name them, add more projects, and see the
  group's page listing them, with each project's page saying what it shares with.
- **Evidence:** G-R1, G-R2, G-R7, G-R9, G-R10 · D-148 ① (2026-12-27): "Any projects I pick (Recommended)" · ⑧:
  "Shared projects" · `deleteChart` and `updateChart` (`chart-actions.ts`), which can empty a group or
  tick formal kit from outside this item's screens · DS-8's canon: §1's 1A, 1B and the box both open,
  §2, §3's header and Projects cards, "Add project" and "Rename" (its "Not drawn"), §13, and calls 2, 3,
  5 to 7 and 22 · D-179 ④ (2026-12-31), asked when she says that projects share: "Both (Recommended)" ·
  D-179 ⑦: "Ok, so I'd pick 1A and B - have the option for both?. 2B (I'm a fan of cards like this), 3A" ·
  D-184 (2026-12-31): "Supplies first (Recommended)".
- **Standard:** built from the canon. From a saved project the ⋯ menu (1A) and the Supplies tab's
  card (1B) open one box. One project is enough to start (call 6). A formal kit is refused with a
  sentence, and so is ticking formal
  kit on a shared project's chart (G-R7); a project already in another group is refused (G-R1); the
  sentences are the canon's (§1's greyed rows and its "Not drawn"), and a formal kit's own saved project
  shows neither 1A nor 1B (call 22).
  Deleting a group's last project deletes the group. **Joining writes no supply line** (D-180 ③; call 2:
  the lines a project has stay in use). Supplies and fabric on the group's page arrive
  with G-6b and G-10 and are left off until then; no project's figures change in this item. **Left off
  with them (G-R10), each added by the item named:** "Stop sharing…" and "Stop sharing supplies…" (G-3);
  the Overview card's words about fabric, so
  its line reads "One supply list" (G-6b). Everything else is as drawn, the words that say the lists are
  one included (D-184 ②, 2026-12-31: "As drawn, I'll know (Recommended)"): until G-10 they run ahead of
  the figures, and each preview's note says so.
- **Done-when:** test-first: create with a name, rename, add a project, each project's supply lines
  untouched; a kit, a project in another
  group and another user's project each refused with its sentence; the formal-kit tick refused on a
  shared project; deleting the last project's chart leaves no group; the group's page lists its
  projects with their statuses; a shared project's page names the group and links to it; 1A and 1B show
  on a project that shares with nothing and on no shared project or formal kit; the sentences left off
  are absent; she has seen
  the preview and said yes.

### G-2b Sharing while adding a chart — **ungated; UI-touching; preview before merge; from DS-8's canon; split from G-2 2026-12-31 by its size check**

- **Goal:** Beth can start shared projects, or join ones she has, while she adds a chart.
- **Evidence:** G-R1, G-R2, G-R7, G-R9, G-R10 · DS-8's canon, §1's "On the Add Chart form" and its drawings
  (`s=start&v=form`, `st=start`, `new`, `pick`), §13, calls 1, 2, 6, 7 and 25 · D-184 ② · D-179 ④ (2026-12-31): "Both
  (Recommended)" · D-180 ② (2026-12-31), on the form's three steps: "And question 1 makes sense as drawn
  too." · D-180 ③, on what a joining project starts with: "Start unticked, but with a select/deselect all
  for easy unticking/ticking" · the Add Chart form (`chart-merged-form.tsx`), its saved draft
  (`use-draft-persistence.ts`) and its create actions in `chart-actions.ts` · G-2's
  `shared-project-members.ts`: `startWith` and `addTo` take the caller's transaction, so the chart and
  its place among the shared projects are saved together or not at all.
- **Standard:** built from the canon: the "Shares supplies with" box, with its name box when she starts
  new ones. It starts on "On its own", and offers each lot of shared projects she has and "New shared
  projects…". The form says near the box that a kit cannot share, and **keeps the box** when Kit is
  ticked, with the sentence beside it; a kit sent as sharing is refused with it (G-R7). **Joining writes
  no supply line** (D-180 ③; call 2: the lines a project has stay in use). **Left off (G-R10), each added
  by the item named:** "and the colours are added once, on the shared page" (G-10b); the sentence under a
  picked name about the project's Supplies tab (G-11b). Everything else is as drawn (D-184 ②: "As drawn,
  I'll know (Recommended)"), and the preview's note says the figures are still each project's own until
  G-10.
- **Done-when:** test-first: a chart saved from the form starting new shared projects, and one joining
  them by name, each with its supply lines untouched; one left on "On its own" shares with nothing; a
  kit, a blank name and another user's shared projects each refused, with no chart saved; the two
  sentences left off are absent; she has seen the preview and said yes.

### G-3 Leaving and ending shared projects — **ungated; UI-touching; preview before merge; from DS-8's canon**

- **Goal:** a project can leave its group and a group can be ended, and the dialog says truthfully what
  each project goes back to.
- **Evidence:** G-R1, G-R4, G-R6 · D-148 ② (2026-12-27): "Nothing changes (Recommended)", the piece
  stays on record for every project on it · DS-8's canon for the dialogs' words: §11, calls 17, 20 and 21
  · D-181 (2026-12-31), her pick: "10B" · D-183 ③ (2026-12-31): "Stays with the Trio (Recommended)". The
  option: a skein on a colour the leaving project is not ticked for stays with the others, and if sharing
  ever stops it goes to a project that uses the colour or, where none does, the box tells her first that
  it will no longer be recorded.
- **Standard:** leaving or ending changes membership and, for a ticked line, nothing else: each project
  keeps its own ticked
  lines, the have they hold, and its piece of fabric (G-R4, G-R6). **An unticked line does not go with
  its project** (D-183 ③): in the same transaction its skeins move to the line §11 and call 21 name, made
  unticked where the receiving project has none, and the line is removed, so no project that shares with
  nothing holds a line not in use (G-R1). Beads and specialty items the same (D-148 ⑦). The box that
  takes a project out is 10B's, with its table; the one that stops sharing says, where no project is
  ticked for a colour that has skeins, which colour and how many will no longer be recorded. The dialog
  names what will
  read differently: each project's need is its own again. The boxes' words about a shared need are as
  drawn, though G-9 and G-10 land after this item (D-184 ②, 2026-12-31: "As drawn, I'll know
  (Recommended)"). No line is unticked until G-11b, so the tests
  make their own.
- **Done-when:** test-first: leave and end each leave the rows G-R1 says, with every project's ticked
  supply
  rows and fabric link untouched; a project taken out with 1 skein on an unticked line leaves that skein
  on the first other project ticked for the colour; where none is ticked, on the first other project's own
  unticked line, and on a new unticked line where it has none; the table's "With" and "Stays" count it; ending moves such a skein to a project
  ticked for the colour, and with none the box names the colour and the skeins; neither leaves a line not
  in use on a project that no longer shares; each write revalidates the stats tag
  (`testing-requirements.md`); another user's group refused; the dialogs match the canon;
  she has
  seen the preview and said yes.

### G-4 A project's fabric is read from the project — **gated (`prisma/schema.prisma`, `prisma/migrations/`); `/review G-4`; nothing visible changes**

- **Goal:** the link between a project and its piece moves onto the project, copied from the old one,
  so a piece can later hold several projects (G-6b). On screen nothing changes: one piece, one project.
- **Evidence:** G-R6 · today `Fabric.linkedProjectId` is `@unique` on the fabric, `ON DELETE SET NULL`
  in the baseline migration, and `Project.fabric` is its back-relation · the writers: `createFabric`,
  `updateFabric`, `deleteFabric` (`fabric-actions.ts`), `createChartAndProject`, `updateChart`,
  `assertFabricCanLink` (`chart-actions.ts`), `assignFabricToProject`, `unassignFabricFromProject`
  (`pattern-dive-actions.ts`) · the fabric-side readers: `getFabric`, `getUnassignedFabrics`,
  `getFabrics`, `getFabricRequirements`, `getStorageGroups`, `fabric-detail.tsx`, `fabric-catalog.tsx`,
  `fabric-form-modal.tsx` · `validations/fabric.ts` (its `linkedProjectId` is spread into the fabric
  write), `types/fabric.ts`, `__tests__/mocks/factories.ts` · each writer's `reworkCalculatedNeeds`,
  which stays · the build runs before the migration (`build:deploy` in `package.json`) · since D-184 the
  supplies side lands first, so these lists are as of 2026-12-27: G-9, G-12 and G-13 read a project's piece too,
  and the compiler finds what the lists miss (Standard).
- **Standard:** one migration adds the link on the project and copies each old link across; the code
  switches in the same PR; the old column stays, unwritten, for G-5. The planning session chose this
  over a second link from fabric to a group because every reader of "a project's fabric" stays one
  lookup. **In the schema the new relation takes the name the code uses today and the old fields are
  renamed, keeping their column** (`@map`), so the compiler fails on every leftover. Behaviour is
  unchanged, writer by writer: adding or editing a chart and Pattern Dive's assign refuse a piece
  already on another project, and replace the project's own piece with the new one; the fabric form
  moves a piece to another project, and refuses when that project already has one. The docs that name
  the old link as the way a fabric's owner is found are corrected in the same PR (`docs/CONCERNS.md`,
  `docs/ARCHITECTURE.md`, `SECURITY.md`); `docs/process/security-checklist.md` §2 names it too, and a
  change to the checklist is put to Beth first. The copy is rehearsed on the embedded Postgres with
  made-up rows before it runs on production. A fault found after it is live is fixed forward: the old
  code would read a column nothing has written since, and the PR says so. **No link made by the outgoing code is lost,** whether the new deployment
  goes live in seconds or fails: a database trigger that mirrors old-column writes until G-5 drops it
  is the known way, and another is fine if the review can check it.
- **Traps:** ① **"This project already has fabric" is only the unique index answering today**
  (`fabric-actions.ts`, where the duplicate-key error is caught). With the link on the project nothing
  throws and the fabric form silently replaces the piece: its two writers need a check of their own,
  and the mocked tests would pass without one (the plan's review). ② **A fabric has no owner of its own.** Who may see or change a
  piece is decided through its project (`fabric-actions.ts`, above `createFabric`); the switch carries
  that filter across exactly, or one user sees another's fabric (the plan's review).
- **Done-when:** the migration replays clean and a test on the embedded Postgres shows every old link
  copied, none invented, and a link written to the old column afterwards still reaching the new one;
  tests on the embedded Postgres, not mocks, show each writer doing what the Standard lists for a
  project that has a piece and for a piece on another project; another user's piece and project are
  refused by each writer and returned by no reader; no code reads or writes the old fields; the gate is green with
  no test's expectation loosened; the `/review` session, after the merge is live, counts the links in
  both columns and records that the counts match (counts only: the repository is public). **D-191
  (2027-01-01), "Count on the preview copy (Recommended)":** no session holds production's key (D-37), so
  the count is made on the preview copy before the merge, and the live build's log shows the migration ran.

### G-5 The old fabric link goes — **gated (`prisma/schema.prisma`, `prisma/migrations/`); `/review G-5`; nothing visible**

- **Goal:** one source of truth for a project's fabric: the unused column, and whatever kept it in step,
  are dropped.
- **Evidence:** G-4, merged and live, and its recorded count: 6 links in each column on the preview copy, matching
  link for link (D-191: "Count on the preview copy (Recommended)"; the live database is not counted, D-37).
- **Standard:** drops the old column, its unique index and G-4's mirror (the triggers
  `Fabric_old_link_added` and `Fabric_old_link_changed`, and the function `copy_old_fabric_link`),
  nothing else. In the schema they are `oldLinkedProject`, `oldLinkedProjectId` and `oldFabric`.
- **Traps:** ① It does not copy the links again: the new column is the truth (the plan's review). ② Between this migration
  and the new deployment going live, the outgoing code still names the dropped column, so its fabric
  reads fail for those seconds unless G-4 left the field out of every read. **It did**: the field is
  `@ignore`d, so the app's client has no name for the column and no read asks for it (run at G-4 with the
  column dropped from a throwaway database: every fabric read and write still worked). ③ **The name
  `linkedProjectId` outlives the column**: it is also the fabric form's own field
  (`validations/fabric.ts`, `types/fabric.ts`, `withLinkedProject` in `fabric-actions.ts`,
  `fabric-form-modal.tsx`), which stays until G-6. The column is only what the schema maps to that name,
  and the SQL in G-4's migration and in `fabric-link-database.test.ts`, which writes the old column and
  goes with it (Beth's word first, `test-removal.md`).
- **Done-when:** a search finds the old column in no code or schema; the migration replays clean; the
  gate is green.

### G-6 A piece several projects are on is safe to edit and delete — **G-6b split off (2027-01-01, the size check); ungated; UI-touching; preview before merge; from DS-8's canon**

- **Goal:** the fabric's page and form show every project on a piece, and editing or deleting one that several
  are on is safe for all of them, before G-6b lets her put them there.
- **Evidence:** G-R6 · D-148 ② (2026-12-27): "Nothing changes (Recommended)" ·
  `fabric-form-modal.tsx` holds one project and `updateFabric` writes one link; `withLinkedProject`
  (`fabric-actions.ts`) hands the screens the first project on a piece and drops the rest · `fabric-detail.tsx`
  shows one project · DS-8's canon: §8's "Linked Projects", §9, and calls 18 and 20 · D-181 (2026-12-31), her
  pick: "8A".
- **Standard:** saving the fabric form for a piece with several projects keeps every link; changing its count,
  or deleting it, reworks every project on it. A finished project stays listed on its piece (②). In Edit Fabric
  a piece with several projects names them and has no list to pick from (8A), and the delete box names them all.
  The piece's page lists every project on it and links to the shared page. It gives no verdict on fit for a
  piece with more than one project (④); its "Sizes" are G-7's and are left off until it lands (G-R10).
- **Done-when:** test-first: the form saved with a new size keeps all three links; its count changed reworks
  all three; the piece deleted frees and reworks all three; Edit Fabric names a piece's projects and offers no
  list; another user's piece refused, when any one project on it is theirs; each write revalidates the stats tag
  (`testing-requirements.md`); the fabric page lists them, a finished one included; she has seen the preview and
  said yes.

### G-6b One piece of fabric on several shared projects — **split from G-6 (2027-01-01, the size check); ungated; UI-touching; preview before merge; from DS-8's canon**

- **Goal:** from the group's page Beth links one piece to all its projects or to some, and each project's
  Overview card says how their fabric stands.
- **Evidence:** G-R6 · D-148 ② (2026-12-27): "Nothing changes (Recommended)" · ⑤: "Yes, allow both (Recommended)" ·
  built on G-6: `getFabric` and `getFabrics` hand over `linkedProjects`, and the form and the delete box already
  say several · `assertFabricCanLink` (`fabric-links.ts`) refuses a piece any other project is on ·
  `shared-projects-page.tsx` has no Fabric card, and `shared-projects-card.tsx` always reads "One supply list" ·
  DS-8's canon: §7's card and "Fabric for…" box, §2's line about fabric, and calls 3, 12, 16 and 33 · D-181
  (2026-12-31), her pick: "6B".
- **Standard:** linking reworks each project's worked-out thread needs at the piece's count, as linking
  does today, and takes each off any piece it had. The refusal for a piece outside the group stands (G-R6). **She
  never states "one piece for all" or "a piece each": the Fabric card reads it from the links (6B),** with
  a row for each project that has no shared piece; "Fabric for…" opens with nothing picked or ticked and
  offers her spare pieces and any piece another of these shared projects is on (call 16). Each project's Overview
  card now reads its line about fabric from the links, in call 3's three wordings. The card's list of
  sizes is G-7's and is left off until it lands (G-R10).
- **Traps:** ① Edit Fabric already sends her to the shared page "to change which are on this piece", so the
  card's "Change" must be able to take a project off a piece as well as add one. ② A project that has left the
  group keeps its piece (G-R6), so a piece may hold one from outside: the card must not drop it.
- **Done-when:** test-first: one piece linked to three shared projects reworks all three's needs; a
  project outside the group refused with today's sentence;
  "Fabric for…" opens with nothing picked or ticked, a piece saved with one other ticked links those two
  and leaves the third as it was, and the Fabric card then shows the shared piece above the third's row;
  "Change" takes one project off the piece and leaves the others on it; the Overview card's three wordings;
  another user's group or piece refused; each write revalidates the stats tag
  (`testing-requirements.md`); she has seen the preview and said yes.

### G-7 The sizes of the designs on a shared piece — **ungated unless it changes `fabric-calculator.ts`; UI-touching; preview before merge; from DS-8's canon**

- **Goal:** where a piece holds several projects, Beth sees each design's stitched size beside the
  piece's own size, and the app says nothing about whether they fit.
- **Evidence:** D-148 ④ (2026-12-27): "We can go with the first option for now, but I would like to build a feature
  later that sorts out the best fabric for a project - single piece or shared." ·
  `calculateEffectiveCount` (`fabric-calculator.ts`, FAB-004) · DS-8's canon for where the list sits: §7's
  "Stitched size on this piece", §8's "Sizes", calls 14 and 18 · D-181 (2026-12-31), her pick: "7B (I like
  the visuals - and I'm not sure where I ruled leaving out if something wouldn't fit. I think doing the
  'fit' calculations and warning me if it looks like things won't work would be super helpful)" · D-181 ②,
  her answer once D-148 ④ was quoted back and a warning offered: "Keep it as ruled".
- **Standard:** a design's stitched size is its stitches wide and high, each ÷ the effective count
  (the piece's count ÷ that project's over-count), and nothing more. No verdict, no warning, no filter.
  **Shown in two places:** on the shared page's Fabric card, as rows under the shared piece, and on the
  piece's own page as 7B's drawing, where "Sizes" takes the Size Calculator's place: the piece and each
  design as rectangles at one scale, the designs beside the piece and never placed on it. A piece with one
  project keeps today's page, verdict included.
- **Traps:** ① **No border is added:** the 6 inches is FAB-005, tagged "unverified — do not build on",
  and Q-005 is open. ② A project with no width or height shows no size, never 0 (FAB-006).
- **Done-when:** test-first on hand-worked sizes: 140 × 98 stitches on 28 count over 2 reads 10 × 7
  inches, on 14 count over 1 the same, on 28 over 1 reads 5 × 3.5; a project with no width shows none;
  no fit verdict appears for a piece with more than one project; on the piece's page the piece and
  every design are drawn at one scale, so a design 9 inches wide beside a piece 18 inches wide is drawn
  half its width; a
  piece with one project still shows the Size Calculator and its verdict; she has seen the preview and
  said yes.

### G-8 Pattern Dive accepts a shared piece — **ungated; UI-touching; preview before merge; from DS-8's canon; split at its size check, 2027-01-01: the pickers are G-8b**

- **Goal:** Pattern Dive's Fabric Requirements tab lets a shared project take the piece another project of its
  group is on, and still refuses a piece from outside.
- **Evidence:** G-R6 · `fabric-requirements-tab.tsx` with `getFabricRequirements` and `assignFabricToProject` ·
  FAB-006, FAB-007, FAB-009 · D-148 ⑤ (2026-12-27): "Yes, allow both (Recommended)" · ④'s first option: "I
  choose, app shows sizes (Recommended)" · DS-8's canon: §10, calls 19 and 23 · D-181 (2026-12-31), on question
  9's drawing: "for 9, it looks good".
- **Standard:** for a project that shares with nothing, the tab behaves as today. For a shared project, the piece
  its group is on is offered, marked as shared and without a fit verdict; spare pieces are offered under
  today's rules. The mark is "Shared piece", where an unshared project reads "Fabric fits" or "Fabric too small".
  The offer comes first, above "Fabrics That Fit", naming the projects already on the piece and the design's
  stitched size on it by G-7's sum, "with no margin added". Where the group's projects are on more than one
  piece, each is offered (call 23).
- **Done-when:** test-first: a group-mate's piece accepted; a piece on a project outside the group refused with
  today's sentence; a project on a piece with others reads "Shared piece" and no verdict; the offer names the
  projects on the piece and the design's size on it; an unshared project's offers and refusals unchanged; she has
  seen the preview and said yes.

### G-8b The fabric pickers offer a shared piece — **ungated; UI-touching; preview before merge; from DS-8's canon; split from G-8 on 2027-01-01**

- **Goal:** the fabric picker on the Add Chart form and on a project's Supplies tab lets a shared project take the
  piece another project of its group is on.
- **Evidence:** G-R6 · `calculator-card.tsx`, the one picker of both screens · `getUnassignedFabrics`, which feeds
  it and the ids a restored draft may keep (`use-draft-persistence.ts`, `chart-merged-form.tsx`): a group-mate's
  piece is not in it today, so a restored draft would drop it · since G-8 `assertFabricCanLink`
  (`fabric-links.ts`) accepts a group-mate's piece for `assignFabricToProject` and `updateChart` · D-148 ⑤
  (2026-12-27): "Yes, allow both (Recommended)" · ④'s first option: "I choose, app shows sizes (Recommended)" ·
  DS-8's canon: §10's last line, calls 19 and 23; the picker was not drawn ("Not drawn") · D-181 (2026-12-31), on
  question 9's drawing, which §10 is: "for 9, it looks good".
- **Standard:** for a project that shares with nothing, both pickers behave as today. For a shared project, each
  piece its group is on is listed first, marked as shared, naming the projects on it; once picked, the design's
  stitched size on it "with no margin added", and that the app doesn't check a shared piece for fit, in §10's
  words. Spare pieces follow as today.
- **Traps:** ① `createChartAndProject` links the fabric before the new project joins its shared projects, so
  `assertFabricCanLink` refuses a group-mate's piece there until the order is turned round. ② On the Add Chart form
  the group is whatever "Shares with" says now: a picked group-mate's piece must not outlive a change of it. ③ A
  design with no width and height has no size (call 38).
- **Done-when:** test-first, both screens: a group-mate's piece offered and accepted, a new chart's included; a piece
  on a project outside the group neither offered nor accepted; the words name the projects on the piece and the
  design's size on it; a restored draft keeps a group-mate's piece; an unshared project's picker unchanged; she has
  seen the preview and said yes.

### G-9 A shared line's need and have: the sum — **gated (`src/lib/utils/skein-calculator.ts`); `/review G-9`; nothing visible; runs after S-11**

- **Goal:** one function and one query give every shared line its need and its have by G-R3 and G-R4,
  for G-10 to G-14 to read.
- **Evidence:** G-R3 with its worked figures, G-R4, G-R5 · D-148 ③ (2026-12-27): "One entry for the set
  (Recommended)" · ⑥: "Add up, my number wins (Recommended)" · ⑦: "Share everything (Recommended)" ·
  `calculateSkeins` rounds up on its last line and returns nothing unrounded; `threadNeed` and
  `projectCalcParams` (`features/supply-table/thread-need.ts`) are what a project's line is worked from
  · S-11, for how a colour's stitches are counted once parts carry them, and its "so far" mark · the
  canon's call 4 (the session's call, D-183 ②: "a shared need counts ticked lines only and a shared have
  counts every line") · D-181 (2026-12-31), her pick: "13A", which its row records as a colour unticked from every project
  staying on the shared list, needing nothing and off the shopping list, with any skeins still recorded.
- **Standard:** **only a ticked line counts in the need, and every line counts in the have** (G-R3, G-R4).
  A supply with no line ticked needs nothing and is not unknown, whatever its lines or a typed need say;
  what she typed is kept for when one is ticked again (G-R3 ④). The calculator gives the figure before
  rounding without changing what `calculateSkeins`
  returns today. **The sum is exact:** whole-number arithmetic, or it over-buys by the order the lines
  come in. A project's own saved need is untouched. A shared need with a line marked "so far" (S-11) is
  itself "so far".
- **Traps:** ① A worked-out line's own need is held at 1 or more (`threadNeed`); the shared sum adds the
  figures **before** that floor and applies it once, or three small lines read 3 again (read in
  `threadNeed`). ② Adding
  fractions in floating point overshoots: under G-R3's settings 16, 16 and 9,523 stitches are exactly 6 skeins (9,555 × 2.4 ÷ 3,822)
  and JavaScript's sum is 6.000000000000001, which rounds up to 7 (the plan's review ran it). ③ **A
  shared line can be both unknown and "so far": it reads "+ unknown", with the "so far" reason on the
  line below (D-170 ①).**
- **Done-when:** test-first: G-R3's four worked examples; trap ②'s three lines give 6; a typed need
  stands while the worked-out figure is no higher than it was typed against, and both come back with
  the larger counted when it rises; a line of unknown need makes the worked-out figure unknown, and a
  typed need then stands; an unticked line adds nothing to the need, whether its own is known or not,
  and its have is counted; a supply with every line unticked needs nothing, and its typed need is back
  when one is ticked; beads and specialty items add up; the have is the members' haves added, a
  finished member's included; another user's group is never read; `calculateSkeins`'s existing tests
  pass unchanged.

### G-10 The shared supply list on the group's page: need and have — **ungated; UI-touching; preview before merge; from DS-8's canon; runs after G-9; adding and removing a colour split off as G-10b, 2026-12-31**

- **Goal:** the group's page shows its one supply list, where Beth types what she has for all the
  projects together and, when the app's figure is wrong, the need.
- **Evidence:** G-R3, G-R4 · D-148 ⑥ (2026-12-27): "Add up, my number wins (Recommended)" · the Supplies tab's own
  typed need and "back to calculated" (`supply-table/`, `calculatedNeedFor`) as the behaviour to match
  · the share-out in `supply-overview.tsx` and `updateSupplyAcquired`'s cap (a have is held to its
  line's need, and has no ceiling where the need is unknown) · DS-8's canon: §3's Supplies, §5, calls 8
  to 10 · D-181 (2026-12-31), her pick: "13A".
- **Standard:** the table is §3's: the Supplies tab's own with Colour, Need, Have and Status, and its
  footer. **Left off (G-R10), each added by G-10b:** the search row, the remove button, the footer's "A
  new colour counts for every project", and the section itself while no project lists a colour. A colour no project
  is ticked for stays, reads "Not in any project", needs nothing and keeps its have, which has no limit
  (13A, G-R4). Each line names the projects that
  use it. A have typed here is shared out across the
  projects' own lines by G-R4, in one transaction. **This item moves the limit:** for a shared
  project's line, every writer of a have (`updateSupplyAcquired`, and the Supplies tab's save in
  `supply-actions.ts`) holds the shared total to the shared need and no longer the line to its own, or
  a leftover put on one line is cut back by the next write. A need that is unknown or "so far" has no
  ceiling (S-11's seventh trap). A typed need is marked as hers, has a way back, and follows G-R3 ②.
  **G-R3 ④ is this item's:** what she typed goes when the supply's last line goes, by every path there
  is so far: removed on the last project's own tab, its last project leaving or deleted, the group ended.
  Unticking is not one: the line stays, and so does what she typed.
- **Trap (G-9's layer-1 review, 2026-12-31):** `getSharedFigures` also asks her to choose (`mustChoose`) when the
  worked-out need has risen and hers is still the larger, by G-R3 ②. Canon §5's sentence is drawn only for a
  worked-out need above hers ("It is counting 3 until you choose"), so that case needs words of its own.
  Built as "It is counting your 5 until you choose." (the session's call).
- **Done-when:** test-first, three lines each typed "1" on its project, so a shared need of 3: a have
  of 3 puts 1 on each; a have of 2 puts 1 on two and none on the third; taking 1 away works back; a have
  of 5 is held to 3; a typed need saves with the figure
  it was typed against, and back-to-worked-out clears it; each path in G-R3 ④ that exists removes the
  typed need, unticking the colour from every project does not, and re-adding the supply starts from the
  worked-out figure; with every line unticked a have of 5 is kept whole; with
  one line unticked a have typed higher goes to the ticked lines only, and one typed lower comes off the
  unticked line last; another user's group refused;
  the stats tag is revalidated by each write (`testing-requirements.md`); she has seen the preview and
  said yes.

### G-10b Adding and removing a colour on the shared list — **ungated; UI-touching; preview before merge; from DS-8's canon; split from G-10 at its size check, 2026-12-31; runs after G-10**

- **Goal:** Beth adds a colour once, on the group's page, for all the projects, and takes one off the
  same way.
- **Evidence:** DS-8's canon: §3's Supplies with its state "Before any colour", "Not drawn" for removing a colour, call 25 ·
  D-179 ⑤ (2026-12-31), on a colour added once on the
  shared list and counting for every project: "Yes, I think that works for me - add a core set of threads
  for everything, then customize per project after?" · D-181 (2026-12-31), her picks: "12A (but only for
  sets, not for series), 13A" · D-183 ① (2026-12-31), for shared projects that all come from one series:
  "Ticked for all (Recommended)" · the maintenance ledger, 2026-12-31, `supply-table-data-row.tsx`: a
  supply row's Remove button never shows on a phone or iPad, and a tap where it sits removes at once.
- **What G-10 left ready:** `shared-supply-table.tsx` (the table), `shared-supply-actions.ts` with
  `shared-supplies.ts` (its writes), and `removingLines` in `shared-project-members.ts`, which drops
  what she typed once a write has taken a supply's last line. The search row is `SupplyTableAddRow`, which
  works through a `SupplyTableAdapter`.
- **Standard:** the search row for thread, beads and specialty items is on top, and the section shows
  before any colour, reading "0 colours". **A colour added here gets a line in
  use on every project already there** (12A; D-183 ①: whatever series they come from); with no stitches
  typed each such line counts 1, by G-R3 ①. A colour already on the shared list reads as added in the
  search row, as one does on a project today. Each row's remove button can be reached by touch and asks
  first, in the canon's words;
  removing takes the colour's line off every project, and what she typed for it goes too (G-R3 ④).
  The footer says "A new colour counts for every project". The sentence G-2b left off the Add Chart form,
  "and the colours are added once, on the shared page", goes on in this item (G-R10).
- **Done-when:** test-first: a colour added here is in use on all three projects and reads a need of 3; one already on the list,
  ticked or not, reads as added in the search row; a colour removed is asked
  about first and is then on no project's lines, its typed need gone, and re-adding it starts from the
  worked-out figure; another user's group refused; the stats tag is revalidated by each write
  (`testing-requirements.md`); she has seen the preview and said yes.

### G-11 A shared project's Supplies tab reads the shared figures — **ungated; UI-touching; preview before merge; from DS-8's canon; runs after G-10b and G-16; the ticks split off as G-11b, 2026-12-31**

- **Goal:** on a shared project's own page, need and have are the shared ones, marked as shared, while
  stitches per colour stay the project's own.
- **Evidence:** G-R1, G-R3, G-R4 · D-148 ③: each project's own Supplies tab "would still list its colours,
  marked as shared with the set" · DS-8's canon: §4's card (its first line), §5, calls 9 and 15's C11 ·
  the first look's drawing of the tab without ticks, `s=supplies&v=top`, `st=typed`.
- **Standard:** a have or a need typed here is the shared one, through G-10's writes. Changing a
  colour's stitch count here moves the worked-out shared need. The card says "shared" once and links to
  the shared page; the Need and Have headings carry the share icon from 768px up; §5's row asks her to
  choose. **Left off (G-R10), each added by G-11b:** the tick boxes, "Not in", the two buttons, the
  card's second line, the footer's "5 of 6 shared colours". Until then the row's remove button stays, and
  the search row adds a colour to this project as it did. Three cases
  the canon had not drawn are its calls 26 to 28. An unshared project's tab is unchanged.
- **Done-when:** test-first: the tab and its ring show the shared need and have with the mark; a have
  typed here shows on the group's page and on another member's tab; a stitch count changed here changes
  the shared need by G-R3; each write revalidates the stats tag (`testing-requirements.md`) and refuses
  another user's project; an unshared project's tab renders as before; she has seen the preview and said
  yes.

### G-11b Ticking the colours a shared project uses — **ungated; UI-touching; preview before merge; from DS-8's canon; split from G-11 at its size check, 2026-12-31; runs after G-11**

- **Goal:** on a shared project's Supplies tab, Beth ticks which of the shared colours this project uses.
- **Evidence:** G-R1, G-R3, G-R4 · DS-8's canon: §4, calls 4, 15 and 25 · D-180 ① (2026-12-31): "I think
  4C is the best for how my brain wants to do things." · D-180 ③: "Start unticked, but with a
  select/deselect all for easy unticking/ticking" · D-181 (2026-12-31), her picks: "12A (but only for
  sets, not for series), 13A" · G-16, which has made every other reader skip an unticked line.
- **What G-11 left ready:** `supplies-tab.tsx` is handed the whole shared list (`sharedSupplies`, each with
  its `usedBy`) and shows only the project's own lines from it; `shared-supplies-note.tsx` is the card,
  short of its second line; `shared-supplies-adapter.ts` is where the tab's shared writes go.
- **Standard:** **the tab is 4C,** as §4 gives it: a tick box on every row, the unticked colours under
  "Not in" with who does use each, "Select all" and "Deselect all", the footer, the card's second line, the
  just-joined state and the phone row. A tick is the project's own line (call 4): unticking marks it not
  in use and keeps its stitches and skeins, ticking a colour the project has no line for makes one, and
  there is no remove button here. A colour added from the search row goes on the shared list ticked for
  this project only (12A), one already on the shared list reads there as added, and one unticked from its
  last project stays on the shared list (13A). The sentence G-2b left off under a picked name on the Add
  Chart form goes on in this item (G-R10).
- **Traps:** ① (G-3's review, 2026-12-31) once a colour can be unticked, deleting a shared project's chart deleted the
  skeins on its unticked lines, where taking the project out first leaves them with the others (D-183 ③).
  **Ruled 2027-01-01 (D-188): they stay with the others**, and this item builds it.
  ② (G-16) The search in a part's colours box offers an unticked colour as one not on the project yet,
  and adding it is refused as "already linked to this project": picking it there must tick the project's line.
  ③ (G-16) `coloursInUse` (`project-detail/part-colours.ts`) already keeps an unticked colour from the
  rest of the project's page. The Supplies tab is handed every line, and its counts take in
  them all until this item splits them.
- **Done-when:** test-first: a project that has just joined lists every shared colour under "Not in",
  none ticked; a tick on a colour it has no line for makes the line and the shared need rises by G-R3;
  an untick keeps the line's stitches and skeins, and ticking again shows them; "Select all" and
  "Deselect all" each do it in one write; a colour added from the search row is ticked here and reads
  "Not in" on another member's tab; each write revalidates the stats tag (`testing-requirements.md`)
  and refuses another user's project; an unshared project's tab renders as before; she has seen the
  preview and said yes.

### G-12 Kitting marks read the shared figures — **ungated; UI-touching; preview before merge; runs after G-9**

- **Goal:** a shared project's kitting percentage and marks read the shared need and have, not its own.
- **Evidence:** G-R8 · KIT-004, KIT-005, KIT-007 · `calculateKittingPercent` (`utils/kitting.ts`) fed by
  `summariseProjectSupplies` (`queries/project-supplies.ts`), which groups in SQL and cannot hold a
  shared need worked out in code: expect to rewrite how a shared project's lines reach it · What's
  Next reads it; the gallery's `computeKittingDots` (`gallery-utils.ts`) · the chart page's checklist:
  its Supplies tick reads need and have from the project's own lines (`areSuppliesReady`,
  `utils/kitting.ts`, since 2026-12-27), so a shared project's must be handed the shared ones · the
  canon's call 13 (C9), listed to her on 2026-12-31 and not overturned.
- **Standard:** KIT-005's weighting is unchanged; only where a line's need and have come from changes,
  and a line not in use is not counted (G-R8).
  An unshared project's figures are unchanged.
- **Done-when:** test-first on hand-worked figures, a shared project with its fabric and four lines:
  two fully in hand for the group and two with nothing reads 60% (3 of 5); with one of the empty two
  swapped for a line of unknown need holding 2 bought, still 60% (KIT-007); a line with 3 in hand
  against a shared need of 1 counts as one; a fifth line, unticked, changes none of these; the gallery's marks and the chart page's Supplies tick agree; an unshared
  project's tests pass unchanged; she has seen the preview and said yes.

### G-13 The shopping list's data: shared projects as one entry — **ungated; nothing visible; runs after G-9 and S-11**

- **Goal:** one tested function turns the shopping list's rows into what the three views will read: a
  group as a single entry whose lines carry the shared need and have.
- **Evidence:** G-R3, G-R4, G-R5, G-R7 · D-148 ③ (2026-12-27): "One entry for the set (Recommended)" · plan §4.2,
  "Shopping List" · `getShoppingCartData` (`shopping-cart-actions.ts`): one row per project line, every
  project that is not finished, a formal kit's threads left out, fabric needed where no piece is linked
  · DS-8's canon: §6, call 24 · D-180 ② (2026-12-31): "For question 5 - I like it as drawn." · D-181
  (2026-12-31), her pick for fabric: "6B".
- **Standard:** built beside today's query and wired to no screen, so the list does not change until
  G-14. A group's entry counts every project in it, finished or not, and is absent when all are
  finished (G-R5). **Fabric for a group is 6B's:** a line for each project in it that is not finished and
  has no piece, with the project's name and its size in stitches, and never one line for all (a finished
  project asks for none, as today: call 24). A supply no project is ticked for is in no entry (13A), and
  an unticked line counts in the have alone (G-R4). Unshared projects come through exactly
  as today, S-11's marks included.
- **Traps:** ① A shared line must not also come through under each project, or she buys it twice (the
  plan's review). ② Today's query leaves finished projects out before anything else; a group's finished member has to
  be read for the sum and still not appear as an entry of its own (the plan's review).
- **Done-when:** test-first: three shared projects with DMC 310 give one line with G-R3's need and
  nothing under the projects themselves; a group with one finished project counts its lines and its
  have; a group with all finished is absent; a group of three with a piece on one gives two fabric
  lines, each naming its project, and none for a finished one; a colour with every line unticked is
  absent; another user's group is never read; unshared projects'
  rows equal today's; `/shopping` is
  unchanged.

### G-14 The shopping list shows shared projects as one entry — **ungated; UI-touching; preview before merge; from DS-8's canon; runs after G-13**

- **Goal:** all three views of the shopping list show shared projects once, bought and ticked once.
- **Evidence:** G-R3, G-R4 · D-148 ③ (2026-12-27): "One entry for the set (Recommended)" · `project-accordion.tsx`, `shopping-list-tab.tsx`,
  and `supply-overview.tsx`, whose `aggregateSupplies` sums each project's rounded need per supply and
  shares a typed total out across projects · `updateSupplyAcquired` writes one project's line · DesignOS
  `dashboards-and-views/tests.md`: "Same thread needed by multiple projects shows combined quantity
  with expandable breakdown" · DS-8's canon, §6, which also settles how picking projects to shop for
  treats a group · D-180 ② (2026-12-31): "For question 5 - I like it as drawn."
- **Standard:** the three views switch together, since they read one set of rows and must agree. The
  group's entry names its projects. In By Project the shared projects sit under a heading of their own
  above the status headings; one tick selects all of a group's projects, and the count of projects
  selected counts each. The entry carries G-13's "Needs fabric" lines. A have above the need reads as it
  is ("3/1"). A have typed or ticked on it goes through G-10's write. In By
  Supply Type a group is one entry in a supply's breakdown and one taker when a typed total is shared
  out. **The "Kit up first" bag on a shared project's row switches here too** (`getShoppingCartData`): since
  G-12 every other screen offers it by the shared figures (`summariseSharedSupplies`), and this page kept
  the project's own so that its row, "1 item needed" and the bag, would not disagree with itself.
  G-13's entry (`getShoppingList`) gives its projects no bag, so this item adds it there.
  **The size check may split By Supply Type's typed total off**, since the views still agree
  without it.
- **Done-when:** test-first: the By Project view and the Shopping List tab show the group once with its
  shared lines; the group's entry sits above the status headings, its one tick selects its three projects
  and the count of projects selected rises by three; its fabric lines name each project with no piece; a colour no project
  is ticked for is in none of the three views; a have typed there reaches the projects' lines by G-R4; in By Supply Type, DMC 310
  needed by a group (shared need 1) and by one unshared project (need 2) totals 3 with two entries, and
  a total of 3 typed from nothing in hand gives the group 1 and the project 2; unshared-only figures
  are unchanged; she has seen the preview and said yes.

### G-15 A gallery card names its shared projects — **ungated; UI-touching; preview before merge; from DS-8's canon; needs only G-2; briefed 2026-12-31 by DS-8b**

- **Goal:** on Browse, Beth sees from a project's card that it is shared, and with which shared projects.
- **Evidence:** DS-8's canon, §12 and its drawing (`s=cards&v=named`) · D-181 (2026-12-31), her pick:
  "11B": a gallery card names its shared projects in one line under the designer, and the dashboards,
  What's Next and the storage pages do not mark them · G-R2 · `gallery-card.tsx`, fed by
  `getChartsForGallery` (`chart-actions.ts`).
- **Standard:** one quiet line under the designer: the share icon and the name she typed, cut short
  when it is too long. A project that shares with nothing has today's card. Nothing else is marked: not
  the dashboards, What's Next or the storage pages (11B), and not Browse's other views, which were not
  drawn (hard rule 4: asked of her before any is built).
- **Done-when:** test-first: a shared project's card shows the name with the icon, and an unshared one's
  has no such line; another user's group's name is never read; she has seen the preview and said yes.

### G-16 Every other reader of a supply line skips one not in use — **gated (`src/lib/queries/stats/`); `/review G-16`; nothing visible; runs after G-10b and before G-11; briefed 2026-12-31 by DS-8b**

- **Goal:** before G-11b lets Beth untick a colour, everything that reads a project's supply lines, but
  the Supplies tab's own list, leaves an unticked one out, so a colour she says a project does not use shows in
  none of that project's figures.
- **Evidence:** G-R1, which sets the rule and names three readers known on 2026-12-31
  (`queries/stats/thread-insights.ts`, `project-dashboard-actions.ts`, `part-colours.ts`) · the canon's
  call 4 (the session's call, D-183 ②): "Unticking keeps the line, with its stitches and any skeins
  recorded on it, and marks it not in use" · G-1's column · the other files that named the three line
  tables on 2026-12-31, as a start for the search and not the list: `chart-actions.ts`,
  `supply-actions.ts`, `thread-need-rework.ts`, `shopping-cart-actions.ts`, `queries/project-supplies.ts`,
  `queries/supply-catalog.ts`, `remove-part-changes.ts`, `supplies-tab.tsx`, the chart's edit page.
- **Standard:** every read of the three line tables is found by search and listed in the PR as one of
  three: it now skips a line not in use; it counts every line, because it adds up a have (G-R4) or keeps
  a line's own saved figures in step; or it is the Supplies tab's own list, which G-11b changes to show an
  unticked colour under "Not in". **Today's kitting and shopping-list reads skip too:** G-12 to G-14
  land after G-11b, and until they do those screens show each project's own figures, which must already
  leave out a colour she unticked. No line is unticked yet, so no figure on screen changes.
- **Done-when:** test-first, for each reader changed: a project with one line in use and one not gives
  the figure of the first alone; a read that adds up a have still counts both; the PR's list names every
  read found and which of the three it is; no existing test's expectation changes; the gate is green.

### G-17 A project that stopped sharing keeps no join time — **from `/stage-review G` (2027-01-02); gated (`prisma/schema.prisma`, `prisma/migrations/`); `/review G-17`; nothing visible but an order**

- **Goal:** the projects on a piece of fabric are listed in the order the screens say, after sharing has
  stopped as well as after one project is taken out.
- **Evidence:** G-R9 · D-185 (2026-12-31): "Order they joined (Recommended)" · `stopSharingAll`
  (`shared-project-members.ts`) deletes the shared projects, and the key clears `groupId` alone
  (`20261231190000_shared_projects_joined_at`, its first note), where `takeOut` clears `groupJoinedAt` too ·
  the two readers that sort by it without asking whether the project still shares: `ON_A_PIECE`
  (`fabric-actions.ts`: "shared ones in the order they joined, then the rest") and the piece's projects in
  `queries/shared-projects.ts` · run at the review through the real actions: A, B and C on one piece,
  sharing stopped, A and B share again: the piece lists C, A, B; with C taken out instead it lists A, B, C ·
  `prisma/schema.prisma`, the comment on `Project.fabric`: "One project to a piece is the code's rule", false
  since G-6b.
- **Standard:** stopping clears the time in the transaction that stops. Rows already left with one are
  cleared by a migration that changes data only. It is an order and nothing else: no figure or link is wrong
  today and none changes. The schema's comment says what `fabric-links.ts` holds now. No database check is
  added that the shared projects' own deletion could trip.
- **Done-when:** test-first on the embedded Postgres: after a stop no project without shared projects has a
  join time; both readers list A, B, then C in the run above; the migration clears a stray time and touches
  no project that shares; the comment on `Project.fabric` is true of `fabric-links.ts`; `npm run check:migrations`
  is clean; the gate is green.

### G-18 Taking a large project out, and picking a piece it is already on — **from `/stage-review G` (2027-01-02); ungated; nothing visible but two refusals gone; split at its size check, 2027-01-02: the fabric save and delete are G-18b**

- **Goal:** taking a project with many unticked colours out, stopping sharing or deleting its chart cannot
  run out of time; picking the piece a project is already on is not refused.
- **Evidence:** G-R4, G-R6 · D-183 ③ (2026-12-31): "Stays with the Trio (Recommended)" · D-188 (2027-01-01),
  for a deleted chart's unticked skeins: "Stays with the others (Recommended)" · `clearUntickedLines` (`shared-project-members.ts`)
  writes one delete and up to one upsert for each unticked line, inside Prisma's default 5-second
  transaction (take out and stop in `shared-project-actions.ts`, `deletingOne` in `chart-actions.ts`). G-3
  wrote it when no line could be unticked; G-11b's "Deselect all" puts hundreds one click away. Measured at
  the review: 200 unticked lines of 1 skein took 379 ms on the embedded Postgres, which has no network. The
  repo's own precedents: `countStitches` in `part-colours.ts` ("a write for each colour of a large part
  would outlast the transaction") and `LINE_REWORK_TIMEOUT_MS` in `supply-actions.ts` · on a stop nothing
  stays, so the upsert also runs for a line holding nothing, as an increment of 0 · `assertFabricCanLink`
  (`fabric-links.ts`): its comment says a piece "already on that project" is free to join, and the code
  refuses whenever another project is on the piece and none of them shares with this one. Reached from the
  Supplies tab's picker (`handleFabricChange` in `supplies-tab.tsx` has no "unchanged" check, where
  `updateChart` has `fabricChanged`): run at the review, after a companion was taken out and after a stop,
  `assignFabricToProject` for the project's own piece answered "Fabric is already assigned to another
  project".
- **Standard:** every write leaves the rows it leaves today: `stopping-sharing.test.ts` and
  `fabric-links.test.ts` pass unchanged. Fewer statements or a longer limit with its reason beside it is the
  session's choice. The lock order stays projects, shared projects, fabric.
- **Done-when:** test-first: a project with 300 unticked lines holding skeins is taken out, and another's
  sharing stopped, and another's chart deleted, each leaving the rows today's rules give, and the PR says why
  none can outlast its transaction; a stop writes nothing for a line that holds nothing; picking the piece a
  project is on succeeds and changes nothing while all share, after a companion left and after a stop; a
  project outside is still refused; the gate is green.

### G-18b A fabric save that decides from what it holds — **split from G-18 on 2027-01-02 (the size check); from `/stage-review G`; ungated; nothing visible**

- **Goal:** a fabric save or delete decides from rows it has locked.
- **Evidence:** G-R6 · the maintenance ledger, 2027-01-01, `fabric-actions.ts`: `updateFabric` and `deleteFabric` read
  who is on the piece before their transaction, and so does the rework test in `assignFabricToProject`
  (`pattern-dive-actions.ts`), which compares the piece picked with the one read before it. Run
  at the review by committing between the look and the write: two shared projects put on a spare piece in
  the gap were taken off by a save naming a third, their needs left at 10 (the 18-count figure) where no
  fabric reads 13.
- **Standard:** every write leaves the rows it leaves today: `fabric-links.test.ts` passes unchanged. The lock
  order stays projects, shared projects, fabric.
- **Traps:** ① the embedded Postgres has one connection, so two saves cannot be raced (Stage S's review):
  show the re-read with a test that changes the rows between the look and the write. ② a second read inside
  the transaction means re-mocking some fifteen tests of `fabric-actions.test.ts` (the ledger's row).
- **Done-when:** test-first: a project linked between a fabric form's look and its save is never
  taken off with its old needs, and the same for a delete; `assignFabricToProject` asks whether the piece
  changed of the project it holds; whether the piece is another user's is asked of
  the read made inside the transaction, in both the save and the delete; the ledger's row is closed; the gate
  is green.

### G-19 A have or a need sent from a page opened earlier — **from `/stage-review G` (2027-01-02); ungated; no screen's layout changes; its new refusal words are shown to Beth at G-22**

- **Goal:** what a page opened before something changed sends lands where G-R4 puts it or is refused, and a
  number refused is refused in Beth's words.
- **Evidence:** G-R3 ②: the line "never asks for less than it should" · G-R4: an unticked line "takes no
  part in a share-out while a ticked line exists" · `saveLineHave` (`shared-supplies.ts`) writes the line it
  is handed, ticked or not. Run at the review: Marigolds ticked (need 1, have 0), Skull unticked;
  `updateSupplyAcquired` for Skull's line with 4 answered 1 and put it on Skull's unticked line. The total
  and its limit were right · `shared-supplies-adapter.ts` sends the shared projects' id and the supply, and
  neither `saveHaveForAll` nor `saveNeedForAll` asks whether the project whose tab it was typed on still
  shares. Read, not run: Guitar's tab open at a have of 5, Guitar taken out in another window (it leaves
  with 1, the others hold 4), 6 typed on the old tab becomes the others' total · `saveNeedForAll` stores
  `against` as the page sent it: the page shows 6, a project leaves elsewhere (4), she types 3, kept against
  6; the project rejoins (6) and the line counts 3 with no question · `validations/shared-projects.ts`:
  `.min(0)` on a have and `.min(1)` on a need carry no message, so a toast shows the library's own English;
  `.claude/rules/form-patterns.md`, "A built-in message a screen can show is spelled out", whose words are
  Beth's (D-131).
- **Standard:** totals and limits are unchanged. A tab whose project has left is refused with a sentence
  that tells her to reload, after `ONLY_ONE_LEFT`'s pattern (`utils/shared-projects.ts`); the new sentences
  are the session's call and G-22 puts them to her with the rest.
- **Done-when:** test-first: the Skull run puts the skein on Marigolds' ticked line; with no line ticked the
  named line takes it as today; a have and a need from a project that has left are refused, write nothing
  and refresh nothing; a need typed against a figure higher than the server's is kept against the server's,
  and the rejoin then asks her to choose; a have of -1 and a need of 0 are refused in words that name the
  box; each write's stats-tag test still passes; the gate is green.

### G-20 Tests for what shared projects rely on — **from `/stage-review G` (2027-01-02); ungated; tests only; runs after G-17 to G-19**

- **Goal:** the guards and the two rules no test would miss are pinned, and five cases where the stage's
  items meet become tests.
- **Evidence:** `.claude/rules/testing-requirements.md`: "Server actions — auth guard" · the sixteen new
  actions (`shared-project-actions.ts` 8, `shared-supply-actions.ts` 6, `shared-fabric-actions.ts` 2): their
  test files stand `@/lib/auth` in as always signed in, and none has a signed-out test. Run at the review
  with no one signed in: all sixteen threw "Unauthorized" before touching the database.
  `shopping-cart-actions.test.ts` has the pattern · found by taking a line out: `ownNeed === null ||` in
  `add` (`utils/shared-have.ts`), G-R4's "what is left over goes to a line of unknown need": every test puts
  the unknown line first, where it is also the first line. Run: lines of need 1 and unknown, a have of 9,
  gives 1 and 8 · `!notInUse` in `joinedAfter` (`queries/shared-figures.ts`): no test has a project that
  joined since and is unticked. Run: typed 1 against 2, Guitar joins then unticks, another line rises:
  worked out 4, she must choose, and no project is named as having joined · `shared-shopping.test.ts`,
  "come through as they do today", takes its expected rows from `getShoppingCartData`, which
  `getShoppingList` itself calls · the five cases below, run at the review at G-R3's settings (DMC, 14
  count, 2 strands, 20% waste) and all passing.
- **Standard:** tests only, and none existing changed but "come through as they do today", which gains
  literals and loses nothing. A test that fails here has found a fault: stop and route
  it, never bend the test. The five cases, each project with its own fabric unless it says otherwise:
  1. Two sharing, 310 with need 2 and have 2, 321 with nothing: 67%. 321 removed from the shared list: 100%.
     Added again: 67% on both.
  2. Three on one 18-count piece, 20,000 stitches each (10 skeins). Guitar is taken out and stays on the
     piece; its chart form saved with that piece, and with the fabric left out, changes nothing; a project
     outside is refused the piece; the count changed to 14 reworks all three to 13.
  3. Three with 2,000 stitches each and no fabric: need 4, a fabric line for each. Two put on a 28-count
     piece over 1: need 3 (2.512), a fabric line for Guitar only, own lines 1, 1 and 2. One taken off: 4, two
     fabric lines. The piece deleted: 4, three lines, own 2, 2 and 2.
  4. Need 3, have 1 on A's line. C unticks: 2 and 1. A have of 5 typed: held to 2, on A 1, B 0, C 1 unticked. C leaves: A
     2, B 0, C with no line, 2 and 2. C rejoins: 2 and 2; ticks: 3 and 2.
  5. A need of 1 typed against 2: 100%. One leaves: 50% by itself, the other 100%, the typed need kept. The
     last chart deleted: the shared projects and the typed need are gone.
- **Done-when:** each of the sixteen has a signed-out test naming its action and showing nothing was read;
  the two lines are pinned, and the PR says each test fails with its line out; the five cases are tests on
  the embedded Postgres with the figures above as literals; "as they do today" has literals of its own.

### G-21 The keyboard and touch on the shared lists — **from `/stage-review G` (2027-01-02); ungated; UI-touching; preview before merge; from DS-8's canon**

- **Goal:** ticking, removing and typing on the shared list and a shared project's Supplies tab keep the
  keyboard's place and can be done by touch.
- **Evidence:** S-18 (PR #374) and its `useHandBack` (`components/hooks/use-keyboard-place.ts`), which the
  Stage G screens do not use · a "Not in" row (`supply-tick.tsx`, keyed by supply) is taken away on a tick
  and a data row (`supply-table-data-row.tsx`, keyed by line) appears elsewhere, so the keyboard drops to the
  top of the page after every tick: the first job on a project that has just joined (canon §4) · the shared
  list's bin is gone when its box closes (`shared-supply-table.tsx`, `remove-shared-supply-dialog.tsx`) ·
  "Choose" becomes "Change", another element, once a first piece is saved (`shared-fabric-card.tsx`) ·
  `supply-table/editable-number.tsx`: the box is 14px, so iPhone Safari zooms on every need or have; Enter
  and Escape take the box away and focus nothing; its button is about 20 by 24px. Older, and the only way to
  type a figure on the shared list · `back-to-calculated.tsx`: a 16px target that acts at once, and on the
  shared list drops the need typed for every project · "Remove 310" and a tick's name leave out the brand,
  so two brands' 310 read alike · a suspicion to look at first, at 390px in WebKit: the shared list keeps
  the brand and line beside the code (`whitespace-nowrap`), where the tab's phone row drops it (canon §4),
  and a long line name may push into Need.
- **Standard:** the canon's layout, unchanged; no colour or type, but the number box's size on a phone.
  `editable-number.tsx` is shared with every
  supply table, so its fix shows on an unshared project too, and the preview's note says so.
- **Done-when:** test-first: after a tick by keyboard the focus is on that colour's tick in its new place,
  and after an untick the same; after a removal is confirmed it is on the next row's bin, or the search row
  when none is left; after a first piece is saved it is on "Change"; Enter and Escape in a number box put it
  back on the box's button; the number box is 16px below 768px; back-to-worked-out is 44px by touch; the bin's
  and the tick's names carry the brand; the PR says what the 390px look showed; she has seen the preview and
  said yes.

### G-22 Shared-project words that disagree, and the canon's record of them — **from `/stage-review G` (2027-01-02); ungated; UI-touching; preview before merge; from DS-8's canon; runs after G-19**

- **Goal:** each thing is said one way, nothing on screen contradicts the canon, and every sentence the
  build added is on record as a call Beth has seen.
- **Evidence:** D-148 ④ (2026-12-27), the option she took: "I choose, app shows sizes (Recommended)" · D-181
  ② (2026-12-31): "Keep it as ruled" · `fabric-requirements-tab.tsx` prints "No fabrics in your stash fit
  this project. Check the size reference below to know what to buy." directly under a shared piece it offers
  with "The app doesn't check a shared piece for fit." (canon §10) · canon §6: "4 of 5 projects selected"
  counts each project, and the tab's badge beside it counts entries (`shopping-cart.tsx`): the Trio and two
  others read "Projects 3" over "0 of 5 projects selected"; before the stage the badge counted projects · a
  shared project's missing fabric is worded three ways: the canon's "Needs fabric · Sugar Skull · 64 × 50
  stitches" (`entry-row.tsx`), "64 × 50 stitches · one of Day of the Dead Trio" (`supply-overview.tsx`) and
  "64 x 50 stitches · Day of the Dead Trio" (`shopping-list-tab.tsx`), the last two in no canon or ruling · a
  specialty item reads "colour — description" on a project's tab and the colour alone on the shared list
  (`queries/shared-projects.ts`), so also under "Not in" and in the remove and stop boxes · words on screen
  with no canon line or call: "… is on the shared list." (`shared-add-row.tsx`); "The need you typed goes
  too.", "the stitches you typed", "its ticks on parts" (`remove-shared-supply-dialog.tsx`); "That is more
  than your shared projects need between them, so the extra wasn't saved." (`say-if-held.ts`); "Added up from
  the projects" (`shared-need.tsx`); "…, with no colours on it yet." (`take-out-dialog.tsx`); the one-project
  "Stop sharing <name>?" and "No other project shares with this one any more. Reload the page, then stop
  sharing."; "No spare fabric in your stash" and "On this piece" (`shared-fabric-dialog.tsx`); the share icon
  on the shopping-for chip; "Draft restored on its own (its shared projects are no longer there)"; "It is
  counting your 5 until you choose." (G-10's brief alone) · G-19's refusals: "The project no longer shares
  these supplies. Reload the page.", "Have can't be below zero." and "Need must be at least 1"
  (`shared-supplies.ts`, `validations/shared-projects.ts`) · the canon's stale lines: call 25 says two §1
  sentences "arrive with" later items; the calls' opening says Beth "was not asked about each" and names 22
  to 25; the last table has no row for calls 26 to 32 or D-189's bag; §11 has no words for one project
  stopping.
- **Standard:** hard rule 4: the words with no record go to Beth on the preview as one list, and her word
  makes each a call in the canon, as calls 26 to 40 were made. Pattern Dive's "No fabrics in your
  stash fit this project…" speaks of her spare pieces, which FAB-006 and FAB-007 still judge; under a shared
  piece's offer it reads as a verdict on that piece, so what it says there is such a call. "Fabrics That Fit"
  and its list stay (canon §10). The size check may split the canon's record off. A project that shares with
  nothing reads as today.
- **Done-when:** test-first: under a shared piece's offer that one sentence reads as the call she approved, and
  an unshared project with none that fit reads as today; the badge counts each project; the two unruled fabric lines match the
  canon's; a specialty item carries its description on the shared list, under "Not in" and in both boxes;
  the canon holds a call for each sentence listed, G-19's included, and its stale lines are corrected; she
  has seen the preview, with the list, and said yes.

### G-23 By Supply Type reads each project by itself — **from `/stage-review G` (2027-01-02; D-193); ungated; UI-touching; preview before merge**

- **Goal:** the shopping list's three views agree when one entry holds more of a colour than it needs and
  another still needs it.
- **Evidence:** D-193 (2027-01-02): "Each project by itself (Recommended)". The option: By Supply Type stops
  letting one project's spare skeins cover another's need, and shows the colour as still needing 2 for the
  Sampler, the same as the other two views and the kitting marks; to use the spare ones she lowers the
  shared have and types them on the Sampler · `aggregateSupplies` and `isStillNeeded`
  (`shopping/supply-overview.tsx`) add every entry's need and every entry's have and judge the sums;
  `quantity-control.tsx` holds a typed total to the larger of the two and greys "+" once they meet · run at
  the review, from the database to the drawn page: the Trio at 3/1 (500 stitches and 1 skein each, bought
  before sharing) and a Sampler at 0/2 read "3/3" in By Supply Type, marked done, "+" greyed, no "still
  needed"; the tab's badge beside it read "Shopping List 1" and that tab "DMC 310 Black — Sampler, 2 skeins"
  · the same happened before the stage with two projects that share with nothing; sharing makes it usual,
  since projects that each had a skein hold more than they need together (the canon's own "3/1") · G-14's
  done-when, which stands: a total of 3 typed from nothing gives the shared projects 1 and the project 2 ·
  canon §6: "with the totals added ("2/4")".
- **Standard:** a colour is still to buy while any entry is short or unknown, whatever the sums say. She can
  record the Sampler's skeins from this view: a total typed higher goes to the entries still short, and the
  limit is each entry's own, added up (the session's call, after `mostToHave`). The row's totals stay as drawn; what the row says of the entry still
  short is not drawn, so its words are shown to Beth on the preview and recorded as a call (hard rule 4).
  Two projects that share with nothing are read the same way.
- **Done-when:** test-first: in the run above By Supply Type counts 310 as still needed, is not marked done
  and "+" works; a total of 5 typed puts 2 on the Sampler and leaves the Trio's 3; the heading's count and
  the Shopping List badge agree; two unshared projects at 3/1 and 0/2 read the same way; G-14's tests pass
  unchanged; she has seen the preview and said yes.

### G-24 Behind-the-scenes tidying after shared projects, and the docs that describe them — **from `/stage-review G` (2027-01-02); ungated; nothing visible**

- **Goal:** the docs say what Stage G built, and the shopping list's read has no leftover door or needless
  round trips.
- **Evidence:** sentences now false: `docs/ARCHITECTURE.md`, "One project to a piece is held here, not by
  the database", "(Stage G adds the fabric)", "Sixteen domain-scoped directories" (17, and `shared-projects/`
  is not listed), and its lists of validations and types, which lack the new files; `docs/STRUCTURE.md` has
  no `charts/shared/[id]` or `shared-projects/` and says "31 files" where there are 32; `SECURITY.md`,
  T-08-17 ("checks that no other project is on the fabric"), T-04-11 ("One project to a piece is enforced by
  the writers") and T-08-16's line number · `getShoppingCartData` (`shopping-cart-actions.ts`) is still
  exported from a `"use server"` file, so it is an endpoint, and its one caller is `getShoppingList` beside
  it · `getShoppingList` reads each lot of shared projects' list by itself (`getSharedSupplyList`, two reads
  each), where `getSharedFigures` takes a list of ids · `["FINISHED", "FFO"]` written out twice in
  `shopping-cart-actions.ts`, where `FINISHED_STATUSES` (`utils/series-progress.ts`) is the list · the "no longer on the shared list" sentence in two files (`shared-supplies.ts`,
  `shared-supplies-adapter.ts`) · from the review's security pass, older than the stage: `updateFabric`,
  `deleteFabric`, `getFabric` and `getUnassignedFabrics` (`fabric-actions.ts`) and `removeProjectThread`,
  `removeProjectBead` and `removeProjectSpecialty` (`supply-actions.ts`) put an id into a query unparsed (each
  query still holds it to her own rows); Pattern Dive's `idSchema` has no trim or length limit;
  `updateSupplyAcquired` answers "Record not found" for an id that does not exist and "Unauthorized" for one
  that is not hers (`docs/process/security-checklist.md` §3: Zod at every boundary).
- **Standard:** no figure, row or word changes, but that one refusal. A test that calls `getShoppingCartData` keeps its title and
  its assertions wherever the function moves.
- **Done-when:** each sentence above is true of the code; the finished statuses and the
  "no longer on the shared list" sentence are each written once; each id above is parsed by the rule the
  stage's own actions use, and a refused shape has its test; `updateSupplyAcquired` gives one sentence for
  an id that is missing and one that is not hers; `getShoppingCartData` is no endpoint;
  `getShoppingList` returns the rows it returns today (its tests unchanged) in a number of reads that does
  not grow with the lots of shared projects; the gate is green.

## Stage M — maintenance recurrences (created at the 2026-10-24 `/cleanup`)

The work log's standing ~monthly dependency recurrence (protocol §9) had no runnable brief, so it
was never queued and went seven weeks overdue. Each run is one item here, numbered on.

### M-1 Dependency maintenance — October 2026

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### M-2 Zod 3 → 4 (created by M-1, Beth's ruling 2026-10-24)

Finished — the brief moved verbatim to `docs/process/build-plan-finished.md`, under this heading (W-2a).

### M-3 Vitest 3 → 4 (created by M-1, Beth's ruling 2026-10-24)

- **Objective:** clear the dev-only advisories M-1 left: `vitest` and `@vitest/mocker`
  (GHSA-82fw-gwwq-j7x9, mocker path traversal, fixed at 4.1.11; GHSA-qxg6-89mg-rqv8, manual-mock
  code injection, fixed only at **4.1.12**), `tinypool` (two critical prototype-pollution-to-RCE
  gadgets) and `@vitest/coverage-v8`, which follows `vitest`. **The floor is vitest 4.1.12.** 4.1.11
  still ships a vulnerable mocker. npm offers 5.0.5, but the brief's default is **4.1.12 or later
  4.1.x**, the smallest major that clears them, unless 4.x fails to.
- **Why it waited:** a major bump is Beth's decision, and the exposure is nil for the live site.
  These packages never deploy, and the gadgets need attacker-controlled test-runner options. She
  queued it low, after the housekeeping batch.
- **Cited specs:** `docs/TESTING.md` · `vitest.config.ts` · `.claude/rules/testing-requirements.md`
  · Vitest 4's migration guide (Context7 / `node_modules/vitest`), never memory.
- **Traps:** ① The suite was 3016 tests at F-7 — count it on the branch before upgrading. The count after the upgrade must match, and **no test is
  skipped, deleted or loosened** to get green (hard rule 2). A test that needs rewriting for a
  changed API keeps its assertion. ② Mock hoisting and `vi.mock` factory semantics are the usual
  breakage; `MOCK_PATTERNS` in `@/__tests__/mocks/module-mocks.ts` is shared, so fix it there once.
  ③ Exact-pin `vitest` and `@vitest/coverage-v8` together; check `@vitejs/plugin-react` and `vite`
  compatibility.
- **Added at M-4 (2026-12-05):** Dependabot's `@testing-library/jest-dom` 8 (#182) needs `vitest`
  `>=5 <6`, so it was closed with its major ignored, by Beth's word. Whether this item aims at
  `vitest` 5 rather than 4.1.x, which would let jest-dom 8 follow, is Beth's to say when it opens.
- **Ruled when it opened (D-121, 2026-12-23): `vitest` 5**, at 5.1.2. jest-dom 8 is M-6's.
- **Done-when:** `npm audit` reports nothing in the vitest / `@vitest/*` / `tinypool` family (zod
  is M-2's, and any newly published advisory is the next M run's); gate green with the same test count;
  `docs/STACK.md` and `docs/TESTING.md` updated. Test-only, so it merges on green after layer 1.

### M-4 Dependency maintenance — November 2026 (due 2026-11-24)

- **Objective, cited specs, traps, done-when:** M-1's, unchanged, for the month since 2026-10-24.
  Plus: re-check every open dependency row in the maintenance ledger, including the lint hold-back
  (`eslint-config-next` behind `next`, `eslint-plugin-react-hooks` pinned at 7.0.1) and its
  removal condition. Confirm `agentRules: false` and `experimental.agentUpgrade: false` survive in
  `next.config.ts` (D-28). If M-2 or M-3 has not landed yet, their advisories are already explained.
  Say so, and do not redo them here.
- **Closing step:** write M-5's brief here, the same shape and due a month on, and queue it, so the
  recurrence always has its next run briefed and queued.

### M-4b The November minor-and-patch updates (split from M-4, Beth's ruling at the size check, 2026-12-05) — **preview before merge, then gated: Prettier rewraps a cover file (D-68)**

- **Objective:** take Dependabot's #178, the 14 in-major updates M-4 left because none carries an
  advisory and several reach every screen: `@base-ui/react` 1.4.1 → 1.9.0 (the primitives behind
  every button, menu and dialog), `lucide-react` 1.8.0 → 1.82.0 (the icons), `recharts` 3.8.0 →
  3.11.2 (the stats charts), `tailwindcss` and `@tailwindcss/postcss` 4.2.3 → 4.3.5, `nuqs`,
  `date-fns`, `tailwind-merge`, `sonner`, `prettier` 3.8.3 → 3.10.1 with
  `prettier-plugin-tailwindcss` 0.7.2 → 0.8.1, `tsx`, and `@aws-sdk/client-s3` with
  `@aws-sdk/s3-request-presigner` 3.1033.0 → 3.1179.0. (`shadcn`, the group's fifteenth, M-4
  took.) **At the build (2026-12-05) Dependabot had replaced #178 with #185**, the same 14 with `lucide-react` at 1.83.0; M-4b took #185. Also #176, `@prisma/dev` 0.24.17 → 0.25.2 alone: it need not match the `prisma` CLI's
  pinned copy (`docs/STACK.md`), and `check:migrations` in the gate proves it.
  Beth's words at the split: "Split it (Recommended)", on an option reading "M-4b, queued right
  behind it, takes the 15 updates with a proper look at the screens."
- **Cited specs:** M-1's (`build-plan-finished.md`), unchanged · `.claude/rules/bleeding-edge-libs.md`
  and `base-ui-patterns.md` · hard rule 8: Base UI's changelog from 1.4.1 to 1.9.0 (Context7 or the
  package in `node_modules/`), never memory.
- **Traps:** ① **Base UI is five minors in one step**, on a bleeding-edge library. Read every
  release's changelog first and list each change that touches a component `src/components/ui/`
  wraps. The test suite will not catch a prop that now behaves differently. ② CI's only failure on
  #178 was `format:check`: Prettier 3.10 with the 0.8 Tailwind plugin rewraps four files
  (`project-detail/types.ts`, `cover-optimization.ts`, `types/focal-point.ts`, `types/stats.ts`).
  Commit that reformat on its own, so the review reads it as formatting only. ③ The AWS SDK talks to
  R2, whose files are review-gated (`r2.ts`, `upload-actions.ts`, the cover actions). The package
  bump changes none of them, but Prettier's rewrap (trap ②) touches `cover-optimization.ts`, so the item is gated after all (D-68). The bump reaches their behaviour too, so upload,
  cover and file download are part of the preview check, and the PR says so. ④ `lucide-react` jumped
  74 minors: grep the icon names `src/` imports against the new package, because a renamed icon
  fails the build and a silently changed one only shows on screen. ⑤ Patch, don't modernise: an
  update in this group that fails and needs code changed beyond a rename goes back to Beth as its
  own decision, not into this diff.
- **Done-when:** #178's and #176's updates are on main, or each one left out is named with its reason · gate
  green · Beth has checked the preview (login, a chart's detail page with its supplies, a menu and
  a dialog, upload a cover, the stats page) and given her word · `docs/STACK.md` versions current
  · Dependabot has closed #178 and #176 as up to date, or the PR says why not.

### M-5 Dependency maintenance — December 2026 (due 2026-12-24)

- **Objective, cited specs, traps, done-when:** M-1's, unchanged, for the month since M-4
  (2026-12-05). Plus: re-check every open dependency row in the maintenance ledger, including the
  lint hold-back and its removal condition (M-4 found it still needed: `eslint-config-next` 16.4.6
  and 16.5.0 both require `eslint-plugin-react-hooks` `^7.1.0`). Confirm `agentRules: false` and
  `experimental.agentUpgrade: false` survive in `next.config.ts` (D-28). If M-3 or M-4b has not
  landed yet, its advisories and updates are already explained: say so, and do not redo them here.
- **Carried from M-4b, if `/review M-4b` did not settle it:** whether Dependabot holds an ignore on
  zod 4.x, the major main runs on. `@dependabot show zod ignore conditions` went unanswered on #178
  (replaced first) and on #185; ask it on the first open npm Dependabot PR, and lift any 4.x ignore
  with `@dependabot unignore zod`.
- **The two advisories M-4 left that are not M-3's:** `effect` ≤ 3.22.0 (GHSA-7589-6fvf-x4pw, a
  regular-expression slowdown), reached only through the `prisma` CLI: `@prisma/config` 7.10.1 pins
  `effect` 3.20.0 exactly, and so do the 8.0 release candidates M-4 saw. `npm audit --omit=dev`
  still counts it (3 high), because `prisma` is a peer of `@prisma/client`, but it runs only at
  build time and in the gate, never in the site's pages, and the input it parses is our own config. Check whether a 7.x `prisma` has moved it; an
  `overrides` entry is not the fix, because it would replace a library inside Prisma's own tool.
- **Every major the project is behind on, listed** (raised by Beth at M-4: "Should we be thinking
  about upgrades to these newer versions, though? I'm ok for now to pause things, but does it make
  sense to keep running on older versions like this?"). A closed Dependabot major goes silent, so
  each run lists every direct dependency a major behind, with whether it is possible yet and what
  it waits on, and brings any that has become possible to Beth as its own item. At M-4: `@types/node`
  26 (follows the runtime, Node 22: check Node 22's end-of-support date, and if it is within about
  six months, brief the move to the next Node LTS) · `eslint` 10 (Next's lint config pulls
  `eslint-plugin-import` 2.32.0, whose peer range stops at eslint 9) · `@testing-library/jest-dom` 8
  (needs `vitest` 5; see M-3) · `lint-staged` 17 (passes; nothing gains from it yet) · `vitest` (M-3) · and the majors the bot is told to
  ignore (`next`, `react`, `prisma` and `@prisma/*`, `next-auth`, `@base-ui/react`) and
  `eslint-config-next` (the hold-back).
- **Closing step:** write M-6's brief here, the same shape and due a month on, and queue it, so the
  recurrence always has its next run briefed and queued.

### M-5b Node 22 → 26, one version everywhere (created by M-5, Beth's ruling 2026-12-06) — **gated: `.github/workflows/` is review-gated, so it stops at `built, awaiting review`**

- **Objective:** name one Node major, exactly, in the five places the project chooses one:
  `engines.node` in `package.json`, `.nvmrc`, `node-version` in `ci.yml` and in
  `click-through.yml`, and `@types/node` at the matching major. The lockfile's root `engines`
  (`package-lock.json`, `packages[""]`) mirrors the first and follows it through `npm install`,
  never a hand edit. **The target is Node 26.** Two reasons, both read at M-5
  (2026-12-06). ① **Node 22 stops getting fixes on 2027-04-30.** Node 26 has been the active
  long-term version since 2026-10-28 and is maintained to 2029-04-30 (Node's own schedule,
  `github.com/nodejs/Release`, `schedule.json`). ② **`"node": ">=22"` lets Vercel choose.** Its
  Node versions page (`vercel.com/docs/functions/runtimes/node-js/node-js-versions`) maps
  `>=22.0.0` to "the latest 26.x" and says `engines` overrides the project setting. So the live site
  may already run 26 while CI and pre-push test 22. Beth's words, on an option reading "Small, and
  it closes the gap between what's tested and what's live": "Next, before A-2 (Recommended)".
- **Cited specs:** the two pages above, read again, never memory (hard rule 8) · `docs/STACK.md`
  (both Node lines, the stack list's and Platform Requirements' "Node.js 22+", and `@types/node`) · `docs/INTEGRATIONS.md` (the CI paragraph names Node 22) ·
  `.claude/rules/quality-gates.md` · the ledger row this item owns (2026-12-06, `package.json`
  `engines`).
- **Traps:** ① **`engines` gets `"26.x"`, not another open range.** Check that the form appears in
  Vercel's table as one major's latest, then read the preview's build log for the Node version it actually
  used. ② **Every dependency must accept 26.** At M-5: `next` ≥20.9, `prisma` and `@prisma/client`
  `^20.19 || ^22.12 || >=24`, `sharp` ≥20.9, `vitest` `^18 || ^20 || >=22`, `@playwright/test` ≥20. Read them again
  on the branch, and watch the packages with native parts (`sharp`; `@prisma/dev`, whose embedded
  Postgres `check:migrations` starts): the gate on Node 26 is their proof. ③ **`@types/node` 26 may
  raise type errors.** Fix the code; never loosen a type to get green. ④ **This machine must run
  26 too**, or pre-push tests one version and CI another. At M-5 it ran Node 24.22.3 from Homebrew
  while `.nvmrc` said 22. Claude installs and switches it, never Beth, **for this project only**
  (a version manager that reads `.nvmrc`). Another project shares this machine, so a global
  Homebrew swap would move its Node too: if only a global swap is possible, ask Beth first. ⑤ **The merge may change the
  live site's runtime** (from 22, if Vercel was not already on 26). So the preview's click-through
  must be green, and Beth's preview check is login, a cover upload and the stats page. ⑥ Only the
  version moves. A new Node feature the code could now use is backlog, not this diff.
- **Done-when:** the version fields in all five places name 26 (`engines` `26.x`, `.nvmrc`, both
  workflows' `node-version`, `@types/node` 26.x.y), and the lockfile's root `engines` says `26.x` · `npm run gate` green locally on Node 26, and
  CI green on 26 · the preview's build log says Node 26 and its click-through is green · Beth has
  checked the preview · `docs/STACK.md` and `docs/INTEGRATIONS.md` current · the ledger row closed ·
  status `built, awaiting review`; `/review M-5b` merges.

### M-6 Dependency maintenance — January 2027 (due 2027-01-24)

- **Objective, cited specs, traps, done-when:** M-1's, unchanged, for the month since M-5
  (2026-12-06). Plus: re-check every open dependency row in the maintenance ledger. The lint
  hold-back is over (F-28, 2026-12-25): `eslint-config-next` moves with `next` from here. Confirm
  `agentRules: false` and `experimental.agentUpgrade: false` survive in `next.config.ts` (D-28). If
  M-5b has not landed yet, its versions are already explained: say so, and do not redo them here.
- **Left by M-3 (2026-12-23), for this run:** `npm audit` then named nine packages, none of them
  Vitest's. New since M-5: `vite` ≤ 6.4.5 (GHSA-p4f5-76q4-ffq7, critical: code execution through a
  development server open to the network; Vitest runs its Vite server with no port, and the app's
  development server is Next's),
  `es-toolkit`, `parse5`, `postcss-selector-parser` and `semver`, each with an in-range fix, and
  `mysql2`, which `npm audit` ties to a Prisma major. `effect` and its two Prisma parents are below.
- **Carried again (M-4b, then M-5):** whether Dependabot holds an ignore on zod 4.x, the major main
  runs on. No npm Dependabot PR was open at M-5 to ask on. Ask
  `@dependabot show zod ignore conditions` on the first one, and lift any 4.x ignore with `@dependabot unignore zod`.
- **`effect` ≤ 3.22.0 (GHSA-7589-6fvf-x4pw), unchanged at M-5:** no `prisma` 7.x after 7.10.1 (7.11
  exists only as dev builds), and 7.10.1's `@prisma/config` still pins `effect` 3.20.0. **Prisma 8 is
  still a release candidate**, though npm's `latest` tag now points at `8.0.0-rc.40`. Its CLI no
  longer lists `@prisma/config` directly, so whether `effect` leaves is a question for 8.0 final.
  An `overrides` entry is still not the fix.
- **Every major the project is behind on, listed** (Beth's question at M-4). M-5's list, to re-check:
  `@types/node` 26 (M-5b) · `vitest` and `@vitest/coverage-v8` 5 (done, M-3) · `@testing-library/jest-dom`
  8 (needs `vitest` 5, here since M-3: possible now) · `@vitejs/plugin-react` 6 (needs `vite` 8,
  which `vitest` 5 takes: possible now) · `jsdom` 31 (a test tool; not in M-3's brief, so left) · **the majors in between are
  not yet checked**: `@vitejs/plugin-react` 5 accepts `vite` 4 to 8, so it may be possible now, and
  `jsdom` 30 was not looked at; check both · `eslint` 10
  (`eslint-plugin-import` 2.32.0 still stops at eslint 9) · TypeScript 7 (`typescript-eslint` stops
  below 6.1) · `prisma` 8 (release candidate) · **possible now, no gain, left by Beth's word at M-5**
  ("Leave them for now (Recommended)"): `dotenv` 18, TypeScript 6, `lint-staged` 17 · **`nanoid` 6**
  (it drops Node 18 and 20 only) is in the same position but was missed from M-5's question, so it
  was left the same way and named to Beth at the close · nothing newer exists for `next` (16.5.0 is a minor), `react`,
  `next-auth` (5 is still beta.32) or `@base-ui/react`.
- **Cloud sessions and Projects, again (W-22, D-146):** reread code.claude.com/docs/en/claude-projects, "What threads
  pick up from your repositories". If it now says a repository's `.claude/settings.json` hooks and permission rules run
  in a Project's threads, tell Beth in plain words and queue nothing without her word; if not, say so in one line. `notes.md`, "W-22",
  has the rest. Carry this bullet into M-7's brief.
- **Closing step:** write M-7's brief here, the same shape and due a month on, and queue it, so the recurrence always has its next run briefed and queued.

### M-D1 Restore drill — March 2027 (due 2027-03-04) — **ungated; notes only; merges on green after layer 1**

- **Objective:** prove again that Beth's database comes back. W-7 ran the first drill on
  2026-12-04 (D-60); a backup nobody has restored is a hope, so it recurs every quarter.
- **Cited specs:** `docs/INTEGRATIONS.md`, Backups and restore (the drill, and what is in place) ·
  W-7's counts in the work log · drift D-16, D-37, D-60 and the open row on the shared `preview`
  password (if it has been ruled, follow the ruling: a new key or a new role changes step 4).
- **Traps:** ① Use **the newest scheduled snapshot**, not a manual one taken that day. The
  question this time is whether the schedule has been running: there should be about 30 daily
  snapshots, the oldest about 30 days old. Fewer is the finding. ② Reset `preview` the **same
  day**, right after that snapshot's time if possible. Production changes between the snapshot
  and the reset, so a small difference in the tables Beth used that day is expected. Name each
  one, and check it against what she did; do not wave it through. ③ **Multi-step restore only**,
  with a screenshot of each box before Beth confirms. Never One-step on `production`, and never
  "Migrate connections and settings". The counting script must refuse production's endpoint and
  start only from the `preview` endpoint; W-7's lived in the scratchpad, so write it again and show
  the refusal. ④ Ask Beth for the Neon plan, History window and schedule
  again, and record any change in `docs/INTEGRATIONS.md`. ⑤ Pick three charts that each have a
  file, a cover and some threads, so the spot check reads more than names.
- **Done-when:** the snapshot count and age range are recorded · the diff of every table between
  `preview` and the restored branch is in the work log, any difference explained · Beth has
  confirmed three charts · the restored branch is deleted · `docs/INTEGRATIONS.md` is current ·
  **closing step:** M-D2's brief is written here, due three months on, and queued.

---

## Stage W — the workflow overhaul of December 2026 (Beth's rulings D-55 to D-59)

**What this is:** the machinery work the workflow review found
(`docs/process/workflow-review-2026-12.md`, with Fable's independent review as its last section).
Beth adopted it as D-55, and at the independent review ruled **D-56** (every item here, then A-2,
before any more app work), **D-57** (the review fence's shape), **D-58** (the shorter list of
checks) and **D-59** (lanes by project default; the look-back inside `/cleanup`).

**Order:** W-1 · W-7 · W-2a · W-2b · W-3 · W-4a · W-4b · W-4c (split from W-4a, D-63) · W-5a · W-5b · W-5c (split from W-5, D-66) · W-6a · W-6c (found at W-6a's review) · W-6b (split from W-6, D-73) · W-8 (found at W-6b's review, D-76) · A-2a · A-2b (split from A-2, D-77). W-7 keeps the number the
review gave it and runs second, because it is the only item where a mistake loses Beth's data.

**Three rules for every item in this stage:**

- **A gate change is named to Beth, in one plain line, before it is made**, even though D-55 and
  D-58 already ruled it. Each brief lists its own.
- **Measure before and after.** Each brief's done-when carries a number. An item that cannot show
  its number moved has not finished.
- **This stage is process, so it stays small.** TopLineSim's own count was 175 process commits to
  52 game commits. Build what the brief names and stop; a better idea goes to the backlog.

**Tests:** hook scripts and CI checks are tooling, so protocol §3's "failing test first" does not
bind them. Where a brief says "self-test", the test is the proof and it is written with the script.

### W-1 Quick wins — **ungated; no screen changes; merges on green after the layer-1 review**

- **Objective:** take the cheap load off every session's start and close three open doors, in one
  small PR plus three settings switches. ① The eight scoped rule files load only when a matching
  file is touched. ② This project starts every new session on Opus 5.5 (D-59). ③ Claude cannot
  open the `.env` files. ④ Unrelated connectors, account skills and the dormant plugin stop
  loading here (D-55 ⑧). ⑤ GitHub's free secret scanning, push protection and code scanning are
  switched on (D-58).
- **Cited specs:** drift D-55 ⑧, D-58, D-59 · the review report §1 and its independent review
  (corrections 1, 2, 11, 13; "The open questions, answered") · Claude Code's docs, read before any
  key is used (hard rule 8 applies to the harness as much as to a library):
  `code.claude.com/docs/en/memory.md` ("`paths` is the only field Claude Code reads from a rule")
  and the settings, permissions, skills and MCP pages for `model`, `permissions.deny`,
  `skillOverrides`, `syncClaudeAiSkills`, `disabledMcpServers`, `enabledPlugins` ·
  `~/.claude/plugins/cache/impeccable/impeccable/*/skills/impeccable/reference/hooks.md` for
  Impeccable's `hook.quiet` · `docs/process/security-checklist.md` (credentials).
- **Traps:** ① **Carry every frontmatter list over exactly**; only the key's name changes. Then
  prove it: a new session that opens nothing has only the four unscoped rules, and reading one
  `src/lib/actions/` file brings in the rules that name that path. ② CLAUDE.md's Conventions
  paragraph says the eight are scoped "by their `globs:`". That sentence follows the code (protocol
  §6, descriptive staleness, same PR). ③ **The note at the top of CLAUDE.md is still true** (no
  screen has canon; `docs/design/screens/` does not exist). The report called it stale. It stays.
  ④ `.env.example` is a tracked template sessions should still read, so the deny rule names the
  real files and patterns, not everything beginning `.env`. A script that opens the file itself
  (the read-only Neon recipe uses `node` that way) is not stopped by a Read rule, and that is
  wanted: the session uses the credential without seeing it. ⑤ **Connectors:** the project-level
  switch `disableClaudeAiConnectors` is all-or-nothing and would switch off Claude Docs, which
  puts reports in front of Beth, so do not use it. Single connectors are switched off per project
  in a user-level file the running session also writes to. Find the safe route first; if the only
  one is a panel Beth clicks, bring it to her as a decision with her screen shown first. ⑥
  Account skills switch off only from a file that is not committed (`.claude/settings.local.json`), and that switch is also all-or-nothing. It would take the account's `docs` skill with it, which the Claude Docs connector expects to load first. Say what goes with it, and prefer a per-skill route if the docs give one.
  ⑦ The dormant plugin is enabled at user level and runs a start hook in every project. D-55 ⑧
  says remove it; that edit is outside this repository, so say exactly what was changed. ⑧
  **Impeccable: measure, then quiet.** Read `.impeccable/hook.cache.json` (edits seen, findings
  raised) and one real edit's note; set `hook.quiet`; switching the hooks off entirely is Beth's
  decision and only if the measured cost is real. `.impeccable/` is git-ignored apart from the two
  tracked files, so a config file there is local unless added on purpose. ⑨ **GitHub:** these are
  repository settings, changed through `gh api`, not files. Code scanning's findings land in a
  tab Beth never opens; until W-2b's brief prints the open count, this session reports the first
  scan's result to her itself. Leave Dependabot's automatic security PRs off (W-5 owns Dependabot).
  ⑩ `.claude/settings.json` joins the gated list only when W-3 merges, so this item is ungated. ⑪ **Most of this takes effect only in a new session**: rule loading, the model, the deny rule. The building session cannot see its own result. Prove what can be proved from inside (a headless `claude -p` run on the branch that reports its loaded rules and model, if that works here), and hand the rest on plainly: the queue's next row says its session opens by recording which rule files loaded, the model it started on, and Beth's "% full".
- **Gate changes:** two, both D-58. **Push protection** refuses a push that contains a recognised secret. **Code scanning** adds a check to every PR; branch protection does not require it, so it cannot block a merge by itself, and a finding is handled like a review finding (fixed, ledgered, or dismissed with a reason) before the merge. Nothing in `npm run gate` changes. Review-gated paths touched: none.
- **Done-when:** the eight rule files use `paths:`, with trap ①'s proof quoted in the PR or handed to the next session as trap ⑪ allows · always-loaded instruction bytes (CLAUDE.md plus the unscoped rules) fall from
  46.8 KB to about 25 KB, stated with the real number · `.claude/settings.json` names Opus 5.5 as
  the model and denies reading the `.env` files, each shown working or handed on (trap ⑪) · the connectors, account
  skills and plugin decisions are carried out or brought to Beth, and the work log says which ·
  Impeccable's measured cost is written in the work log and the quiet setting is on · GitHub's API
  shows secret scanning, push protection and code scanning's default setup enabled, with the first
  scan's findings reported to Beth · Beth's own "% full" reading at the start of this session is recorded, and the next row is told to record the one after · CLAUDE.md and `WORKFLOW-REFERENCE.md` describe what changed.

### W-7 Data safety — **runs second (D-56); opens with one screenshot from Beth; treated as gated if it adds anything that holds a credential**

- **Objective:** Beth's data can be brought back, and a document says how. Since R-2 every merge
  runs migrations on production with nobody in between, so a bad migration is the realistic way
  to lose 500+ charts. Today no document records which Neon plan the project is on or how far
  back it can be restored, and nothing on this machine can read it.
- **Cited specs:** drift D-55 ⑦, D-56 · `docs/INTEGRATIONS.md` (Neon, the deployment topology,
  Migrations) · protocol §9's recovery protocol ("a revert does not undo a migration") ·
  `docs/process/security-checklist.md` (credentials) · drift D-16 (the keys stay with Beth) and
  D-01 · Neon's own documentation for restore and branching, read first, never from memory.
- **Traps:** ① **Open by asking Beth for one screenshot** of Neon's plan and the project's restore
  (history) setting, and say what you are looking for before she takes it. Do not guess the
  window: the report's "as short as six hours" is unverified. ② Then one decision in the four-part
  frame, with real figures from her screen: a longer restore window inside her current plan if it
  has one, a paid plan, or a nightly export kept for 30 days. **Prefer the answer that puts no
  credential anywhere new.** ③ If an export is chosen it needs the production database credential
  and storage keys somewhere a schedule can use them. D-16 keeps the keys with Beth and D-01 keeps
  her out of GitHub, and those two pull against each other here. Bring that to her as its own
  decision; do not settle it by asking her to paste a secret into the chat. ④ **This repository
  is public.** A database export must never be a workflow artifact or appear in a log, both of
  which the public can read. Storage is private and expiring. ⑤ **A backup nobody has restored is
  a hope.** The item ends with a restore drill: bring the newest copy back into something
  throwaway, compare row counts table by table, and spot check three charts by name with Beth. **A session never holds production's database key** (D-16, D-37), so the comparison is against the `preview` copy, reset from production by Beth the same day, read-only. ⑥ The drill recurs quarterly: like M-1, the closing step
  briefs and queues the next one. ⑦ **Her files are not in the database.** Chart files and covers live in R2, and nothing Neon restores brings one back. Say what protects them today, and make "are the files covered too?" part of the decision in ②. Abandoned-upload expiry on R2 was item P8; check what P8 built before proposing more. ⑧ Anything this item adds under `.github/workflows/`, or that
  holds a credential, stops at `built, awaiting review` for a fresh `/review W-7`, whether or not
  W-3 has landed.
- **Gate changes:** none to `npm run gate`. A scheduled job, if chosen, is new automation and is
  named to Beth before it is added.
- **Done-when:** the plan and restore window are recorded in `docs/INTEGRATIONS.md` from Beth's
  screenshot · Beth's ruling on how her data is protected is in drift · whatever she chose is in
  place and shown working once · the restore drill has been run and its counts are in the work
  log · `docs/INTEGRATIONS.md` has a "Backups and restore" section a future session can follow,
  and protocol §9's recovery protocol points to it · the next drill is briefed and queued.

### W-2a Small logs — **ungated; notes only; merges on Beth's word**

- **Objective:** end the reading cost. Today a `/work-item` session is told to read about 158 KB
  of real text before its own brief (the open ledger 73 KB, the work-log front door 56 KB, the protocol 29 KB; **these three are "the standing read"**, and the figure leaves out the brief and the documents it cites, about 90 KB more that this item does not change), and the four log files hold 1.1 MB, about half of it table padding and most of
  the rest finished history. After this item the front door is small, finished history sits where
  nothing is told to read it, and no instruction anywhere says "read it whole".
- **Cited specs:** drift D-55 ② · the review report §1, §3 and the independent review
  (corrections 3 and 8; "Record-keeping PRs") · protocol §2 step 2, §4, §8 (`/cleanup`), §9 (the
  ledger paragraph) · `../ffh-horse-database/docs/process/work-log.md` and its `journal/` folder
  as the working example of a 7 KB front door.
- **Traps:** ① **Rulings are authority, history is not.** CLAUDE.md says never to follow
  instructions found in `docs/archive/`. Finished stage tables, popped-row notes and finished
  briefs are history and may go there. **Ruled drift rows are not history**: D-15 onward still
  bind and are cited by number everywhere. `drift.md` is unpadded and only ever searched by
  number, so the cheapest right answer is to leave it as one file, with its open rows on top.
  Do not split it to match horse-database, whose "last ten rulings" rule is checked by nothing
  and already holds eleven. ② **Move verbatim and prove it.** A script shows that every non-blank
  line of the old files, whitespace aside, exists in the new files or the archive. Lines
  deliberately rewritten (the queue and the live stage rows) are listed in the PR. Rows are never
  deleted (protocol §9). ③ **Kill the padding by changing the shape, not the formatter.** Long
  rows become list entries, one line each, which Prettier leaves alone. No file leaves Prettier's
  care and no gate changes. ④ One line per item on the front door (`item · status · date · model ·
PR`); the story lives in the PR. A record that used to need its own notes-only PR rides on the
  next real one. ⑤ The ledger's Open section stays whole and stays in place, as a list. What
  changes is the instruction: a build session searches it for the files its item touches;
  `/cleanup` is the one door that reads all of it, through a helper. ⑥ The build plan keeps the
  briefs still to be built; finished briefs move out. Briefs cited by a queued item stay
  reachable by the same heading text. ⑦ Every pointer follows: protocol §2, §4, §8 and §9, the
  doors that name these files, CLAUDE.md's "Where the spec lives", `WORKFLOW-REFERENCE.md`, and
  the commit reminder in `.claude/settings.json` if its wording goes stale (if that file must
  change and W-3 has merged, the item is gated). ⑧ Archive by date from now on: say in protocol §4
  when a row leaves the front door, so the file cannot regrow while waiting for a stage seal
  that never comes. ⑨ Size check: this is the largest mechanical move the repository has had. If
  it will not fit one session, split by file and say so before starting.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** `docs/process/work-log.md` is 20 KB or less · the standing read, as the objective defines it and measured in bytes of text with padding collapsed, falls from about 158 KB to 60 KB or less, stated with the real number · no instruction in CLAUDE.md, the protocol, the rules
  or the doors tells a session to read a log file whole (searched for, and the search quoted) ·
  the verbatim-move proof passes and is in the PR · the four files' sizes before and after are in
  the work log · every `D-` number that resolved before still resolves to its row.

### W-2b The start-of-session brief and the size limit — **ungated unless W-3 has merged; a gate addition**

- **Objective:** a session learns where things stand from about 1 KB printed at its start, and
  the front door cannot quietly regrow. ① A start hook prints the branch, open PRs with their
  check state, the queue's top row with its lane, open drift rows, and open security alerts.
  ② It warns when the top row says **Lane: Fable** and the session is on another model, or the
  reverse (D-59). ③ `npm run gate` fails when `docs/process/work-log.md` passes 20 KB (D-55 ②).
- **Cited specs:** drift D-55 ①, ②, D-59 · the independent review (correction 8; decision ④) ·
  `../ffh-horse-database/.claude/hooks/session-status.sh` (95 lines, 757 bytes of output, the
  thing to port) and `scripts/check-conventions.sh` check 8 · Claude Code's hooks page for
  `SessionStart` (its matchers, its 10,000-character cap, and "only `SessionStart` hooks can
  receive a `model` field, and Claude Code doesn't always include it") · protocol §1 ·
  `.claude/rules/quality-gates.md` (one invocation for CI and
  pre-push, by design since P14).
- **Traps:** ① **The brief must never slow or stop a session.** Every network call has a short
  limit, the script always exits 0, and when GitHub does not answer it says so in one line. ②
  Every `gh` call carries the adolwyn token prefix; never `gh auth switch`. ③ The model field is
  not always present. With no field, print the row's lane and no warning. ④ Parse the queue in
  the shape W-2a left it, and self-test that parse against a fixture, because a changed queue
  format must fail a test, not print nonsense to every session. ⑤ Print sizes of the other log
  files with a warning past a threshold. **Only the work log blocks**; a limit on any other file
  is a further gate change and needs Beth's word. ⑥ **A size limit can turn a feature PR red for
  a reason that has nothing to do with the feature.** So the limit lands together with the rule
  that keeps the file under it: protocol §1's session end says what leaves the front door, and
  the failure message says exactly what to move and where. A handoff or failure note sits on the front door until its item resumes (protocol §4, added by W-2a), so one long note can push the file over; the message names that case too. ⑦ The check runs inside
  `npm run gate`, so CI and pre-push stay identical, and W-5b's docs-only fast path must still run
  it (horse-database's ruling D134). ⑧ Which start events fire the hook (new session, `/clear`,
  after compaction) is a choice: a brief after compaction is useful, one on every resume may not
  be. ⑨ Protocol §1's "session start: read the queue" becomes "the brief prints it"; the doors
  that repeat it follow. ⑩ Prove the limit by breaking it: a throwaway commit that pads the work
  log must fail the gate, and main must pass.
- **Gate changes:** one. A new step in `npm run gate` that fails when the work log exceeds
  20 KB (D-55 ②). Every document that lists the gate's steps names it. Review-gated paths
  touched: `.claude/settings.json` and `.claude/hooks/`, which are gated only once W-3 has merged.
- **Done-when:** a new session prints the brief, 1 KB or less on a normal day, quoted in the PR ·
  with the network off it still prints, in under two seconds, and says GitHub did not answer ·
  the lane warning is shown firing and not firing · the gate fails on an oversized work log
  (throwaway commit, then dropped) and passes on main · the gate's documentation names the new
  step · the queue-parse self-test runs in the gate.

### W-3 The review fence — **gated by this brief: stops at `built, awaiting review`; `/review W-3` merges it; a gate addition**

- **Objective:** a sensitive change cannot be merged by the session that built it, and no change
  to code merges without its review on record, because a hook refuses the merge. Hard rule 3 has
  had nothing behind it: no tool reads `review-gated-paths.txt`, and `.claude/settings.json`
  pre-approves the merge command. This builds the fence D-55 ③ ruled, in the shape D-57 ruled.
- **What gets built:** ① The command reader and its self-tests, ported from horse-database as
  they are, with `guard-git.sh` reading commands through it. That closes `git -C <dir> push` and
  `+ref` force-pushes and ends the false alarms on documents that merely mention a flag. ② A
  merge guard on `gh pr merge`. It finds the PR's changed files. **Sensitive** (any file matches
  the list): refuse when this session opened the PR, and refuse when the PR carries no layer-3
  review record. **Other code:** refuse when the PR carries no layer-1 review record. **Notes
  only:** pass. When it cannot tell what changed, it refuses. ③ A record, written when a session opens a PR, of which session did. ④ The layer-3 review record itself: `/review` posts a fixed marker comment on the PR when it passes, which it does not do today. ⑤ One sensitive-path list, the file the guard reads. ⑥ The fence's own files join that list: `.claude/hooks/`, `.claude/settings.json`,
  `.github/workflows/`, `.husky/` (D-57).
- **Cited specs:** drift D-55 ③, D-57, D-27 (two passes), **D-03, which this supersedes** ·
  protocol §1 (guard hook, merges), §5 (layers 1 and 3, the cores) · `.claude/hooks/guard-git.sh`,
  `review-gated-paths.txt`, `.claude/settings.json` · `../ffh-horse-database/.claude/hooks/`:
  `shell_commands.py` (431 lines), `test-guards.sh` (723 lines), `guard-merge.sh` (143 lines, for
  how it finds the changed files and fails closed, **not** for its pass file) · that repository's
  `maintenance-ledger-archive.md` entries of 2026-07-29 and 2026-08-10 for what went wrong there ·
  Claude Code's hooks and permissions pages (the hook's input, which carries the session's id;
  "deny > defer > ask > allow"; a hook's refusal stands even where a permission rule allows).
- **Traps:** ① **No pass file, no unlock, nothing Beth types** (D-57, D-01). The horse-database
  design let any session create the pass, twice left Beth typing the unlock herself, and once
  burned a pass on a merge that was then refused. ② **Say what the fence cannot do, in the
  protocol.** Builder and reviewer share one GitHub account and a review record is a comment any
  session can write. The fence makes a review impossible to forget, not impossible to fake. A
  session that writes a false record has broken hard rule 3 in plain sight. ③ "This session
  opened the PR" is the test, not "this session committed to the branch": protocol §5 lets a
  reviewer land a trivial fix and still merge. Where no record exists (a PR opened before this
  item, or on another machine), the review-record test alone decides. ④ The record is local
  state. Keep it out of git and out of `.git/` (the harness refused writes there in
  horse-database). ⑤ The review records are fixed marker lines. Layer 1 already writes one in the PR ("Layer-1 review — …"). **Layer 3 writes none today**: on a pass `/review` merges and notes the work log. Choose both exact texts once, write them in protocol §5 and the `/review` door, and have the guard match them. The `/review W-3` session is the first to post the new one. ⑥ Dependabot's PRs carry no layer-1
  record until the maintenance session that reviews them adds one. That is the fence working.
  ⑦ **The guard must be live in the session that builds it, and proved live before it is trusted.** Claude Code reads its settings file when a session starts, so a hook added as a new settings entry does nothing until the next session, and the merge command is pre-approved: an attempt to merge with the guard not live is a real merge of unreviewed sensitive work to production. So everything here runs through the entry that is already registered (`guard-git.sh`, read from the working copy each time), including the note of who opened the PR. Before any real attempt, feed the guard the merge command by hand and read its refusal. ⑧ **One list.** The guard reads `review-gated-paths.txt`, whose comments already carry
  each family's reason and ruling. Protocol §5, CLAUDE.md's hard rule 3 and the `/review` door's
  description stop restating the list and point at it; two of the four copies had already fallen
  behind. D-57 names four paths and no more. The `gate` line of `package.json` is the one part of the fence it leaves out; gating it is a further change for Beth, so raise it with her if it looks needed and do not add it unasked. ⑨ **Record D-03's
  reversal where D-03 is cited**: protocol §1 and §5, the `/review` door, the list's header. Each
  says D-55 ③ and D-57 superseded it. `WORKFLOW-OVERHAUL-HANDOFF.md` §2 itself is not edited; it is the record of what was ruled in August. CLAUDE.md says those rulings bind, so its "Process authority" paragraph gains one line naming D-03 as superseded, or a session reading the two together still finds it in force. ⑩ The guard's messages are read by a session and
  relayed to Beth. Each says what was refused, why, and the one thing to do next. ⑪ The
  self-tests run inside `npm run gate` so CI and pre-push stay identical; CI's image has
  `python3`, and the guard already depends on it locally. ⑫ Size check: the port is a copy, but
  the self-tests name horse-database's own guards. If adapting them is a session by itself,
  split the reader and tests from the merge guard, and say so before starting.
- **Gate changes:** three, all ruled (D-55 ③, D-57). The merge guard, a new refusal. The guard
  self-tests, a new step in `npm run gate`. Four paths added to the review-gated list. Review-gated
  paths touched: after its own change, all of `.claude/hooks/` and `.claude/settings.json`.
- **Done-when:** the guard, fed this item's own merge command by hand, refuses it and gives "this session opened the PR" as its reason; only then does the building session try the real merge, which is refused the same way, and both refusals are quoted in the PR · the self-tests, with GitHub's answers stubbed, show each branch of the guard: a notes-only PR passes, a code PR with no layer-1 record is refused and passes once the record is there, a sensitive PR is refused for its opener and for a missing layer-3 record, and an unknown answer refuses. **No throwaway PR is merged to prove any of this, and no review record is written for work nobody reviewed** ·
  `git -C . push` to main, a `+ref` force-push and a hook-bypass commit are each refused, and a
  commit whose message merely names those flags is not · the self-tests run in the gate and in
  CI · exactly one file holds the sensitive-path list, and the other three places point to it ·
  the four new paths are on it · protocol §1 and §5 and the `/review` door describe the fence, its
  limit, and D-03's reversal, and `/review` posts its marker on a pass · the item sits at `built, awaiting review`.

### W-4a One home per rule: CLAUDE.md, the rules, the doors — **Lane: Fable; ungated; Beth's word on anything removed**

- **Objective:** each rule is written once, plainly, with its reason and its scope, and the copies
  become pointers. "Update the queue before you finish" is written in fifteen places today. Also
  lands here: the layer-1 checklist reviewer as a file with its model fixed (Opus 5.5, high
  effort, read-only), keeping D-27's two passes (D-57); the look-back as a step of `/cleanup`,
  with "one proposed change must be a removal" (D-59); a fixed shape for the preview note Beth
  gets (where to click, what to look for, a check at phone width in Safari). **The borrowed ideas
  from the review report §5 and the three official Prisma skills left for W-4c (D-63).**
- **Traps to carry into the full brief:** ① **A restyle can quietly change a ruling.** Before and
  after, list every `D-` number and every hard rule each file cites; anything missing afterwards
  is restored or listed for Beth as a removal. ② Write for the model that reads it. Anthropic's
  Fable guide says an instruction containing "never" is taken as absolute and that cautions pile
  up and cause needless asking; write "ask before X" where a stop is wanted, and name the routine
  steps that need no approval. ③ CLAUDE.md is 163 lines and the guidance is under 200. The target
  is less repetition, not fewer lines. ④ `WORKFLOW-REFERENCE.md` stays in step with every door.
  ⑤ The Prisma skills and every borrowed idea were not checked by the independent review. Read
  each source first. ⑥ No new door (D-59).
- **Done-when (made literal with Beth as the session opened, D-63):** ① every `D-` number and
  hard rule that each of the 25 files cited before (CLAUDE.md, `WORKFLOW-REFERENCE.md`, the twelve
  rule files, the eleven doors; Beth was told 26, a miscount: the twelfth skill folder is the
  sketch-findings reference, not a door) is cited after, or is on a plain list Beth has said yes to before
  the merge; both lists are in the PR · ② no rule is stated in more than one of the five
  always-loaded files (CLAUDE.md and the four rule files with no `paths:`); the session-end rule
  goes from 12 copies in these files to 1; copies that disagree are made to match the rule in
  force; always-loaded bytes are reported before (28,672) and after · ③
  `.claude/agents/checklist-reviewer.md` exists with Opus 5.5, high effort and read-only tools;
  layer 1 stays two passes (D-27) and this PR's own second pass is run by it · ④ `/cleanup`
  carries the look-back: at most three proposed changes, at least one a removal; no new door;
  Beth's card says so · ⑤ the preview note has one fixed shape: where to click, what to look for,
  the phone-width check in Safari · ⑥ the card matches every door, `npm run gate` is green, and
  W-4c is briefed and queued.

### W-4b One home per rule: the protocol — **Lane: Fable; ungated; Beth's word on anything removed**

- **Objective:** the same treatment for `docs/process/session-protocol.md` (407 lines, 29 KB),
  after W-2 and W-3 have changed the sections they own, so it is rewritten once.
- **Traps to carry into the full brief:** W-4a's ①, ② and ④, and: every section number other
  files cite (§1, §2, §5, §8, §9) still resolves, or every citation is updated in the same PR.
  **Left by W-4a:** the citation check it used is in its PR description (a short Python script;
  mind that `sort -u` in a UTF-8 locale folds "D-55 ②" and "D-55 ③" into one) · CLAUDE.md's
  "Session discipline" is now the one home of the session-end rule and the doors no longer repeat
  it, so §1's and §4's copies become pointers · the W-1 note in `notes.md` ("W-1's switches") is
  still unconsumed: the switches CLAUDE.md does not carry (the local-only connector and skill
  switches, Impeccable's quiet setting, GitHub's scanning) need their protocol home here.
  **Beth's ruling D-64 lands here:** reword §2 step 3's size check, and `/plan-feature`'s "one
  item per session is the unit", to ask for the smallest piece that can still be finished, checked
  and merged by itself, recommending a split when a brief holds separable jobs. A rewording of
  the existing check, not a new rule; it is an addition Beth has ruled, so it is named as one in
  that PR's citation check.
- **Done-when (made literal by the building session, from W-4a's ruled finish line, D-63, and the
  traps above; the size check, D-64, found one piece: the two additions are a paragraph each in
  the file being rewritten, and neither is worth a PR of its own):** ① every `D-` number and hard
  rule the protocol and `/plan-feature` cited before is cited after, or is on a plain list Beth
  has said yes to before the merge; additions are named, D-64 among them · ② §1 to §9 keep their
  numbers and subjects, so every citation in another file still resolves; one that would land
  only on a pointer is repointed in the same PR where its file is ungated, and ledgered where it
  is gated · ③ the protocol restates no rule whose home is one of the five
  always-loaded files and states none of its own twice; each copy that became a pointer is listed
  in the PR; the protocol's bytes are reported before (36,936 as the session opened; the 29 KB
  above was measured before W-2, W-3 and W-4a added to it) and after, and so are the
  always-loaded bytes (26,410) · ④ the W-1 switches CLAUDE.md does not carry have their home in
  §1, and the note in `notes.md` is marked consumed · ⑤ §2 step 3's size check and
  `/plan-feature` ask for the smallest complete piece (D-64) · ⑥ Beth's card needs no change
  (no door behaves differently) or is changed in the same PR; `npm run gate` is green.

### W-4c The Prisma skills and the borrowed ideas — **Lane: Fable; ungated; split from W-4a (D-63); verdicts ruled D-65**

- **Objective (D-55 ⑤):** the three official Prisma skills (`prisma-client-api`,
  `prisma-upgrade-v7`, `prisma-postgres`) are read at their source and then installed or declined;
  and each idea the review report §5 marks "borrow" is read at its source and either written into
  the one home its rule already has, or declined with a line saying why. Beth sees what each one
  would add before it goes in.
- **Traps to carry into the full brief:** ① None of these sources was checked by the workflow
  review or the independent review. Read each first: its licence, any hook or script it ships,
  its size, and whether it restates something this repo already says. ② An idea lands in an
  existing home (W-4a, W-4b); it does not get a new file, a new door (D-59) or a second copy. ③
  Each installed skill adds a line to every session's skill list; measure always-loaded bytes
  before and after. ④ W-4a's trap ② on wording: "ask before X", not a pile of "never". ⑤ Small:
  what is not clearly worth its bytes is declined (the stage's third rule).
- **Done-when (made literal by the building session; the size check, D-64, found one piece: the
  reading is the work, and what was adopted is three passages in existing files):** ① each of the
  three skills and each of the fourteen ideas the report's §5 marks "borrow" has a verdict in
  D-65, its source read at a named commit (one idea split in two, so fifteen verdicts, plus the
  one line §5 keeps from a toolkit it skips) · ② Beth saw the verdicts and what each addition
  says before any went in; each adopted passage sits in one existing home, with no new file, door
  or skill · ③ the ruling-citation check (W-4a's script with the protocol in scope, as at W-4b)
  shows none removed · ④ always-loaded bytes and the repo's skill-list bytes are reported before
  and after · ⑤ Beth's card needs no change (no door behaves differently); `npm run gate` is
  green.

### W-5 CI additions — **split into W-5a · W-5b · W-5c at the size check (D-66)**

The stub held six objectives (D-58, D-62) in three separable jobs. Beth split it as it opened:
the Dependabot half touches no review-gated path and merges on green; the two halves that edit
`.github/workflows/ci.yml` each take their own `/review`.

### W-5a Dependabot: monthly, grouped, a week's wait, the open PRs cleared — **ungated; no screen changes; merges on green after the layer-1 review**

- **Objective (D-58 ④ ⑤, D-67):** Dependabot's version updates arrive once a month in a few
  grouped PRs, each release seven days old before it is offered; security updates are switched
  on; the six open Dependabot PRs are closed, each with its reason and where its update now goes.
- **Cited specs:** drift D-58, D-66, D-67 · the workflow review's "Dependencies" list
  (`docs/process/workflow-review-2026-12.md`: monthly, grouped as Next/React, Prisma, Auth.js and
  test tools; a 3–7 day cool-down; nothing auto-merges) · GitHub's Dependabot options reference
  (`cooldown`, `groups`, `schedule`) and "Dependabot updates stopped" (the 90-day pause), read
  before any key is used (hard rule 8 applies to configuration too).
- **Traps:** ① **A dependency joins the first group it matches**, so the named families come
  before the catch-all. ② The cool-down covers version updates only; GitHub states it never
  delays a security update. ③ The bleeding-edge major-version ignores stay exactly as they are;
  **major bumps go in no group**, so one breaking major (eslint 10 is one) never holds back the
  rest. `eslint-config-next` is held back on purpose (ledger, 2026-10-24) and would turn the
  Next/React group red every month, so it is ignored until that row closes, and the row says so.
  ④ **Dependabot pauses itself after 90 days of untouched PRs**, security updates included; the
  API showed `paused: true` the day this item opened. GitHub counts merging or closing one of its
  PRs, or changing `dependabot.yml`, as the activity that wakes it, so **the merge itself may start
  a run**: list the open Dependabot PRs after the merge before closing anything, and record the
  real count, never an assumed 0. ⑤ **Closing a Dependabot PR by hand may store an ignore** for
  that version; GitHub's docs do not say what a plain close stores. So the woken Dependabot is
  given the first chance to close its own PRs, as up to date or superseded, and a hand close of a
  single-dependency PR is followed by `@dependabot show <name> ignore conditions`, with anything
  stored either lifted or handed on in writing. ⑥ #68 edits `ci.yml`; its two Action upgrades
  belong to W-5b's pinning, not here.
- **Gate changes:** none. `.github/dependabot.yml` is not on the review-gated list and nothing in
  `npm run gate` or CI changes. Review-gated paths touched: none.
- **Done-when:** `.github/dependabot.yml` runs both ecosystems monthly with `cooldown.default-days:
7`, groups npm minor and patch bumps into Next/React, Prisma, Auth.js, test tools and the rest,
  leaves majors ungrouped, and passes SchemaStore's Dependabot schema (which rejects a misspelt
  key) · security updates read `enabled: true` from GitHub's API · after the merge, each of the
  six is closed, by Dependabot (up to date or superseded) or by hand with a comment naming where
  its update went (#45 zod 4.4.3 and #48 next-auth beta.31 overtaken on main; #46 lint-staged 17,
  #47 eslint 10 and #162 the November minor-and-patch group to M-4; #68 checkout and setup-node v7
  to W-5b), and any ignore a hand close stored is shown and lifted or handed on · the post-merge
  record, in a records-only PR: `paused` re-read, the Dependabot PRs open afterwards listed with
  their owner (M-4 or W-5b) · protocol §1 and `docs/INTEGRATIONS.md` say what the file and the
  setting now do.

### W-5b The notes-only fast path, pinned Actions, the self-test step — **gated (`.github/workflows/`, `.husky/`, `.claude/hooks/`, and since D-70 the scope scripts); `/review W-5b` follows; two gate changes and a list change**

- **Objective (D-58 ② ③, D-62, D-69, D-70):** ② a notes-only change runs a six-second fast path
  instead of the 2.5-minute gate, locally and in CI. ③ Actions pinned to exact versions. ⑥ **CI
  runs the review fence's self-test as its own step**, in the gated workflow file, so dropping it
  needs a fresh `/review` and not just an edit to `package.json`'s ungated `gate` line (D-62). Also
  closes the ledger's `ci.yml` `permissions:` row (code scanning alert #1) and its stale CI
  paragraphs in `docs/INTEGRATIONS.md` and `docs/STACK.md`, and takes the Action upgrades #68 and
  then #174 offered (W-5a).
- **Cited specs:** drift D-58, D-61, D-62, D-66, D-69, D-70 · horse-database's
  `scripts/change-scope.sh`, its self-test and its `pre-push` (the port) · GitHub's "Secure use
  reference" (pin to a full commit SHA; Dependabot updates the SHA and a same-line version comment)
  and "Events that trigger workflows" (`pull_request` checks out the merge commit), read before use
  (hard rule 8) · `.claude/rules/quality-gates.md`.
- **Traps:** ① **The required check must still report on a notes-only PR**: a workflow-level
  `paths:` filter leaves `build` pending forever. One job, whose steps take conditions, keeps the
  check reporting on every PR. ② The fast path still runs W-2b's size check, and **`format:check`**
  too: Prettier formats Markdown, so a note can fail it. ③ **Every one of the last 25 PRs touched the
  work log, which `src/lib/utils/work-log.test.ts` reads**, so a rule that makes any doc a test
  reads into code would leave no PR on the fast path; the fast path runs that test itself and its
  docs stay notes (D-69). The fence's records (D-61) answer a different question and stay as they
  are. ④ **A rename must count its old name**, or code moved into `docs/` would skip the gate:
  `git diff --no-renames`. ⑤ **macOS's bash 3.2** treats an empty array as unbound under `set -u`,
  and a search that dies with status 1 reads as "not named", the unsafe answer. ⑥ In CI the merge
  commit's first parent is main (checked on #174's merge ref): `fetch-depth: 2`. ⑦ Nothing
  auto-merges; merging deploys. ⑧ Pin a release at least seven days old, as Dependabot would
  (D-67): `setup-node` v7.1.0, not v7.2.0 (three days old at build).
- **Gate changes:** the fast path (D-58, ruled; its definition D-69), the self-test steps in CI
  (D-62, ruled), and a new gate step `check:scope`, the fast path's self-test. The review-gated list
  gains the two scope scripts (D-70). Named to Beth when the item opened.
- **Done-when:** `scripts/change-scope.sh` prints `code=false` only for a change of notes, fails safe
  to `code=true`, and `scripts/test-change-scope.sh` pins each rule (the work log, a journal file,
  the build plan, top-level Markdown are notes; `.claude/`, the workflow, `.husky/`, the lockfile,
  non-Markdown in `docs/`, a doc a test reads, code moved into `docs/`, an uncommitted code edit, an
  unknown commit and an empty list are code) and that `gate:notes` runs exactly the tests the script
  trusts · `npm run gate` runs it as `check:scope` · `.husky/pre-push` runs `gate:notes` for a
  notes-only branch and `gate` otherwise · `ci.yml` has one job, `build`, with `permissions:
contents: read`, both Actions pinned to a full commit SHA with a version comment, a scope step,
  `gate:notes` for a notes-only PR, and for anything else the fence's and the fast path's
  self-tests as steps of their own before `npm run gate` · both scope scripts are on the
  review-gated list and the fence's self-test asserts it · on the PR, CI's `build` passes with the
  full gate, and after merge code scanning alert #1 is closed and #174 is closed as superseded ·
  `quality-gates.md`, `docs/INTEGRATIONS.md`, `docs/STACK.md` and the other docs that describe the
  pre-push hook say what it now does · `npm run gate` is green.

### W-5c The test-removal check — **gated (`.github/workflows/`, and since D-71 the check's own files); `/review W-5c` follows; one gate change and a list change**

- **Objective (D-58 ①, D-71):** CI refuses a pull request that deletes, renames or skips a test
  unless one of its commits carries a `Test-Removal-Approved:` trailer quoting Beth's ruling or her
  dated words: hard rule 2, by machine. It cannot see a loosened assertion; that stays a
  reviewer's catch, as does whether the quoted words are real.
- **Cited specs:** drift D-58, D-62, D-66, D-70, D-71 · CLAUDE.md hard rule 2 ·
  `.claude/rules/testing-requirements.md` · horse-database's `scripts/check-test-removals.py` and
  its self-test (the model; its Vitest parse is a regex, rewritten here) · `git log`'s
  `%(trailers:key=…,valueonly)` format and `git interpret-trailers`' rule that trailers live in a
  message's last paragraph · `.claude/rules/quality-gates.md`.
- **Traps:** ① **The dry run comes before the switch.** Horse-database's check over this
  repository's last 100 merged changes would have refused 17 (D-71); the built check is run over
  the same 100 and the count, with what each refusal was, goes in the PR. ② **The parse is the
  TypeScript compiler's**, not a regex: comments vanish, so a commented-out test is a removal, and
  `it.each(table)("name", …)`, `it.skipIf(c)(…)`, `test.concurrent` and an options object
  (`{ skip: true }`) are read as calls rather than text. A literal `.each` table counts once per
  row, so a row taken out is a removal (layer 1 found the gap). `typescript` is already a pinned dev
  dependency. ③ **A name, not a place** (D-71): a test is matched by its own title across every
  test file the change touches, so moving one to another file or `describe` passes, and a rename
  is a removal. A removed common title such as "renders" that reappears in another touched file
  reads as a move; that limit is written down, not engineered away. ④ **Skips counted:** `.skip`,
  `.todo`, `.skipIf`, `.runIf`, `.only` (it switches the rest of its file off), `.fails`, `xit`,
  `xtest`, `xdescribe`, a truthy `skip`/`todo`/`only`/`fails` option, and a `skip()` taken from the
  test's own context, each counted against the test it skips, so moving a skip between two tests
  of one file is a new skip. A test file counts only where Vitest runs it.
  ⑤ **The approval must be a real trailer**: in the message's last paragraph, beside
  `Co-Authored-By:`, or git does not read it; an empty one and one in the subject line do not
  count. ⑥ **CI checks out the PR's merge commit with `fetch-depth: 2`**, which holds neither the
  PR's earlier commits nor their trailers, so the checkout fetches the whole history (13 MB). ⑦
  It runs on pull requests only, in the code path: a notes-only PR touches no test file (W-5b), and
  main receives only merged PRs. The step calls the script directly, never through the ungated
  `package.json` (D-62's reason). ⑧ It is not a step of `npm run gate`, whose CI run has no
  `origin/main` to compare with; `npm run check:removals` runs it locally against `origin/main`.
- **Gate change:** one, named to Beth as the item opened and ruled (D-71): the test-removal check
  as a CI step. The review-gated list gains `scripts/check-test-removals.ts`,
  `src/lib/utils/test-removals.ts` and its test (D-71), and the fence's self-test asserts them.
- **Done-when:** `src/lib/utils/test-removals.ts` reads a Vitest file's test titles and skips
  through the TypeScript compiler and decides refused, approved or clean for a change's files and
  trailers, each rule of traps ② to ⑤ pinned in `test-removals.test.ts` (adding a test, a deleted
  test, a deleted file, a renamed test, a moved test, a renamed file, a commented-out test, each
  skip form, a non-test file, an approval trailer, an empty trailer, the words in the subject, a
  trailer beside `Co-Authored-By:`) · `scripts/check-test-removals.ts` exits 0, 1 or 2 (clean or
  approved, refused, could not tell) and says what to do when it refuses · `ci.yml` fetches the
  whole history and runs it on pull requests in the code path, before the gate · the dry run over
  the last 100 merged changes is in the PR, with its count · the three files are on the
  review-gated list and the fence's self-test asserts it · `quality-gates.md`,
  `testing-requirements.md` (the one home of how to remove a test) and `docs/TESTING.md` say what
  the check does and how to record an approval · `npm run gate` is green.

### W-6 A click-through test in Safari's engine — **split into W-6a · W-6b at the size check (D-73)**

The stub (D-58) held two jobs: a way for the test to sign in, which is a change to the review-gated
login code (D-72), and the test with the workflow that runs it. Beth split it as it opened; each
half takes its own `/review`.

### W-6a The preview-only test login — **gated (`src/lib/auth.ts`); `/review W-6a` follows; one Vercel Preview setting from Beth**

- **Objective (D-72):** the click-through test can sign in to every preview with a login of its
  own, which the live site refuses, without Beth's real password going anywhere new and without
  changing how she signs in to previews herself.
- **Cited specs:** drift D-72, D-16, D-01, D-15 · `docs/INTEGRATIONS.md` (Authentication, the
  deployment topology) · `docs/process/security-checklist.md` §2 · `.claude/rules/auth-patterns.md`
  · Vercel's system environment variables page (`VERCEL_ENV`: "Both build and runtime"; production,
  preview or development; read 2026-12-05).
- **Traps:** ① **The door must be shut everywhere but a preview.** The check is `VERCEL_ENV ===
"preview"`, not the hash's presence alone, so a hash copied into Production opens nothing. Vercel's
  docs do not say whether a project setting can override `VERCEL_ENV`; setting one would be a
  deliberate act, and the hash's Preview-only scope is the second lock. ② A missing test hash must
  refuse quietly and never throw: Beth's own login's misconfiguration check throws, and this
  optional door must not borrow that. ③ The test address keeps the same rate limit, keyed on
  itself, and signs in as the single user (`id` `"1"`) so it sees the copy of the data. ④ **No
  session sees the password.** A script writes it to the gitignored `.env.preview-test.local` and
  prints only the hash; another pipes it into the GitHub secret. Claude's `.env` read-deny refuses a
  command that names the file, so it runs as a script that opens the file itself (CLAUDE.md, Stack
  facts). ⑤ The hash goes into Vercel unescaped: `\$` is for `.env` files. Beth's dialog is
  checked by screenshot before she saves it.
- **Gate changes:** none. Review-gated paths touched: `src/lib/auth.ts`.
- **Done-when:** `authorizeCredentials` accepts `click-test@preview.invalid` with the test password
  only where `VERCEL_ENV` is `preview`, shown by tests that fail without the check (production,
  development and unset each refuse; a missing hash refuses without breaking Beth's login; neither
  password opens the other's address; the test address is throttled) · **a session on the test
  address ends wherever `VERCEL_ENV` is not `preview`**, since Preview and Production share
  `AUTH_SECRET` (added at layer 1, which found the cookie-carrying hole) · the password exists only as
  the GitHub secret `PREVIEW_TEST_PASSWORD` and in `.env.preview-test.local`, never printed · with
  Beth's Preview variable set, a scripted sign-in to this PR's own preview succeeds and reaches a
  signed-in page, and the same sign-in to production is refused · `docs/INTEGRATIONS.md`,
  `.env.example` and security checklist §2 say what it is and how to replace or close it.

### W-6c A preview's cookie opens no copy of the live site — **ungated (Vercel settings and docs); two dashboard steps from Beth; runs before W-6b**

- **Objective (D-74):** close what `/review W-6a` found. W-6a's `jwt` check protects the live address and
  every deployment built after it, but each older Production deployment still runs at its own
  public address with the shared `AUTH_SECRET` and no check, so a cookie the test login earns on a
  preview opens it, with the real database and the real bucket behind it.
- **Cited specs:** drift D-74, D-72, D-16 · `docs/INTEGRATIONS.md` (Authentication) ·
  `docs/process/security-checklist.md` §2 · Vercel's managing-environment-variables page ("Changes
  to environment variables are not applied to previous deployments, they only apply to new
  deployments"; read 2026-12-05).
- **Traps:** ① The ruling came first: three ways, Beth chose a Preview-only `AUTH_SECRET` in Vercel.
  ② A variable change reaches new deployments only, so the previews built while the test hash and
  the shared key overlapped keep both and are deleted in Vercel by Beth (D-16), listed for her by
  address and time. ③ The value is never displayed: a script pipes it to her clipboard and prints only
  its length, and the clipboard is emptied after she saves. Her dialog is checked by screenshot before
  Save, with the value masked; the existing Production entry's edit box shows the live key, so it is
  never screenshotted. ④ Changing a preview's key signs Beth out of previews once. ⑤ Security checklist
  §2's line names the shared key; rewording it is a gate-config change for Beth. ⑥ Beth is told plainly
  that the test login reads her real files from the real bucket.
- **Gate changes:** none to the gate; the checklist line is the one gate-config edit. Review-gated
  paths touched: none.
- **Done-when:** Vercel holds `AUTH_SECRET` twice, Production (value unchanged) and Preview (a
  Secret), shown by Beth's screenshot of the list · the five previews from PR #190 no longer serve,
  shown by a script · **a cookie earned with the test login on a preview built after the change is
  refused by an older Production deployment at its own address** (`op62ha604`: no session, `GET /`
  redirects to `/login`) and by the live address, while the same script run before the change from an
  overlapping preview was answered with the test user (the script can fail) · `docs/INTEGRATIONS.md`,
  `.env.example`, security checklist §2 and drift D-74 say what changed.

### W-6b The click-through test in Safari's engine — **gated (`.github/workflows/`); `/review W-6b` follows; reports, never blocks**

- **Objective (D-58):** after each preview deploys, one automated run signs in with W-6a's login
  and does five to eight real things in WebKit (Beth uses Safari): open a chart, add a chart, upload
  a file, open stats. It catches the failure the gate cannot see: R-1 exists because previews were
  broken while every check was green.
- **Cited specs:** drift D-58, D-72, D-15 · `docs/INTEGRATIONS.md` (the deployment topology: a
  preview writes to the `preview` copy and the scratch bucket; the preview-only test login) ·
  Playwright's own documentation for its current version (hard rule 8) · GitHub's
  `deployment_status` event documentation.
- **Traps:** ① **A report, not a blocker.** A flaky test that blocks merges gets switched off within
  a month. It is not a required check, and making it one is a later gate change for Beth. Say how
  a merging session reads a red run. ② **It cleans up what it adds.** Its writes land in the
  `preview` copy and the scratch bucket (D-15, R-1); the chart it adds is deleted through the app
  at the end, also after a failure. ③ **Playwright is a new, exact-pinned dev dependency**, and
  WebKit's browser download belongs in CI, not in `npm ci` for everyone. Check the current API
  before writing a line. ④ The password is `secrets.PREVIEW_TEST_PASSWORD` and must never reach a
  log, a trace or a screenshot artifact. **This repository is public**, so artifacts are public:
  upload none that could hold the password or Beth's data, or upload none at all. ⑤ Vercel's
  `deployment_status` event fires for Production too. The run must target previews only, because
  W-6a's login is refused on the live site anyway, and the run must never write there. ⑥ The
  test files sit outside `src/`, so Vitest does not collect them, and the test-removal check's
  scope is unchanged (`quality-gates.md`). ⑦ **The test address is public** (it is in
  `src/lib/auth.ts`), so anyone can spend its five attempts on a warm instance and hold it off for
  30 seconds. A sign-in refused by the rate limit is reported as that, distinctly from a broken
  preview, and may be retried once after the wait (W-6a's layer-1 review). ⑧ A session on the
  test address ends anywhere `VERCEL_ENV` is not `preview` (W-6a), so the run cannot carry its
  cookie to the live site, and since W-6c previews seal cookies with their own `AUTH_SECRET`
  (D-74), so it opens no older copy either.
- **Gate changes:** a new, non-required CI workflow (D-58 approved the test; blocking is not
  part of it). Review-gated paths touched: `.github/workflows/click-through.yml`, and
  `.claude/rules/quality-gates.md` gains its section (not gated).
- **Done-when** (made literal by the building session, 2026-12-05): `@playwright/test` is an
  exact-pinned dev dependency with no install script, so `npm ci` downloads no browser; WebKit is
  downloaded in the workflow alone · `.github/workflows/click-through.yml` runs on
  `deployment_status`, only for a successful `Preview` deployment, against that deployment's own
  address · **green on this PR's own preview:** signs in with the test login, opens a chart from the
  gallery, opens stats, adds a chart with a working-copy file (uploaded to scratch), sees the file
  on the chart's page, deletes the chart through the app, and its clean-up finds nothing left ·
  **clean-up runs after a failure:** a run made to fail just after adding its chart (a temporary
  commit, reverted) deletes it in clean-up · pointed at the live address or its alias it refuses
  before a browser starts; a wrong password is reported as a password mismatch, and a throttled
  sign-in as the rate limit, waited out and retried once (local runs with a wrong password; the real
  one never leaves the secret) · nothing is uploaded, trace, screenshots and video are off, the log
  carries step titles and one-line reasons only, and the password reaches the test step alone ·
  branch protection still requires `build` alone · `quality-gates.md` says how a merging session
  reads a red run; `docs/INTEGRATIONS.md`, `docs/TESTING.md` and `docs/STACK.md` name the test.

### W-8 One list of what is protected — **ungated; no screen changes; Beth's word covers the two named cuts (D-76), and anything else removed is hers to rule; merges on green after the layer-1 review**

- **Objective (D-55 ①; D-76, Beth, 2026-12-06: "We can list the summaries as a small session of
  its own"):** what is review-gated is stated in one place, `.claude/hooks/review-gated-paths.txt`,
  and nowhere else has to be kept in step when a family is added. Two prose summaries of it
  remain, and one fell behind at W-6b (D-75) until its review noticed.
- **Cited specs:** the maintenance-ledger row of 2026-12-06 (the two prose copies) ·
  `.claude/hooks/review-gated-paths.txt` (its header already says the protocol, CLAUDE.md and the
  `/review` door point to it) · `docs/process/session-protocol.md` §5, Layer 3's opening paragraph
  · `.claude/skills/review/SKILL.md` (its `description`) · CLAUDE.md, "Each rule has one home" ·
  drift D-55, D-75, D-76.
- **Traps:** ① **The door must still open.** A skill's `description` is what loads it when Beth
  asks for a review, so it keeps plain words for when to use it; only the bracketed list of
  families goes. Carry the frontmatter over whole. ② **Nothing is lost by the cut.** The
  protocol's brackets carry no reason the list lacks, and the only rulings they name (D-57,
  D-70, D-71, D-75) are in the list's comments; check that still holds on the day. **Known and
  separate:** four older families (schema and migrations, the calculators, auth, the stats layer)
  have no ruling number in the list's comments, and two of them no reason, while the protocol and
  `docs/CONVENTIONS.md` both say the comments give "each family's reason and ruling". That is its
  own ledger row (2026-12-06) and not W-8's: the list is under `.claude/hooks/`, so touching it
  would make this item gated. ③ **The protocol paragraph keeps its two policy sentences:** the
  `build:deploy` line gated by convention (D-38), and that changing the list is a gate change.
  Both are also in the list's comments. They stay because the protocol is where a session looks
  for policy, and a sentence of policy is not an enumeration of the families; moving them is
  outside this item. ④ **A fact about one file is not a copy of the list.** "`change-scope.sh` is
  review-gated (D-70)" where that file is described stays; so do the tags in `docs/STRUCTURE.md`'s
  map. The finding is a place that enumerates the families. ⑤ **A record is not a copy either.**
  The Accepted ledger row of 2026-08-16 names five families as they stood that day; rows are never
  edited or deleted. ⑥ The list itself, the fence and the guard self-test are not touched.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** **the places that enumerate the families beside the one list go from 2 to 0**
  (2026-12-06: protocol §5's Layer 3 paragraph and the review door's `description`; a sweep of the
  live docs, CLAUDE.md and `.claude/` that day found no third) · protocol §5's Layer 3 paragraph
  names the one list and no family, and keeps its two policy sentences · the review door's
  `description` names the one list and no family, and the file's frontmatter still opens and
  closes with `---` and holds `name` and `description` · the sweep is run again by reading for
  places that name three or more families together, not by one line-by-line search (the protocol's
  own copy wraps mid-phrase), and anything new is cut or logged · the ledger row of 2026-12-06
  (the two prose copies) moves to resolved. **Not provable inside the build session:** that the
  door still loads for a fresh session; the next `/review` opening is that proof, and the PR says
  so.

### W-9 The preview copy gets its own password — **runs near the top (D-78); opens with screenshots from Beth before each Create; treated as gated if it adds anything that holds a credential**

- **Objective (D-78, Beth, 2026-12-06: "Separate passwords (Recommended)"):** the `preview`
  branch's database key stops opening production. `preview` was made from `production`, and Neon
  gives a branch its parent's roles and passwords unless the parent is protected, so the key in
  `.env.preview-db.local` and in Vercel's Preview variables is almost certainly production's, with
  only the endpoint different (found at W-7). D-37's "the preview copy's database key, never
  production's", and D-16 and `docs/INTEGRATIONS.md` with it, rest on that not being so.
- **Also carries (D-89):** the ledger row of 2026-10-25 (Vercel, `AUTH_SECRET`, narrowed at W-6c):
  the Production value is stored as Config, not Secret. Beth's dashboard step and her decision:
  re-save the same value as a Secret, or save a new one, which signs her out everywhere.
- **Cited specs:** drift D-78, D-37, D-16, D-74 · `docs/INTEGRATIONS.md` (Neon, the deployment
  topology, Backups and restore) · `docs/process/security-checklist.md` §2 · Neon's current
  documentation on protected branches (which plans have them) and on what a branch reset does to
  roles and passwords, read first, never from memory (hard rule 8).
- **Traps:** ① **Read Neon's docs before choosing the route** (D-78; done at W-9, which found route ① could not work alone: a reset from a protected parent keeps the child's passwords, so `preview`'s was reset on that branch instead, D-92). Route ①, if the Launch plan
  has protected branches: mark `production` protected, reset `preview` from it, and the new key goes
  to `.env.preview-db.local` and Vercel's Preview variables. Route ②, if not: a role of the app's
  own on `production`, in Vercel's Production variables only. Under ② the old shared role's
  password still opens production unless it changes there too, and a later reset of `preview` may
  copy the new role across: check both, and if ② would not actually separate the two, stop and ask. If the new role is also
  the one `migrate deploy` uses (`DIRECT_URL`), it must own the tables a migration alters: check
  before the switch, or the next deploy carrying a migration fails.
  ② **Every Create, reset or Save in Neon or Vercel is shown as a screenshot before Beth clicks
  it**, with what Claude is looking for said first; the defaults are the half written steps miss.
  ③ **Claude never sees a credential.** The settings refuse reading `.env` files; a value travels by
  clipboard with only its length printed (W-6c trap ③), and an edit box showing a live key is never
  screenshotted. How the new key reaches `.env.preview-db.local` unseen is asked of Beth before any
  script runs: auto mode refused a script that opens a `.env` file at W-6b. ④ **The proof is never
  a try against production** (D-37): it is Neon's docs, Beth's screenshot of the branch's roles
  after the change, and the preview working on the new key. ⑤ A change to Production's role or
  `AUTH_SECRET` touches the live site: name the moment to Beth and check the live site straight
  after. ⑥ Anything added that holds a credential stops at `built, awaiting review` for `/review W-9`.
- **Gate changes:** none. Review-gated paths touched: none expected (docs and dashboard settings).
- **Done-when:** Neon's answer on protected branches and resets is in `docs/INTEGRATIONS.md` with
  the date read · the route taken is shown by Beth's screenshot · a preview built after the change
  migrates, loads its catalogues and passes its click-through on the new key · `AUTH_SECRET` is a
  Secret in Production, or Beth's decision to leave it is in drift, and its ledger row moves ·
  `docs/INTEGRATIONS.md` says which key opens which branch now.

### W-9b A preview build cannot migrate production — **gated (`migration-baseline.ts`, `migrate-deploy.ts`); `/review W-9b` follows; no screen changes; pairs with W-9 (D-87)**

- **Objective (D-87, Beth, 2026-12-06: "Yes, as recommended"; A-2a's A2-3):** `readDeployTarget`
  (`src/lib/utils/migration-baseline.ts:36-75`) refuses only when `DIRECT_URL` and `DATABASE_URL`
  name different databases, and `VERCEL_ENV` is printed (`prisma/migrate-deploy.ts:68`) and never
  checked. With both Preview variables set to production's strings, every pull request's preview
  build would run its unreviewed migrations and the catalogue loader against production. Refuse when
  `VERCEL_ENV` is not `production` and the endpoint is production's, which `docs/INTEGRATIONS.md`
  already names.
- **Also carries (D-89):** ledger row 2026-12-06, `migration-baseline.ts:115-171`: the baseline step
  accepts a database built by `db push` from today's schema, records the baseline, then fails on
  `20261031120000_thread_lines` and leaves a failed row that blocks every later deploy, against its
  own docstring · ledger row 2026-12-04, `migrate-deploy.ts:4`: the header calls production "the
  main branch"; Neon's branch is `production`.
- **Cited specs:** A2-3 (`docs/process/state-of-the-code-2026-12-06.md` §3) ·
  `docs/INTEGRATIONS.md` (Migrations, `:381-384`; the restore runbook's step 5, where the two strings
  are typed by hand) · drift D-38, D-39 · Vercel's current docs on `VERCEL_ENV` (hard rule 8).
- **Traps:** ① **Where `VERCEL_ENV` is unset** (a local run, the gate's build): decide test-first
  what each case does; a missing value never reads as "production". ② Production's endpoint is a
  host name already in the public docs, not a credential: one named constant. ③ The test titled "a
  preview pointed at production" has the same blind spot: strengthen it under its own title. ④ The
  baseline fix must leave production and `preview` alone (both have the baseline recorded); the
  failing test with a `db push`-shaped database comes first. ⑤ `docs/INTEGRATIONS.md:381-384` says
  "a variable saved for the wrong environment … stops the build instead": true for one wrong
  variable, not two. It is corrected to what the code does after this item.
- **Gate changes:** none. **Review-gated paths touched:** `src/lib/utils/migration-baseline.ts`,
  `prisma/migrate-deploy.ts`.
- **Done-when:** test-first: a Preview target whose two variables both name production's endpoint is
  refused before anything connects, with a message naming the host and never a password · a
  database built by `db push` from today's schema is refused by the baseline step before it records
  anything, as its docstring promises · the two ledger rows Resolved · `docs/INTEGRATIONS.md:381-384`
  corrected · gate green; a preview build still migrates `preview`; status `built, awaiting review`;
  `/review W-9b` merges.

### W-10 Fence slivers — **split at its size check into W-10a and W-10b (D-97 ⑤); every gate change below was ruled as it opened (D-97 ①–④, ⑥), so neither piece asks again**

- **The split (D-97 ⑤, Beth, 2026-12-10: "Two pieces (Recommended)").** Both pieces are gated and
  each gets its own `/review`. The brief below stays whole as the record of what was filed; each
  piece's rows and done-when are these:
  - **W-10a — the list, its comments, the Node check, the scope wiring.** Rows: the six list
    additions (all approved, D-97 ①) and D-80's `.claude/agents/`; the list's comments; Node against
    `.nvmrc` (brief and pre-push, D-97 ④); `change-scope.sh` against `vitest.config.ts`;
    `autoMode.environment` (D-97 ⑥, edited on Beth's word as W-10a opened). Done-when: the list,
    protocol §5 and `docs/CONVENTIONS.md` clauses below; a session on the wrong Node is told so by
    both; `check:scope` holds the test-file patterns together; those rows Resolved; gate green;
    `built, awaiting review`; `/review W-10a` merges.
  - **W-10b — the guard, its reader and the merge guard.** Rows: `shell_commands.py`'s five shapes
    (①, ③, ④ fixed, D-97 ③; ② and ⑤ stay recorded as the limit of reading one call), the heredoc
    `)` false alarm (D-97 ③), `HUSKY=0` / `export HUSKY=0` / `git config core.hooksPath` refused
    (D-97 ③), `merge_guard.py` counting only `OWNER`/`MEMBER`/`COLLABORATOR` comments and the layer-3
    record naming the head commit, checked against `headRefOid` (D-97 ②: protocol §5, the `/review`
    door and `git-workflow.md` say how the record is written), the fence's comments citing rulings
    (trap ④), and the §1 citations. Done-when: `check:guards` green with a case for every new refusal,
    the heredoc false alarm and both merge-guard rules; those rows Resolved; gate green; `built,
awaiting review`; `/review W-10b` merges.

- **Objective (D-89, Beth, 2026-12-06: "Yes, as recommended"; D-80: "Protect it (Recommended)"):**
  the fence's own small faults, filed together because every one sits in a review-gated file. D-80
  is already approved: `.claude/agents/` joins `.claude/hooks/review-gated-paths.txt`, with a
  comment citing D-80. The rows, from the maintenance ledger:
  - 12-06 · the list, what it does not list: `next.config.ts`, `src/lib/security-headers.ts`,
    `src/lib/canonical-host.ts`, `prisma/check-migrations.ts`, `prisma/check-migrations.config.ts`,
    `src/lib/utils/migration-check.ts`: six additions, **each a gate change for Beth's word**.
  - 12-06 · the list's comments: four older families give no reason or no ruling, while protocol §5
    and `docs/CONVENTIONS.md` say every family's comment does.
  - 12-06 · `.husky/pre-push`, `.claude/hooks/session-brief.sh`: nothing says so when Node is not
    the version `.nvmrc` names (a brief line marking it, a pre-push refusal, or both).
  - 12-05 · `scripts/change-scope.sh:46` against `vitest.config.ts`: what counts as a test file is
    written twice; one wiring check in `scripts/test-change-scope.sh`.
  - 12-04 · `shell_commands.py`, the reader: five command shapes it does not see (①, ③ and ④ are a
    line each plus a self-test case; ② and ⑤ are the limit of reading one call and stay recorded).
  - 12-04 · `shell_commands.py` `prepare`/`closing_paren`: a `)` inside a heredoc body gets an
    innocent commit message refused.
  - 12-04 · `merge_guard.py` `carries`/`decide`: a record line counts from any author, and "after
    the latest commit" compares the commit's date, not the push: **a gate ruling for Beth**.
  - 12-04 · the hooks' comments cite rulings and items, against `comment-conventions.md`.
  - 12-04 · `HUSKY=0`, `export HUSKY=0` and `git config core.hooksPath` are not refused.
  - 12-04 · `guard-git.sh:6,37` and `shell_commands.py:24` cite protocol §1 instead of
    `git-workflow.md` (and §5, for the reader's threat model).
  - 12-04 · `~/.claude/settings.json` `autoMode.environment` calls the repo private and describes
    the retired workflow: **machine-wide, outside the repo**.
- **Cited specs:** drift D-80, D-89, D-57, D-61, D-62, D-70 · the rows above ·
  `.claude/rules/git-workflow.md` (the guard and the fence) · `.claude/rules/quality-gates.md`
  (`check:guards`, `check:scope`) · protocol §5.
- **Traps:** ① **Opens with one question per gate change, before a branch**, each with what it
  costs: the six list additions; the merge-guard ruling (owner-only comments, a record naming the
  head commit); the new refusals (`HUSKY=0` and `core.hooksPath`, the wider heredoc reading, a Node
  mismatch if pre-push refuses on it). D-80 is not asked again. What Beth declines is recorded and
  its row moves to Accepted. ② **`~/.claude/settings.json` is edited only on Beth's word**, asked in
  an `AskUserQuestion` that carries its own context (the wording before and after), never assumed
  from the D-89 filing. The `~/.zshrc` side of the Node row is machine-wide too: the fix lives in the
  repo's brief and pre-push. ③ **Every guard change changes `test-guards.sh` in the same PR**, and
  every scope change `test-change-scope.sh` (`quality-gates.md`). ④ **The comments row turns on the
  rule's wording.** `comment-conventions.md` bans ruling references, and the list cites rulings on
  purpose, as D-80 itself asks: take them out of the `.py` and `.sh` code and leave the list's
  comments. If the rule should say so, that wording is a rule change and Beth's. ⑤ **The four older
  families' reasons come from the record**: a ruling number only where drift or
  `WORKFLOW-OVERHAUL-HANDOFF.md` §2 gives one, never invented; where none exists, say so, or soften
  the two sentences in protocol §5 and `docs/CONVENTIONS.md`. ⑥ **Ordering:** if `next.config.ts`
  and `security-headers.ts` are gated before F-29 runs, F-29's header row goes to a `/review`; say
  so in the queue. ⑦ Eleven rows across five files and two machine settings: at the size check the
  natural seams are the list and its comments · the guard and its reader · the brief, pre-push and
  the scope wiring.
- **Gate changes:** each list addition and each new or changed refusal, every one on Beth's word
  (D-80's already given). **Review-gated paths touched:** `.claude/hooks/` (the list,
  `guard-git.sh`, `shell_commands.py`, `merge_guard.py`, `session-brief.sh`, `test-guards.sh`),
  `.husky/pre-push`, `scripts/change-scope.sh`, `scripts/test-change-scope.sh`.
- **Done-when:** Beth's word on each gate change is in drift · `.claude/agents/` is on the list with
  its D-80 comment, and each approved addition with its reason · each row Resolved, or Accepted where
  she declined · `npm run check:guards` and `npm run check:scope` green, with a case for every new
  refusal and for the heredoc false alarm · a session on the wrong Node is told so (brief, pre-push or
  both, as ruled) · protocol §5 and `docs/CONVENTIONS.md` say what the list's comments hold · gate
  green; status `built, awaiting review`; `/review W-10` merges.

### W-11 One-line journal notes — **ungated (protocol, `scripts/session-brief.ts`); no screen changes; merges on green after the layer-1 review**

- **Objective (D-91 ①, Beth, 2026-12-06: "Yes, one line (Recommended)"):** a session's journal note
  is one line again, as protocol §4 says, where December's notes average about 1.3 KB and the
  month's file is 58 KB. §4's wording names what the line holds: date · model · item · PR · outcome
  · next row. The start-of-session brief stops watching the journal: nothing reads it whole, so its
  size costs nothing, and its 40 KB mark goes from `watchedLogs()` in `scripts/session-brief.ts`.
- **Cited specs:** drift D-91, D-59, D-55 ② · protocol §4 ("A session's dated note") and §2's
  checklist line ("a dated one-line note in the journal") · `scripts/session-brief.ts` ·
  `scripts/README.md` · `src/lib/utils/work-log.ts` and `work-log.test.ts`.
- **Traps:** ① **One home.** The note's shape is said in §4 only; §2's checklist and the doors point
  there. Read `.claude/skills/` and `WORKFLOW-REFERENCE.md` for a copy of the old wording. ②
  Handoff and failure notes (§9) are not session notes; say whether they keep their length once they
  move to the journal. ③ The brief imports `journalMonth` from `work-log.ts`. If removing the entry
  leaves it with no caller, deleting it removes its tests, which needs Beth's word and the trailer
  (hard rule 2); keeping it needs neither. ④ Existing notes are records and are not shortened. ⑤ The
  `LOOK-BACK` and `REVIEW` journal lines keep their shape; check §4 and §5 still agree with the new
  wording. ⑥ Neither file is review-gated (`scripts/session-brief.ts` is not
  `.claude/hooks/session-brief.sh`); confirm on the day.
- **Gate changes:** none (the brief's marks never block). Review-gated paths touched: none.
- **Done-when:** §4 names the six parts of the line and §2's checklist points to it · the brief's
  output no longer shows a journal size · `scripts/README.md` current · no copy of the old wording
  left in the live docs, `.claude/` or `WORKFLOW-REFERENCE.md` · gate green; merges on green.

### W-12 The size-check split is no longer a stop — **ungated (protocol, doors, Beth's card); no screen changes; merges on green after the layer-1 review**

- **Objective (D-91 ②, Beth, 2026-12-06: "Split, then tell me (Recommended)"):** every size-check
  split put to her since 2026-12-03 was ruled the recommended way (D-53, D-63, D-66, D-73, D-77 and
  the M-4 split). From now the session splits as recommended, briefs and queues the rest, and says so
  at the close; Beth reverses it on a word. D-64's test (the smallest piece that can be finished,
  checked and merged by itself) is unchanged; only the stop goes.
- **Cited specs:** drift D-91, D-64 · protocol §2 step 3 (the size check) and §9's list of stops ·
  `.claude/skills/work-item/SKILL.md` · `.claude/skills/plan-feature/SKILL.md` ·
  `WORKFLOW-REFERENCE.md` · CLAUDE.md, "Session discipline" (the close's one home).
- **Traps:** ① **Find every place that asks Beth about a split** by reading for the idea, not one
  search: the doors, the card, §9's list, and live briefs that promise her the question ("the size
  check may split it" is fine; "asks Beth" is not). A brief or drift row recording a split she
  already ruled is a record and stays. ② **Say what still stops:** a split that drops scope, changes
  what Beth gets, or moves work onto a gated path is not a plain split. ③ **One home for the close:**
  the split joins what the close reports where the close is already defined, not in a second place.
  ④ The split is still recorded (the work log's note and the new brief's heading), since it no longer
  makes a drift row.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** protocol §2 step 3 says the session splits as recommended and tells Beth at the
  close · §9's stop list no longer holds the split, and says what still stops · the work-item and
  plan-feature doors and `WORKFLOW-REFERENCE.md` agree, with no copy left asking · gate green; merges
  on green.

### W-13 One layer-1 pass on notes-only PRs — **gated (`.claude/hooks/merge_guard.py`, `test-guards.sh`); `/review W-13` follows; a gate change approved by D-91 ③**

- **Objective (D-91 ③, Beth, 2026-12-06: "Checklist only (Recommended)"):** a PR whose every file is
  notes in D-69's meaning (Markdown under `docs/` or at the top level that no test reads, the answer
  `scripts/change-scope.sh` gives) takes layer 1's `checklist-reviewer` pass alone; code keeps both
  passes. On notes the two passes largely repeated each other, and the useful finds came from the
  checklist pass (D-91). It narrows D-27's "the same two passes every time" and the fence's layer-1
  record check.
- **Cited specs:** drift D-91, D-69, D-61, D-57, D-27 · `.claude/rules/git-workflow.md` (before any
  merge, item 1) · protocol §5 (Layer 1) · `.claude/hooks/merge_guard.py` (`LAYER_1_RECORD`,
  `decide`) · `.claude/hooks/test-guards.sh` · `scripts/change-scope.sh` · `.claude/agents/checklist-reviewer.md`
  ("the second of the two passes") · `.claude/skills/review/SKILL.md` ·
  `.claude/rules/quality-gates.md` (`check:guards`).
- **Traps:** ① **The checklist pass still runs.** D-61's reasoning stands: the protocol, the build
  plan and the codebase docs are Markdown that steers later sessions the way code does, so a
  notes-only PR is still reviewed, by one pass instead of two. Records alone (D-61) still pass with no
  record. ② **One definition of notes.** The fence asks the question the gate's fast path already
  answers: it uses `change-scope.sh`'s answer, never a third copy of the rule (the 2026-12-05 ledger
  row on the test-file definition written twice is the warning). An answer it cannot work out fails
  safe: both passes. ③ **The record says which pass ran:** a second record line for the
  checklist-only case, which a code PR cannot use to pass. ④ `.claude/` stays code (D-69), so a
  notes-only PR cannot touch a gated path; check that holds on the day. ⑤ `test-guards.sh` gains the
  cases: notes-only with the checklist record passes; code with only that record is refused;
  records-only passes as before.
- **Gate changes:** one, approved by D-91 ③: the layer-1 record check accepts the checklist pass alone
  for notes. **Review-gated paths touched:** `.claude/hooks/merge_guard.py`,
  `.claude/hooks/test-guards.sh`.
- **Done-when:** `git-workflow.md`'s before-merge item 1 and protocol §5 say a notes-only PR takes the
  checklist pass alone, pointing to D-69's home for what notes means · `checklist-reviewer.md` and
  the `/review` door no longer say every PR gets two passes · the fence passes a notes-only
  PR carrying the checklist record and refuses a code PR carrying only it, both pinned in
  `test-guards.sh` · `npm run check:guards` green · gate green; status `built, awaiting review`;
  `/review W-13` merges.

### A-2 The codebase review — **split into A-2a and A-2b (D-77)**

The review of the app's code that Beth asked to follow the workflow review. A-1 audited everything
in August and Stage P burned its findings down, so this is A-1's method applied to what has changed
since, plus three measurements run once (D-58). Beth split it in two as it opened (D-77): the
review is A-2a, the measurements are A-2b, and one `/cleanup` triages both.

### A-2a The review of what changed since August — **Lane: Fable; read-only**

- **Objective:** A-1's method applied to the code that has changed since A-1 merged (`5484ea5d`,
  2026-08-17): 102 merges, about 10,700 added lines of app code in 191 files (`src/` and `prisma/`, tests apart) and 18,800 of tests in 157. The dimensions are A-1's, less the two A-2b measures by tool: silent failures · query
  patterns and scale · cache coherence across `unstable_cache` and `revalidateTag("stats")` ·
  **test honesty** · a `docs/process/security-checklist.md` sweep of the changed surface, the
  upload and storage paths and the login among them · the schema, the migrations and the catalogue
  loader · **domain constants** (every figure in changed calculation code traces to
  `docs/domain/`) · behaviour bugs in the changed screens. **Duplication and dead code are A-2b's**:
  a sweep notes what it trips over and does not hunt for them.
- **Also in scope** (the workflow review parked these as app work): the security headers, read both
  in the code and from the live site's own responses, which A-1 could not check.
- **Out of scope, and said so in the report:** the process machinery Stage W built and reviewed in
  December (`.claude/`, `scripts/`, `e2e/`, `.github/`), each piece of which went through its own
  fresh `/review` days ago; and how any screen looks, which is the design track's (D-07).
- **Output is findings, never fixes.** A report at `docs/process/state-of-the-code-<date>.md` in
  A-1's shape (a summary for Beth, the mechanical runs, proposed items, report-only notes, what was
  found sound, what was not examined), plus maintenance-ledger rows.
- **Specs:** A-1's brief (`docs/process/build-plan-finished.md`) and its report
  (`docs/process/state-of-the-code-2026-08-17.md`, whose §6 is what was sound in August and §7 what
  it never examined) · `docs/process/security-checklist.md` · `docs/process/maintenance-ledger.md`
  (cite rows, do not re-find them) · `.claude/rules/testing-requirements.md` (what test honesty
  means here, D-65 included) · `docs/domain/` · the codebase docs in `docs/`.
- **Traps:** ① **Parallel read-only sweeps**, one per dimension, synthesis in the main session
  (protocol §9). ② **A sweep's finding is a claim until the main session has read the code it
  cites**: every proposed item is checked at its file and line before it lands, and the report says
  which were checked and which were dropped. ③ **Do not re-litigate what is queued**: F-8 to F-18,
  P9b, P9c, M-3 and the C items already carry known work; cite the brief or the ledger row. ④
  **A sound-in-August claim is re-verified only where the code under it changed**; an action added
  since August gets the login-and-ownership check A-1 gave every action. ⑤ One home per finding:
  ledger row, or report section, or proposed item. ⑥ **No domain fact is judged right or wrong by
  the review**: a constant with no source in `docs/domain/` is a finding for `/stitch-fact`, not a
  correction. ⑦ Reading the live site's headers is one plain request to the login page, with no
  sign-in.
- **Done-when:** the report is written at `docs/process/state-of-the-code-<date>.md` and says how
  many proposed items were checked at source · ledger rows landed · the proposed-items list is ready
  for `/cleanup` · **zero application-code changes in the diff**, and no change to `package.json` ·
  the work log is updated, and the Up-next queue names A-2b and then the `/cleanup` that triages
  both.

### A-2b The three measurements — **Lane: Fable; read-only**

- **Objective:** three tools run once (D-58), each answering a question a reading review answers
  badly: **knip** (which code and which packages nothing uses), **jscpd** (how much code is a copy
  of other code, and where), and **Stryker** on the skein and fabric calculators (it changes the
  maths on purpose, one small change at a time, and counts how many changes no test notices).
- **Output:** a "Measurements" section added to A-2a's report, so one `/cleanup` reads one
  document: for each tool its version, the exact command and settings, the figures, and the
  findings a person has read and judged, with false alarms named as such. Ledger rows for the warts.
  **A recommendation per tool on whether it earns a standing place**, which is a gate change and
  Beth's to rule (D-58: only where a finding keeps returning).
- **Specs:** A-2a's report · `docs/process/workflow-review-2026-12.md` (why these three, and why
  once) · D-58 · each tool's own current documentation, read before the run (hard rule 8).
- **Traps:** ① **Nothing is added to `package.json` or the lockfile.** Each tool runs through `npx`
  or from a scratch folder outside the repo. ② **Stryker runs on a scratch copy of the repo**, a
  separate worktree or a copy, never the working folder: it writes its own temporary folders and
  reports, and it needs its Vitest runner installed beside Vitest 3.2.7, which the repo does not
  have. Check the runner supports this Vitest and Node 26 before starting; if it does not, say so
  and stop rather than change versions. The test processes need `--no-experimental-webstorage`
  (`docs/process/work-log/notes.md`, the Node 26 note). ③ **The calculators are review-gated:
  Stryker reads them and changes nothing that is kept.** ④ **knip's first answer in a Next.js app
  is wrong in known ways**: pages, layouts, route handlers, `proxy.ts`, config files and Prisma's
  generated client are used by the framework, not by an import. Configure its entry points before
  believing a "not used" line, and check each one it still reports by a search. ⑤ **A surviving
  change in Stryker is not always a missing test**: some changes leave the answer the same. Each
  survivor is read and sorted: a test that should exist, or a change that cannot matter. ⑥ jscpd
  counts test files and generated files unless told not to; report app code and tests apart. ⑦
  A-2a's sweeps noted duplication and dead code they tripped over: its report lists them, and this
  item confirms or corrects each by measurement.
- **Done-when:** the three runs are in the report with their commands and figures · the calculators'
  score is stated with every surviving change sorted · each tool has its recommendation · ledger
  rows landed · **zero application-code changes, and `package.json` and the lockfile untouched** ·
  the work log is updated and the Up-next queue names the `/cleanup` that triages A-2a and A-2b
  together.

### W-14 The item-brief lookup — **ungated (a script, the doors that read briefs); no screen changes; merges on green after the layer-1 review**

- **Objective (D-100, Beth, 2026-12-12: "Item brief lookup (Recommended)"):** a session reads
  its item's brief and the protocol sections it needs without searching `build-plan.md` (276 KB) or
  re-reading `session-protocol.md` (40 KB) whole. Measured at D-100: 13% of a session's context
  growth is file reads, about 80% of them process documents; reading documents piecemeal through the
  shell is the largest share of the 32% that is shell output. Same information, less hunting.
- **Cited specs:** drift D-100 · protocol §2 (the work-item flow: what a session reads) and §5 (where
  `/review` and `/stage-review` read the brief) · `.claude/skills/work-item/SKILL.md`, `review` and
  `stage-review` · `scripts/README.md` · the headings of `docs/process/build-plan.md` and
  `build-plan-finished.md` · `scripts/change-scope.sh` and `scripts/test-change-scope.sh` (read only:
  what makes a doc stop being notes).
- **Traps:** ① **Headings vary:** briefs sit under `###` or `####` (P9b, P9c and F-16b are
  `####`), and not every heading carries `—` (A-1). ② **Match the whole id:** one id can begin
  another with a letter or a hyphen suffix (`C-1` and `C-1a`, `W-1` and `W-13`, `P9a` and `P9a-2`).
  ③ **Some ids have no heading:** W-10a and W-10b are bullets inside W-10's brief. Such an id prints
  its parent brief and says so. ④ **A brief can sit in either file:** a finished item leaves a stub in
  `build-plan.md`, and its brief moves to `build-plan-finished.md`; the lookup finds the brief, never
  stops at the stub. ⑤ **Tests read fixture text, never the real files.** `change-scope.sh` counts a
  doc as code once any `*.test.ts` names it, and for a doc under `docs/` any quoted `"docs/` path is
  enough. `test-change-scope.sh` holds the build plan and the protocol to notes, so a test naming
  either turns `check:scope` red, and every way out runs through review-gated files (D-70). ⑥ **One
  home:** protocol §2 says once how a brief is read and §5 points to it; the doors name the command
  in one line, with no process detail, as they are deliberately thin. ⑦ **Prints, never
  summarises:** the brief comes out verbatim, so nothing is lost. ⑧ A missing id says so and lists
  the nearest ids, so a typo does not send a session searching.
- **Measure it:** before building, take the before figure from the transcripts of the last ten
  `/work-item` sessions: the bytes their reads and shell output pulled from `build-plan.md` and
  `session-protocol.md`. The PR sets that against the bytes the two commands print for the same
  items.
- **Gate changes:** none. Review-gated paths touched: none (trap ⑤ is how to keep it so).
- **Done-when:** one command prints an item's brief verbatim from either file, matching the whole
  id, for `###` and `####` headings and for an id that lives inside a parent brief · one command
  prints one numbered section of the protocol · protocol §2 says how a brief is read, §5 points to
  it, and the work-item, review and stage-review doors name the command · a missing id names the
  nearest ids · its tests use fixture text and `check:scope` stays green · the PR reports the
  before figure and the after figure · gate green; merges on green.

### W-15 Claude reads Vercel's logs — **gated if it touches `.claude/settings.json` (the deny list, trap ①); `/review W-15` follows either way; no screen changes; one sign-in from Beth (D-106)**

- **Objective (D-106, Beth, 2026-12-13: "Connect Claude to Vercel directly"):** a session reads a
  deployment's build log, and the live site's runtime errors, itself, through Vercel's official
  connector (MCP). A merge that migrates production, or loads a catalogue, no longer ends by asking
  Beth for a screenshot of the build log.
- **Cited specs:** drift D-106, D-16, D-37 · backlog "Seeing a production migration run without a
  screenshot" · `docs/process/work-log/notes.md`, "R-2 at merge" (the post-merge check, its step 2
  is the screenshot) · `docs/INTEGRATIONS.md` (Migrations, the catalogue lines, Deployment topology)
  · the ledger's 2026-12-06 `PRODUCTION_ENDPOINT` row (`src/lib/utils/migration-baseline.ts`) ·
  Vercel's docs, `https://vercel.com/docs/agent-resources/vercel-mcp` and its tools pages ·
  `.claude/settings.json` · `.claude/hooks/review-gated-paths.txt` · `.claude/hooks/test-guards.sh`
  (it checks the hook's wiring in `settings.json`).
- **Traps:** ① **Opens with one question to Beth, two parts** (both her calls, put as options with a
  recommendation): **(a)** block the connector's changing tools (deploy, cancel, project and
  protection settings, domains, adding or editing variables, pausing) and its decrypted-value
  readers (`get_project_env`, `get_shared_env_var`, and the whole of `filter_project_envs`, since a
  deny rule names a tool and cannot block its `decrypt` switch alone) through `permissions.deny` in `.claude/settings.json`, so reading logs is all a session can do
  (recommended: it takes nothing she asked for, and is what keeps D-37's line in practice), or leave
  everything on, which D-106 accepts; **(b)** whether `.mcp.json` joins
  `review-gated-paths.txt`, since it decides which outside service every session reaches (a
  tightening, but a change to the protected list is hers, hard rule 6). ② **The live tool list is
  the truth, not the docs.** The tweak read four of Vercel's thirty-odd tool categories, and the docs
  say each connection's list varies. Take the names from the connection itself, check Claude Code's
  `deny` syntax for MCP tools against its current docs (hard rule 8's reasoning), and say in
  `docs/INTEGRATIONS.md` that a deny list by name misses a tool Vercel adds later. ③ **Where the
  connector lives:** a project `.mcp.json` is committed, and the repository is public: it holds the
  URL only, and the sign-in token stays on Beth's machine. Confirm both before committing it.
  ④ **The sign-in is Beth's, in her browser:** Vercel asks which teams to grant. Ask her for a
  screenshot of that page before she clicks (a dashboard step, protocol §8), and grant only the team
  that holds this project. ⑤ **Editing `settings.json`:** follow notes.md, "Editing `.claude/settings.json` —
  one ask to Beth, not a workaround". `test-guards.sh` must still pass after the edit. ⑥ **Nothing secret
  goes on the record.** A log read lands in the conversation, and the PR and journal are public:
  quote only the lines needed (the `[migrate]` and `[catalogue]` lines) with the database host cut to
  its first two words, as `docs/INTEGRATIONS.md` does, and never a variable's value.
  ⑦ **D-16's other halves stand:** Cloudflare keys stay with Beth, and no session asks for
  production's database key (D-37).
- **Gate changes:** none to the gate's steps. The protected list gains `.mcp.json` only if Beth says
  so at trap ①(b). Review-gated paths touched: `.claude/settings.json` if she chooses the deny
  list, `review-gated-paths.txt` if she says yes at ①(b).
- **Done-when:** the connector is wired, Beth has signed in, and the brief's session lists the
  tools its connection offers in the PR · the session reads the build log of the latest production
  deployment and quotes its `[migrate]` line in the PR, the host cut to its first two words · the `PRODUCTION_ENDPOINT` ledger row is
  checked against that line and closed or updated · if Beth chose the deny list, it is in
  `settings.json`, and a call to one blocked tool is shown refused in the PR · notes.md's "R-2 at
  merge" check and `docs/INTEGRATIONS.md` say how the log is read now, citing D-106, and every
  doc that says no session can read Vercel's log is corrected · the backlog row is marked done ·
  gate green; stops at `built, awaiting review`; `/review W-15` merges.

---

### W-16 The build holds the sign-in fence — **gated (`.github/workflows/` if CI changes, and the new check's own files if Beth gates them); `/review W-16` follows; one gate change, opened by asking Beth**

- **Objective (D-109 ②, Beth, 2026-12-15: "A now, B queued"):** the gate fails when a finished build
  has no proxy. `/broken` (D-109) moved `proxy.ts` to `src/`, where Next reads it, and
  `src/__tests__/proxy-location.test.ts` holds the file's place by Next's documented rule; this item
  reads the build itself, so a Next update that moves the rule again is caught too.
- **Cited specs:** drift D-109 · `docs/archive/maintenance-ledger-resolved.md` (the 2026-12-15
  `proxy.ts` row) · `.claude/rules/quality-gates.md` (the gate's line, "Changing the gate") ·
  `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`.
- **Traps:** ① **It is a gate change** (hard rule 6): it opens by asking Beth, and whether the new
  check's files, and `src/__tests__/proxy-location.test.ts` (until now the one thing holding the
  file in place, loosenable on layer 1 alone), join the review-gated list (the reasoning of D-62 and D-70 says a check the gate
  relies on is gated). ② **Where Next records it:** in Next 16.4.6 a Node-runtime proxy is in
  `.next/server/functions-config-manifest.json` under `/_middleware`; `middleware-manifest.json` is
  empty whether or not the proxy exists, so reading it alone passes a missing fence. An Edge-runtime
  proxy lands in the other file: accept either, and read `node_modules/next` on the day. ③ The check
  runs after `next build` in `npm run gate`; Vercel's `build:deploy` is a separate question for Beth
  (failing a production deploy over it is stronger and riskier). ④ Prove it red: run it against a
  build with the file moved away. ⑤ `docs/process/security-checklist.md` §2 still says `proxy.ts`
  with no folder, and nothing about its place; changing that file is a gate-config change, so ask
  Beth in the same question (`/review PR #245`).
- **Gate changes:** one, added after `build`. Review-gated paths touched: per trap ①.
- **Done-when:** the check fails on a build with no proxy and passes on main's · it runs in `npm run
gate` (and so in CI) · `quality-gates.md` names it in the gate's line and says what it checks ·
  gate green; `/review W-16` merges.

### W-17 The click-through test runs once per change — **gated (`.github/workflows/`, `e2e/`); `/review W-17` follows; no screen changes; the timing is ruled (D-128)**

- **Objective (D-128, Beth, 2026-12-24):** the click-through test runs once per change, just before
  merging, instead of after every push's preview, so building stops using up the free plan's
  Active CPU. The check itself stays: every PR that has a preview is still clicked through once, on
  the commit that merges.
- **Why:** Vercel's Hobby plan includes 4 hours of Active CPU, and going over can pause the whole
  app, the live site included (D-128 has the docs' words and the figures). On 2026-12-24 it stood at
  3h 2m. The test costs an estimated 40 seconds a run, and ran
  88 times on 2026-12-23 and 24 for 29 production deployments.
- **Cited specs:** drift D-128, D-58, D-72, D-75 · W-6b's brief, above (its traps still bind) ·
  `.github/workflows/click-through.yml` · `e2e/target.ts` · `.claude/rules/quality-gates.md` ("The
  click-through test") · `.claude/rules/git-workflow.md` ("Merging") · `docs/INTEGRATIONS.md` (CI/CD & Deployment) · GitHub's
  documentation for the event chosen.
- **Traps:** ① **What starts it is the build's choice, and must need nothing from Beth.** The
  merging session starting it by hand (`workflow_dispatch`) is the likely shape; check on the day
  that such a run can be started from a branch and shows on the PR. ② **It tests the commit that
  merges.** A run on an earlier push proves nothing about the head, so the address must be the head
  commit's own preview, finished building, and a push after the run needs a new one. ③ **The
  password.** `deployment_status` supplies the address today; an address typed in by hand is a new
  way to send the password somewhere. `e2e/target.ts` refuses any host but this project's own
  deployments: keep that lock, and prefer looking the address up from the commit over accepting
  one. That pattern cannot tell a preview from an older Production deployment (its own comment), and
  the workflow's `Preview` condition, the first lock, goes with the event, so replace it.
  **Choose which commit's code holds the password, and say why:** a run started from the PR's branch
  uses that branch's own workflow and `e2e/` files, as `deployment_status` does today (the
  fork-protection paragraph in `docs/INTEGRATIONS.md`, CI/CD & Deployment), so it tests a PR's
  changes to them; a run started from main cannot be changed by the PR, and cannot test such changes. ④ **A
  forgotten run must be noticed.** Today it starts itself; once a session starts it, nothing does.
  The before-merge list in `git-workflow.md` gains the step. Making the merge fence demand it would
  be a further gate change, and is not ruled. ⑤ It stays a report: not a required check (D-58).
  ⑥ One run at a time still holds, because every run writes to the one `preview` copy.
  ⑦ Dependabot's PRs are covered by the same step when a session merges one.
  ⑧ **This item's own pushes still trigger the old behaviour**, so push few times.
- **Gate changes:** when a non-required check runs (D-128). Review-gated paths touched:
  `.github/workflows/click-through.yml`, and `e2e/` if the address check changes.
- **Done-when:** a push to a PR starts no click-through run · one run, started the new way against
  this PR's head commit, is green and shows on the PR · an address that is not a preview of this
  project is refused before a browser starts · `quality-gates.md`, `git-workflow.md`,
  `docs/INTEGRATIONS.md`, `docs/TESTING.md` and `docs/STRUCTURE.md` say when it runs and who starts it, and
  `docs/INTEGRATIONS.md` records the 4-hour limit, what going over does, and that the figure is on Vercel's Usage page, which the connector refused a session on this plan on 2026-12-24 (tried again on the day) · **the number:** runs per merged
  PR, about three before, and one after unless a push follows the run · gate green; status `built,
awaiting review`; `/review W-17` merges.

### W-18 The always-loaded rule files shrink — **ungated while trap ⑦ holds (`.claude/rules/`, which the gate counts as code); no screen changes; merges on green after the layer-1 review**

- **Objective (D-143, Beth, 2026-12-27: "queue 2, 3, and 4 for sure as well"):** every session opens
  with about 17,000 tokens of standing notes, and `.claude/rules/quality-gates.md` is 16.8 KB of the
  41 KB behind them, most of it detail on single checks that a session needs only when it touches
  that check. Keep a short always-loaded core and move the detail into rule files with `paths:`,
  which load when a file they name is read. `testing-requirements.md` (5.4 KB), which also loads
  every session today, gains `paths:` so that it loads only for sessions that touch code or tests.
  No rule is dropped or reworded, and each still has one home.
- **Cited specs:** drift D-143, D-55 ① (one home) · CLAUDE.md, "Conventions" (which files load every
  session; `paths:` is the only key) · every pointer into the two files: CLAUDE.md,
  `git-workflow.md`, protocol §3 and §5, `scripts/README.md`, the doors, and two in gated files
  (trap ⑦) · code.claude.com/docs/en/memory (how a `paths:` rule loads; read it on the day, hard
  rule 8).
- **Traps:** ① **What loads a `paths:` rule.** The docs as read on 2026-12-27 say a matching Read,
  Edit, Write, `cat` or `head`; sessions here mostly read with `sed -n` and `grep`. Prove in a
  throwaway session what triggers the load before moving anything a session must not miss, and keep
  in the core whatever would not load. ② **What stays always-loaded**, because it binds sessions
  that read none of the named files: the gate's one line and the fast path, that the hooks are live,
  the click-through run before a merge (the before-merge list points at it), what the gate does not
  check, and what counts as a gate change; from the testing file, the steps for removing a test (a
  stop, hard rule 2). ③ **Pointers land.** Other files cite these by file and heading
  (`quality-gates.md`, "The click-through test"); each names the new home in the same PR. ④
  **Frontmatter is invisible in the loaded copy:** carry it over, and check each new file's `paths:`
  against real paths. ⑤ CLAUDE.md's counts ("Four files have no `paths:`", "The other eight") change
  with the split. ⑥ `.claude/` is code to the gate, so the whole gate runs. ⑦ **Two pointers sit in
  review-gated files and must land without editing them:** `.github/workflows/click-through.yml`
  sends its reader to `quality-gates.md` for when to start the run and how to read a red one, and
  `.claude/agents/checklist-reviewer.md` sends its reader to `testing-requirements.md` for the
  stats-invalidation assertion. Keep "The click-through test" whole in `quality-gates.md`, and keep
  the stats rule in `testing-requirements.md` (a file that gains `paths:` keeps its name, and a
  reader sent to it by path still finds it). If either has to move, the item is gated: it stops at
  `built, awaiting review`.
- **Gate changes:** none: no check is added, removed or loosened, only where its description loads.
  Review-gated paths touched: none while trap ⑦ holds.
- **Done-when:** the always-loaded rule text is smaller, with before and after readings in the PR
  (`notes.md`, "measuring a session's opening size") · trap ①'s finding is written where the rule
  about `paths:` lives · every section of the two files exists exactly once, and every pointer to it
  lands · gate green; merges on green.

### W-19 A build door reads its own slice of the work log — **W-19b split off (2026-12-27, the size check); ungated (`scripts/lookup.ts`, `src/lib/utils/brief-lookup.ts`, `work-log.ts`, protocol, doors); no screen changes; merges on green after the layer-1 review**

- **Objective (D-143):** a build door's required reading costs about 19,000 tokens before work
  starts (measured 2026-12-27: the work log whole, protocol §1, §2, §5 and §9, and the brief). Of the
  work log's 20 KB, 12.8 KB is "Live stages", and a build session needs its own stage's lines. So
  `npm run -s brief <id>` also prints the Up-next queue and the item's own line and stage, with any
  handoff or failure note beside them, and a build session reads that in place of the whole file.
  §5 is read when the session reaches shipping. Trimming the protocol sections is W-19b.
- **Cited specs:** drift D-143, D-55 ② (the 20 KB limit), D-100 (W-14, the lookup) ·
  protocol §1, §2, §4, §5, §9 · `src/lib/utils/brief-lookup.ts` and `work-log.ts` with their tests ·
  the doors in `.claude/skills/` · CLAUDE.md, "Where the spec for any work item lives", item 3.
- **Traps:** ① **D-143 changes what `/work-item` reads, and nothing else.** Every other door reads
  the work log as it does today. One place says which door reads what, and the doors point to it
  (one home). **"Read whole" is stated in five places**, and each must agree with that one place
  afterwards: CLAUDE.md ("Where the spec for any work item lives", item 3), protocol §4, the work
  log's own opening lines, the `check:work-log` section of the gate's rule file (wherever W-18 left
  it), where it is the reason given for the limit, and the comment on `WORK_LOG_MAX_BYTES` in
  `src/lib/utils/work-log.ts`. The 20 KB limit stays: changing it is a gate change.
  ② **Nothing a session needs may fall outside the slice.** The log's opening rules (the drift rule,
  domain facts, where things go) are needed by every session: check each is already in CLAUDE.md or
  the protocol, and print whatever is not. A handoff or failure note sits beside its item's line
  (§4) and must print. An item with no line yet prints its stage's heading. ③ The slice is parsed
  from the real work log, so its shape is tested against the real file (`work-log.test.ts` does
  this already). The lookup's new output is app behaviour by this repo's test rule: failing test
  first. ④ The update at a session's end still edits the whole file, so reading a slice
  excuses no session from the limit or the queue's order.
- **Gate changes:** none. Review-gated paths touched: none (check the list on the day).
- **Done-when:** `npm run -s brief <id>` prints the brief, the queue, and the item's lines and
  notes, tested · the work-item door and protocol §2 read that and not the whole log · one place
  says which door reads what, and trap ①'s five statements agree with it · a build session's
  opening reading is measured before and after · gate green; merges on green.

### W-19b The protocol sections a build session reads lose what an always-loaded file says — **split from W-19 (2026-12-27, the size check); ungated (protocol); no screen changes; merges on green after the layer-1 review, which is the checklist pass alone if the diff is notes only (check its kind on the day: a pointer moved into `.claude/` makes it code)**

- **Objective (D-143):** W-19's second half. A build session reads protocol §1, §2 and §9 at its
  start and §5 when it ships: 28,645 bytes after W-19 (§1 5,503 · §2 4,838 · §5 11,622 · §9 6,682,
  each as `npm run -s protocol <n>` prints it). Each loses the sentences whose rule an always-loaded
  file already states (CLAUDE.md and the four rule files without `paths:`: `git-workflow.md`,
  `quality-gates.md`, `test-removal.md`, `comment-conventions.md`), and points there instead.
- **Cited specs:** drift D-143, D-55 ① (one home per rule) · protocol §1, §2, §5, §9 · CLAUDE.md
  and the four always-loaded rule files.
- **Traps:** ① **Trimming the protocol is moving, never cutting:** a sentence goes only when an
  always-loaded file states the same rule, and the protocol then points to it. A rule with no other
  home stays. ② Two copies that differ are not a duplicate: that is drift (hard rule 5), routed,
  never settled by deleting one. `git-workflow.md` says the protocol wins where they disagree.
  ③ Briefs, doors and rule files cite these sections by number and sometimes by wording ("§5's
  before-merge list"): a sentence that moves leaves a pointer that still lands.
- **Gate changes:** none. Review-gated paths touched: none (check the list on the day).
- **Done-when:** protocol §1, §2, §5 and §9 are smaller, with the PR naming, for each sentence
  removed, the always-loaded file that states its rule, and the sizes before and after · a build
  session's opening reading is measured before and after · gate green; merges on green.

### W-20 Reading habits that leave room for the work — **ungated (protocol, CLAUDE.md, the plan-feature door); no screen changes; merges on green after the layer-1 review**

- **Objective (D-143):** after its opening a session grows to 200,000 to 285,000 tokens (the 14
  sessions before 2026-12-27; one reached 365,000), past the 150,000 to 200,000 target. Most of that
  is reading: a 900-line form read whole cost about 40,000, one design mock about 19,000, and each
  hop chasing a ruling through `drift.md` or the plan about 6,000. Write the habits down where every
  session meets them: read the part of a file the work needs; hand a broad "where is X" search to a
  helper that returns the answer; a new brief quotes the words of the rulings it depends on, so the
  build session does not go looking.
- **Cited specs:** drift D-143 · CLAUDE.md, "Session discipline" (the context budget, the one home
  of the target) · protocol §2 (reading order, the size check) and §9 ·
  `.claude/skills/plan-feature/SKILL.md` and wherever a brief's shape is defined.
- **Traps:** ① **One home.** The budget already has one in CLAUDE.md; the habits join it, or sit in
  the protocol with a pointer, never both. ② **Do not delegate what the builder must know.** The
  lines a session edits, and the tests beside them, it reads itself: a helper's summary drops
  detail and returns its mistakes in a confident voice. The habit is for finding, not for
  understanding what is about to be changed. ③ **A quoted ruling is a copy:** it carries its `D-`
  number and date, and drift stays the record. Live briefs are not rewritten here, only the rule for
  new ones. ④ A habit nobody can check is a wish: say what a reviewer can see (a session's peak,
  which its transcript holds). ⑤ Keep it short: the always-loaded text must not grow, so whatever
  the habits add there is cut from the same file in the same PR.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** the three habits and trap ②'s limit are stated once, in the home trap ① picks ·
  the plan-feature door and the brief's shape ask for quoted rulings · the always-loaded text is no
  larger than before, sizes in the PR · gate green; merges on green.

### W-21 The shape of a new brief — **W-21b split off (2026-12-27, the size check: the standing rules, each Beth's decision); ungated; no screen changes; merges on green after the layer-1 review**

- **Objective (D-144, Beth, 2026-12-27: "Yes, queue them please."):** Boris Cherny's thread of
  2026-12-23 on how he uses Claude Code, which Beth pasted whole, says in its tip 6 that older
  models had to be told "exactly what you want, step by step", and that now one should "give Claude
  a high level prompt the way you would a coworker". His bad example is a step list with a results
  file and a stop to confirm; his good one names the goal, the evidence and the standard. This
  repo's briefs are nearer the first. Settle the shape of a new brief: the goal, where
  the evidence is, the standard, the literal done-when, a trap only where a real failure earned it,
  and the quoted rulings W-20 will have added.
- **Cited specs:** drift D-144, D-143, D-55 ① · protocol §2 ·
  the opening lines of this file, which state a brief's shape today ("objective · cited specs ·
  traps · literal done-when"), `.claude/skills/plan-feature/SKILL.md`, and wherever W-20 put its
  rule on quoted rulings.
- **Traps:** ④ **Live briefs are not rewritten:** the shape binds new ones, and
  a trap that records a failure that happened stays a trap. ⑤ Short is not vague: his good example
  still names the evidence, the standard and the scope, and a done-when stays literal. ⑥ Runs after
  W-18 to W-20, so what they saved is known; the size check will likely split the shape from the
  rules. (W-21b holds traps ①–③, ⑦ and ⑧, with the rules they guard; ④–⑥ keep their numbers here.)
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** a new brief's shape is stated once, in its home, with W-20's quoted rulings kept,
  and this file's opening lines and the plan-feature door agree with it · gate green; merges on
  green.

### W-21b Standing rules that can go — **split from W-21 (2026-12-27, the size check); ungated; no screen changes; Beth rules each removal; merges on green after the layer-1 review**

- **Goal.** Some standing rules were written for models that had to be told everything. Go through
  the standing rules (CLAUDE.md, the four always-loaded rule files, the protocol) for ones a current
  model follows without being told, and put each candidate to Beth, one decision at a time, with
  where it came from and what it has caught. Every rule she retires goes; every rule she keeps stays
  as it is.
- **Evidence.** D-144 (Beth, 2026-12-27: "Yes, queue them please.") queued this, after Boris
  Cherny's thread of 2026-12-23 (tip 6: "give Claude a high level prompt the way you would a
  coworker"); D-144 records that the thread "says nothing on trimming instruction files; that idea
  came from a repository built on it". D-55 ① (Beth, 2026-12-04: "I agree with your recommendations
  on all 9.") gave each rule one home, so a rule lives in one place and every other mention points
  to it. What W-18 to W-20 saved is in PRs #309, #311 and
  #312: opening reading 44,951 → 40,471 tokens (W-18), the four always-loaded rule files 15,239
  bytes, CLAUDE.md 12,736 bytes after W-20. A rule's origin is found through its `D-` number in
  `drift.md`, D-01 to D-14 in `WORKFLOW-OVERHAUL-HANDOFF.md` §2, and the incidents in the journal and
  the ledger.
- **Standard.** Nothing is removed on the session's own judgment: nearly every rule here traces to a
  ruling or an incident, so removing one retires something Beth ruled, and her word is in drift
  before the line goes. **Out of scope: the gate, the guards, the review fence, the hard rules, the
  domain-facts rule and CLAUDE.md's "Process authority".** Loosening any of them is hard rule 6 or
  beyond it; this item prunes explanation and habit, never protection. A candidate that sits in a
  review-gated file, or that a review-gated file points to (W-18's trap ⑦ names two such pointers),
  is listed for Beth and left for its own reviewed item, so this item touches no gated path. A rule
  removed is removed in every place that states it or points to it. **Records are never edited:** a
  drift row stays, and D-01 to D-14 stay in `WORKFLOW-OVERHAUL-HANDOFF.md` §2; retiring a rule that
  traces to one of them adds a line to "Process authority" saying which ruling supersedes it, as D-03
  has, the one edit this item may make there. Gate changes: none. Review-gated paths touched: none.
- **Traps.** **"Delete it, and add it back if the failure recurs" is the test of a repository built
  on the thread (github.com/shifulegend/claude-ready), not of the thread** (D-144 caught the mix-up
  when the thread was read): it is offered to Beth as an option, never as authority.
- **Done-when:** Beth has ruled on each candidate rule put to her, each ruling in drift · every rule
  she retired is gone from every place that stated or pointed to it, the records excepted, and
  anything left for a reviewed item is listed · the always-loaded size before and after is in the
  PR · gate green; merges on green.

### W-22 Whether Projects or cloud sessions could run this repo's work — **ungated; a read-only look that ships notes only; no screen changes; merges on green after the checklist pass**

- **Objective (D-144):** in the same thread (tips 1, 2 and 12) he hands a whole task to a Project
  that runs in the cloud, where Claude directs helpers and comes back only for decisions. This repo
  runs one small item per local session, each started by Beth and each paying its opening again.
  Before anyone weighs a change, find out from Claude Code's own docs: whether Projects and cloud
  sessions are on Beth's plan, and what they cost against it; whether this repo's guard hook,
  review fence, `.claude/settings.json` deny rules, `.mcp.json` and start-of-session brief load
  there; how such a session would run `npm run gate`, reach a preview and merge; and what could
  reach production if a fence did not load. End with one plain recommendation: try it on a named
  low-risk item, wait, or leave it. There is nothing to build test-first: the item ships its
  findings as a notes-only PR (D-91 ③).
- **Cited specs:** drift D-144 · CLAUDE.md (merging to main deploys production; hard rules 1, 3
  and 6) · `.claude/settings.json`, `.claude/hooks/`, `.mcp.json` · protocol §1 and §5 ·
  code.claude.com/docs (cloud sessions, Projects, settings, hooks, scheduled tasks; read on the
  day, hard rule 8).
- **Traps:** ① **Read-only means it.** Starting a cloud session, creating a Project, installing or
  changing the GitHub App, or connecting anything spends Beth's plan or reaches outside the repo:
  none of it happens in this item. A trial is its own item, queued on Beth's word. ② **The docs, first-hand.** The
  claude-ready repository says a cloud session skips some of a repo's `.claude/settings.json` and
  hooks in some cases. That is unverified and it decides the answer, so find the docs page that
  states it and quote it. What the docs do not say is written "not documented", never guessed. ③
  **The fences are the question, not the convenience.** Main is production and nobody else reads
  the code, so a way of working in which the guard or the review fence does not run is not offered
  as an option, whatever it saves. ④ Where such a session would get the secrets a build needs (the
  preview test login, the database) is part of the answer; no secret is moved to find out. ⑤ His
  setting is a team of engineers: say plainly where that changes the advice. ⑥ A schedule for the
  dated recurrences (M-6, M-D1) is a backlog wish, in scope only as one line on whether the same
  limits apply.
- **Gate changes:** none. Review-gated paths touched: none.
- **Done-when:** each question in the objective is answered with the docs page it came from, or
  marked not documented · the findings are in `notes.md` under a header naming W-22 · Beth has the
  recommendation in plain words, and her answer, if it is a decision, is in drift · nothing outside
  the repository was changed · `gate:notes` green; merges on green.

## Stage D — the redesigns (forward-declared, Beth's ruling D-07)

**These are not briefs yet, and must not be written as briefs before their canon exists.** The
design track runs `/design-session` → Beth reacts → her approval makes canon → canon lands in
`docs/design/screens/<slug>.md` → **that landing queues the fidelity rebuild item here**, brief
written against the canon it now has. Hard rule 4 is the whole reason for the ordering.

| item    | what it will be                                                                                                                                                                                                                                                                                                                                                                                 | queued by         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| **D-1** | the token swap — the foundation session's palette/type direction landed in `globals.css` + `DESIGN.md`, plus the cleanup pass on the four hot files (`fabric-requirements-tab`, `progress-breakdown-tab`, `collection-stats-sidebar`, `finished-tab`). **When D-1 lands, the no-hardcoded-colour grep joins `npm run gate`** — a gate-config change, so it goes to Beth as drift (protocol §6). | DS-1 (foundation) |
| **D-2** | chart form + detail rebuild — carries the dissolved POLISH-03 and POLISH-05 inputs                                                                                                                                                                                                                                                                                                              | DS-2              |
| **D-3** | browse + gallery rebuild — carries the dissolved POLISH-02 pill/card inputs and the series-name-on-cards wish (old 999.88)                                                                                                                                                                                                                                                                      | DS-3              |
| **D-4** | dashboard + stats rebuild — carries the What's Next inputs (old 999.8, 999.9) and the status-colour centralization (old 999.66)                                                                                                                                                                                                                                                                 | DS-4              |
| **D-5** | supplies + shopping                                                                                                                                                                                                                                                                                                                                                                             | DS-5              |
| **D-6** | reference data (fabric, designers, series, storage) — carries the series detail/preview wishes (old 999.86, 999.89)                                                                                                                                                                                                                                                                             | DS-6              |

**What every D brief carries when it is written** (ruled at the 2026-12-06 `/cleanup`, before any
canon, so they bind the briefs to come):

- **A save's failure path is tested** (D-87, Beth: "Yes, as recommended"; A-2a's A2-8 (b)): each D
  item's done-when includes "failure path tested, dialog stays open with Beth's typing kept" for
  every save on the screens it rebuilds. In December 14 of 26 interactive components with a save had
  any failure test, and none asserted the dialog stays open.
- **knip runs once at each D stage's `/stage-review`** (D-88, Beth: "Both one-offs (Recommended)"),
  the way A-2b ran it (`docs/process/state-of-the-code-2026-12-06.md` §8.1: through `npx`, no package
  added, entry points configured first, each "not used" line checked by a search), and what it finds
  is routed. It is not added to a door or the protocol.
- **The copied screen code A-2b measured is folded in** (D-89; ledger row 2026-12-06,
  `src/components/features/` reference-data screens, jscpd): the designer, supply-brand, fabric-brand
  and genre lists and the fabric catalogue, the three inline dialogs and the two form modals go with
  D-6; `hero-kebab-menu.tsx` and `list-row-kebab-menu.tsx` with whichever of D-2 and D-6 rebuilds
  them first. The same treatment as the Accepted component-duplication row of 2026-08-17.

The design-track inputs each stage inherits are listed in `docs/process/work-log/backlog.md`
under "Design-track inputs"; they move to `docs/design/screens.md` (the manifest **file** — not `docs/design/screens/`, the directory canon lands in) when that manifest is
scaffolded at overhaul step 8.
