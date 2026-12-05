# Build plan — finished briefs

**The record of what each finished item was asked to do** — moved verbatim from `docs/process/build-plan.md` at W-2a (2026-12-04), and from then on 30 days after an item finishes (protocol §4). `build-plan.md` keeps a stub under each heading, so a search by heading text finds both. Nothing tells a session to read this file whole; `/stage-review` reads the finished briefs of the stage it reviews here, as the spec it checks against, and a session tracing why something was built reads the one brief it needs.

### A-1 Whole-codebase quality + security audit

- **Objective:** the deliberate "go hunt for bad code" sweep this project has never had — the
  thing every phase-shaped process misses, because a phase only ever looks at its own diff.
  Beth's requirement #2 in her own framing: _work begins with a full code review and codebase
  read — bugs, weak code, security issues, non-functioning tests._ Scope: duplicated and drifted
  implementations · dead code and unreachable paths · silent-failure paths (swallowed errors,
  bare catches, `.catch(() => …)` that discards context) · query patterns that will slow as the
  collection grows (N+1, missing includes, unbounded fetches) · cache coherence across the
  `unstable_cache` / `revalidateTag("stats")` layer · **test honesty** (tests that assert
  nothing, mock the thing under test, or pass regardless of the code) · a full
  `docs/process/security-checklist.md` sweep · plus the mechanical runs: `npm audit`, deep lint
  (including the 53 warnings the gate currently lets through — ledger row 2026-08-16 ①, logged
  at 55 before P3 deleted two with their files).
- **Prime suspects going in** (both already carry 999.x trails, both are protocol §5 cores):
  the **R2 upload / orphan-cleanup paths** (`upload-actions.ts`, `chart-file-actions.ts`,
  `session-actions.ts`) and the **stats cache layer** (`src/lib/queries/stats/**` — the
  `revalidateTag` trap that produced 999.41 and 999.42). Named so the sweep starts warm, not so
  it stops there.
- **Genuinely untested ground** (from the security checklist's own gaps, §4b finding 4):
  file-upload/R2 hardening · session handling under the Auth.js v5 **beta** · whether errors
  fail closed · backup/restore posture on Neon.
- **Output is findings, never fixes.** A report at `docs/process/state-of-the-code-<date>.md`
  (horse-db's `state-of-the-code-2026-07-28.md` is the model — it found six live silent
  data-loss defects a 97%-mutation-tested suite had never caught), plus maintenance-ledger rows,
  plus a proposed-items list. **The audit session changes no application code** — scope
  discipline, protocol §9.
- **Specs:** `docs/process/security-checklist.md` (the sweep runs against it category by
  category) · `docs/process/maintenance-ledger.md` (what is already known — cite rows, do not
  re-find them) · `docs/process/session-protocol.md` §3 (what test honesty means here) ·
  `CROSS_STITCH_TRACKER_PLAN.md` (what the code is supposed to do) · the codebase docs in
  `docs/` (`ARCHITECTURE`, `STRUCTURE`, `CONVENTIONS`, `TESTING`, `STACK`, `INTEGRATIONS`,
  `CONCERNS`) · `docs/domain/` for anything the craft decides.
- **Traps:** ① **Read-only posture, fresh session.** ② **Run as parallel subagent sweeps**
  (protocol §9 context budget, Beth's ruling D-14) — one sweep per dimension, findings returned,
  synthesis in the main session. A single session reading 24 routes and 2448 tests inline blows
  the budget and produces a worse report. ③ **Do not re-litigate what is already queued** — cite
  the ledger row or the Stage F brief instead of re-deriving it. ④ **Resist proposing rewrites
  the design track will do anyway**: flag only what cannot wait for its screen's turn (Beth's
  ruling D-07 sets the redesign order). ⑤ Findings get exactly one home each — ledger row _or_
  report section _or_ proposed item, never all three. ⑥ 2448 tests passing is not evidence the
  tests are honest; that is the point of the test-honesty dimension.
- **Done-when:** report written at `docs/process/state-of-the-code-<date>.md`; ledger rows
  landed; proposed-items list ready for `/cleanup` triage with Beth; **zero application-code
  changes in the diff**; work log updated and the Up-next queue names the `/cleanup` that
  triages it.
- **Lane:** Fable — judgment about what counts as bad code is the entire item.

---

### P1 Outer fence + login rate limit — **gated (auth core)**

- **Objective:** make `proxy.ts` actually protect routes (the `authorized` callback), move
  `checkRateLimit` inside `authorize()` so both login entry paths are throttled, add the missing
  auth/rate-limit/JWT-callback tests, and correct the two false doc claims — report §3 P1.
- **Folded in:** the 2026-08-17 ledger row — missing auth env vars diagnose as "Invalid
  credentials"; make server misconfiguration distinguishable from a wrong password without
  leaking which to an attacker.
- **Done-when:** P1's defect list closed clause by clause, test-first; docs corrected in the same
  PR; gate green; merges only from a fresh `/review`.

### P2 R2 upload-action hardening — **gated (R2 core)**

- **Objective:** report §3 P2 — real server-side size/type enforcement, ownership-scoped key
  primitives (copy `chart-file-actions.ts`'s model), Zod on every input, and resolve
  `confirmUpload` (dead code today; deleting it takes its tests with it — **not** covered by the
  2026-08-17 approvals, which name only P3 and P12: if deletion is the choice, ask Beth for her
  word on the record when P2 runs; wiring it instead needs no approval).
  _(Resolved while building, 2026-08-17: **Beth ruled delete**, test removal approved on the
  record; the cover-optimization capability it carried became item P15, queued after P8 —
  drift.md, Ruled.)_
- **Folded in:** the write-path integrity gaps ledger row (2026-08-17) that touch this file —
  delete-order and client-trusted metadata.
- **Done-when:** P2's list closed test-first; gate green; fresh `/review` before merge.

### P3 Delete the superseded shopping feature + orphans — **approved 2026-08-17**

- **Objective:** report §3 P3 — remove `getShoppingList`/`markSupplyAcquired` (the two access
  holes) and the six orphaned components, **with their tests**; Beth's test-removal approval is
  on the record in drift (2026-08-17).
- **Folded in:** the dead-code-slivers ledger row (2026-08-17) — dead props, dead types,
  test-only exports.
- **Done-when:** zero references remain (grep-demonstrated), suite green, gate green.

### P4 Session dates land one day early in stats — **partly gated (stats queries)**

- **Objective:** report §3 P4 — one storage/read convention for session dates applied across
  write, stats reads, and display formatters, with honest fixtures (03:00Z, DST boundaries) that
  make regression impossible.
- **Folded in:** the cache-TTL ledger row's current-period predicate spread (six files, three
  shapes, server-local time) — P4/P5 split it: P4 owns the timezone correctness.
- **Traps:** the convention choice (UTC date-parts vs local-midnight instants) is the builder's,
  but it must be written down in `docs/ARCHITECTURE.md`; the product outcome is identical.
  Includes the `completion-estimates`/`pace-metrics` dishonest-assertion repairs named in P4.
- **Done-when:** a session logged "Aug 17" reads Aug 17 in every stats surface and the browser;
  fixtures cover the hours that used to hide it; fresh `/review` for the gated half.

### P5 Stats cache invalidation: complete the writer side

- **Objective:** report §3 P5 — every stats-visible mutation invalidates, and **the per-mutation
  test rule** (Beth's ruling, drift 2026-08-17 ②: every stats-visible mutation carries a test
  asserting its `revalidateTag("stats", { expire: 0 })` call) becomes the standing pattern,
  recorded in `.claude/rules/testing-requirements.md` (carry the frontmatter rule).
- **Folded in:** the cache-TTL ledger row's legibility half — the 300s/3600s TTLs move to
  shared named constants with a one-line written rule for which a new query picks (P4 owns the
  same row's timezone half).
- **Done-when:** chart 6/6, designer + genre covered, supply 22/22, session 3/3 asserted; the
  rule file states the pattern; TTL constants + the choosing rule in place; gate green.
  _(Count corrected while building, 2026-08-17: `supply-actions.ts` has **22** mutations and 22
  `revalidateTag` call sites — the brief's 23 and `ARCHITECTURE.md`'s 26 both counted the
  import line. Descriptive staleness, protocol §6.)_

### P6 Honest failure states: stop rendering errors as zeros

- **Objective:** report §3 P6 — failed loads say "couldn't load", never "you have none";
  optimistic saves roll back on failure. Includes the 1-of-5-guarded `/charts` ledger row (its
  named home).
- **Done-when:** each listed surface demonstrates its failure state test-first; gate green.

### P7 One fabric calculator — **absorbs F-2; gated (fabric calculator)**

- **Objective:** report §3 P7 — unify the three drifted fabric-formula copies on the gated
  module, pin the rounding with exact assertions, margin **value** untouched (open question
  Q-005 stays open).
- **F-2 rides inside:** the fabric-matching-with-no-fabric fix is built here, **after** its
  domain question (F-2 trap ② — what should a no-fabric project match against?) is answered by
  Beth via `/stitch-fact` in this session. F-2 no longer runs as its own item.
- **Done-when:** one implementation, exact rounding pinned, F-2's done-when absorbed and
  demonstrated, fresh `/review` before merge.
  _(Built 2026-08-17. Two findings changed the shape of the item. **F-2 was already implemented**
  — commit `18859b3`, May 2026 — so its "bug" was a guess in production rather than a gap; Beth
  ruled on it in-session (FAB-006) and the ruling narrowed the behaviour to fitting pieces only,
  on both halves of the list. **Over-count is missing from the fabric size formula entirely** —
  drift D-17, Beth ruled fix-it-next, filed as F-4; P7 preserved today's arithmetic exactly so
  F-4 changes it in one place. The rounding contract chosen: the calculator returns the **exact**
  requirement and rounding is a display decision — a rounded-down minimum silently accepts fabric
  that is too small, which is precisely the 1dp defect the audit found in `pattern-dive-actions`.
  Margin value untouched; Q-005 stays open. Folded in: the file/fabric write-path ledger row's
  arm ③.)_

### P8 R2 orphan lifecycle — **gated (R2 core)**

- **Objective:** report §3 P8 — chart deletion cleans up R2, the deterministic thumbnail leak
  ends, cover-replace can no longer delete the live thumbnail, and the `unsaved/` prefix +
  reconciliation story is decided. Bucket topology follows R-1's ruling (read real, write
  scratch — drift 2026-08-17).
- **Done-when:** P8's four defects closed test-first; reconciliation decision recorded; fresh
  `/review` before merge.
  _(Reconciliation resolved while building, 2026-08-17: **Beth ruled leave it and write the plan
  down** — no sweep, no bucket rule yet, because a lifecycle rule on `covers/unsaved/` would
  delete live covers until **P15** moves saved covers off that prefix. Residue + pre-condition on
  the maintenance ledger; ruling in drift.md, Ruled.)_

#### P9a The invisible half, dashboard side — **built 2026-08-20**

- **Objective:** the read-volume fixes on the **ungated** action files — the surfaces that fetch
  the whole collection to render a handful of cards. Rendered output must be byte-identical; this
  item changes only how the data is fetched.
- **Scope, exactly (all in `src/lib/actions/`):** `dashboard-actions.ts` —
  `getCurrentlyStitchingProjects` (every session per project, for one date + two aggregates),
  `getBuriedTreasures` (fetches N unstarted charts to slice ≤5), `getCollectionStats` (all projects
  - charts for 8 scalars) · `project-dashboard-actions.ts` — the three junction `select { id }`
    arrays that exist only to be `.length`-ed · `chart-actions.ts` — `getChartsForGallery`'s junction
    fan-out (kitting dots + three counts) · `pattern-dive-actions.ts` — `getWhatsNextProjects`'
    kitting % and `getFabricRequirements`' O(charts × fabrics) cross-product.
- **Traps:** ① **Equivalence is the whole job** — every replacement must produce the same number
  the JS pass produced, including the kitting rule for a project with no supplies (drift,
  2026-08-17) and `Σ min(acquired, required)` capping, which a bare `_sum` does not reproduce.
  ② Touch no gated path: `src/lib/queries/stats/` and `prisma/schema.prisma` belong to P9c.
  ③ `getShoppingCartData` is a fourth junction fan-out the audit never named — ledger it, do not
  fix it here.
- **Done-when:** each named function demonstrated test-first to return what it returned before
  while reading bounded rows; no gated path in the diff; gate green.
  _(Split again while building, 2026-08-20 — the context budget, not a new finding. The two
  `dashboard-actions.ts`/`project-dashboard-actions.ts` halves landed here; the gallery and
  Pattern Dive halves are **P9a-2** below, unchanged in scope. Nothing was dropped, and the
  equivalence traps below still bind both. One thing P9a settled that P9a-2 does not need to
  rediscover: `groupBy(["projectId", "date"])` **is** a distinct-calendar-day count, because
  session dates are written only through `parseCalendarDate()` and are therefore always exactly
  UTC midnight — verified in `session-actions.ts`. Only a fixture disagreed; ledger row.)_

#### P9a-2 The invisible half, gallery and Pattern Dive side — **built 2026-08-20**

- **Objective:** the remainder of P9a's scope, unchanged — `chart-actions.ts`'s
  `getChartsForGallery` junction fan-out (kitting dots plus the three `.length` counts, both
  consumed in `src/components/features/gallery/gallery-utils.ts`) and `pattern-dive-actions.ts`'s
  `getWhatsNextProjects` kitting % and `getFabricRequirements` cross-product.
- **Traps:** ① P9a's trap ① with teeth: kitting % is `Σ min(acquired, required)` with fabric
  counted as one item, which a bare `_sum` does **not** reproduce, and a project with no supplies
  has a ruled answer (drift, 2026-08-17) — reproduce both or the number moves.
  ② `getFabricRequirements`' `usableCount === null` branch maps the **whole** unassigned stash;
  that branch is the O(charts × fabrics) case, not the matched one. ③ `getShoppingCartData` is a
  fourth junction fan-out the audit never named — ledger row, not this item's to fix.
- **Done-when:** as P9a's, for the three named functions.
  _(Built 2026-08-20. The two kitting surfaces share one new reader —
  `summariseProjectSupplies` in `src/lib/queries/project-supplies.ts` — because they wanted the
  same three sums off the same three tables; the gallery's chart row lost its junction arrays
  entirely, which also shrinks what `/` and `/charts` serialise to the browser. `getFabricRequirements`
  was the odd one out: its cost is materialisation, not reads, so it sorts the stash into pools
  once and judges each piece in a single pass, and its output is unchanged by construction rather
  than by a new equivalence test. Trap ③ is logged, not fixed: `getShoppingCartData` is the fourth
  fan-out and the only one whose rows are actually rendered, so it wants P9b's pagination shape
  instead — maintenance-ledger row, 2026-08-20.)_

### P10 Dependency patch session

- **Objective:** report §3 P10 — clear the 2 critical + 13 high advisories now. Mostly
  `npm audit fix`-clean; the auth/Next-adjacent pieces get hard-rule-8 care (Context7 /
  `node_modules/` verification) and a real verification pass.
- **Folded in:** the `@types/node` 20→22 bump (ledger row). The standing ~monthly dependency
  row continues separately.
- **Done-when:** advisories cleared or individually explained, gate green, app demonstrated
  working (login, upload, stats render), versions stay exact-pinned.

### P11 Small honest fixes — **split by Beth 2026-08-19; batch one merged**

The size check fired exactly as the trap predicted: seventeen fixes, three of them on
review-gated paths. Batching them would have held the fourteen harmless ones behind a `/review`
session, so Beth split the item two ways and rerouted two fixes to the items that already own
the same decision.

- **Objective (batch one — `P11`, merged as PR #105, 2026-08-19):** report §3 P11's ungated list plus its
  ledger rows — comment sweep, recharts named imports, `shadcn`→devDependencies, dead
  `NEXT_PUBLIC_APP_URL`, dependabot package-name fix, `.gitignore` settings.local.json, the two
  placement oddities, the `/charts` dynamic-server half of the build-noise row, the CSP quick
  wins, the 10MB/50MB upload copy, `SupplyGridView`'s unwired `onDelete`, and the three
  `jsx-a11y` warnings. ~~the `R2_BUCKET_NAME` fallback throw~~ — **done in R-1 (2026-08-17)**.
- **Done-when (batch one):** each fix demonstrated (behaviour fixes test-first; pure copy/config
  by inspection), gate green. **Met** — see the work log.
- **Rerouted, not dropped:** the two upload allowlists → **P13** (same decision as the type-rule
  row it already owns, and it touches gated `upload-actions.ts`) · `prisma/schema.prisma`'s
  `Phase 7` comment → **P9** (already opens that file) · `fabric-calculator.ts`'s `D-20 / Q-005`
  comment → the next gated session in that file.

### P11b The two rulings Beth made on 2026-08-17 — **gated; `/review` follows**

- **Objective:** the **quick-add colour-family picker** (Beth: quick-add must ask, so a
  quick-added supply stops filing silently under `NEUTRAL` and invisible to the catalogue's
  colour filter) and the **over-logging confirm** (Beth: warn but allow — a session that would
  push a project past its total stitch count asks first and saves on her word), with the
  **display-clamp unification** that ruling carries: progress % is hand-written 12× with 7 copies
  unclamped, so one project reads 100% on the gallery card and 137% on the chart hero.
- **Cited specs:** `docs/process/work-log/drift.md` — the two 2026-08-17 rulings, verbatim ·
  the over-logging ledger row · report §3 P11.
- **Traps:** the clamp unification reaches `src/lib/queries/stats/` (**`completion-estimates.ts`
  only** — this brief also named `designer-insights.ts`, but its `completionRate` is completed
  projects ÷ total projects, a rate that cannot exceed 100 and is not stitch progress; verified
  and left alone during the build, 2026-08-19), which is **review-gated** — the builder stops at
  `built, awaiting review`. Both fixes are UI, so Beth sees the Vercel preview before merge.
  Quick-add's picker is a form change on a path with no design canon: follow DesignOS
  (`product-plan/sections/supply-tracking-and-shopping/`), never invent.
- **Done-when:** quick-add asks for colour family and the supply lands in that family
  (test-first) · logging past 100% warns and saves on confirmation (test-first) · one clamped
  display helper, every copy using it, no percentage above 100 anywhere · gate green.

### P12 Test-honesty repairs — **removals approved 2026-08-17**

- **Objective:** report §3 P12 — repair the tests that pass for the wrong reason; remove the ~40
  phantoms (Beth's approval on the record in drift); retitle the kitting-% test to match
  **KIT-004** (0% — `docs/domain/kitting-and-storage.md`); tighten the four factory `as` casts
  (ledger row) so the union invariant holds in factories too.
- **Done-when:** every named test fails when its subject breaks (spot-demonstrated), phantom
  removals listed in the PR, gate green.

### P13 One validation boundary — **created at the 2026-08-17 `/cleanup`; split by Beth 2026-08-19 (D-20)**

The size check fired at the top of the build session: five inherited ledger rows had become seven
fixes, and three of them land in `upload-actions.ts`, a review-gated core — so batching would have
held the four harmless ones behind a `/review`. **Beth's ruling (D-20): split.** The form-input
half is P13 and merged the same day; the upload half is **P13b** below.

- **Objective (P13, merged as PR #109, 2026-08-19):** unify the duplicated boundary rules in
  `src/lib`: one trim/blank-is-absent convention across every boundary schema (client forms stop
  compensating), the `storageLocationSchema`/`stitchingAppSchema` twins collapsed to one
  definition, both friendly-error arms shared out of `utils/action-errors.ts`, and typed action
  inputs — the 24 dead `z.infer` exports become the actions' real signatures instead of `unknown`.
- **Cited specs:** the two 2026-08-17 ledger duplication rows (`src/lib` boundary cluster;
  unknown-typed actions) · `.claude/rules/form-patterns.md`.
- **Traps:** behavior-preserving refactor plus small validation fixes — anything that _changes_
  what validates is TDD'd; no schema/migration scope.
- **Done-when:** one convention, stated in `form-patterns.md`; zero dead `z.infer` exports;
  gate green. **Met, precisely:** 22 of the 25 inferred types are now live action signatures;
  `UpdateFocalPointInput` was **deleted** rather than renamed, because `updateFocalPoint` takes
  three primitives and the object type could never have a caller; `UploadRequestInput` becomes live
  when P13b types the gated action it belongs to. The one exception is
  `validations/auth.ts`'s `LoginInput`, still `z.infer` and still dead — that file is review-gated
  by Beth's P1 ruling, and carrying a one-word rename would have put the whole ungated diff behind
  a `/review`, the trade D-20 had just ruled against. Reverted out of the branch and logged.
- **Deliberately left, with ledger rows:** the boundary-duplication row's three largest arms (the
  junction three-arm dispatch, `CalcParams`/`CalculatorSettings`, and the two gated action files'
  error arms) · `validations/supply.ts`'s private enum copies, because merging them changes the
  `required_error` wording **D-19** rules on · the three unconstrained `Fabric` enum columns the
  new typing exposed · the `digitalFileUrl` phantom in `chart.test.ts`, which is a test change and
  therefore Beth's call.

### P13b The upload half of one validation boundary — **gated; `/review` follows**

- **Objective:** the three fixes D-20 separated out, all of them about what a submitted key or
  file is allowed to be. ① The **two byte-identical upload allowlists** (`ALLOWED_FILE_TYPES` /
  `ALLOWED_CHART_FILE_TYPES`) merged to one. ② The **rule that disagrees with itself**:
  `chart-file-list.tsx` accepts a file whose MIME type is unknown when its extension is allowed
  (the `.xsd`-arrives-as-`text/xml` case), and `getPresignedUploadUrl` then refuses it — so the
  browser says yes and the server says "Invalid file type". ③ The **submitted-cover-key ownership
  check** P15's review added. Also finish the P13 sweep in the two gated action files: both error
  arms come from `utils/action-errors.ts`, and `getPresignedUploadUrl`/`addChartFile` type their
  payload from their schema like every other action now does.
- **Cited specs:** the `chart-file-list.tsx` vs `getPresignedUploadUrl` ledger row · the
  `chartFormSchema` cover/file-key ledger row · the `src/lib` boundary-duplication row's gated arm
  · `.claude/rules/form-patterns.md` (the convention P13 wrote) · drift **D-20**.
- **Beth's question this item must ask first — the domain fact that decides ②:** which
  stitching-software file formats does she actually keep? The client's extension list and the
  server's MIME list can only be reconciled once that is on the record, and an extension is a
  caller-supplied string, so honouring it blindly would let any object in by being named `.pdf`.
  Goes through `/stitch-fact` into `docs/domain/`, not into code as a guess.
- **Traps:** ③ **only half closes.** The obvious rule — the owner segment must be `unsaved` or the
  chart's own id — leaves the other half open, because `CoverImageUpload` is never handed a chart
  id, so every cover the form uploads lands under `covers/unsaved/…` and pre-P15 charts are still
  live on that prefix. Refusing `unsaved` is not an option (it would leak the raw upload of every
  replaced cover); the rest needs a "no other chart names this key" test, or it waits for **P16**.
  Read that ledger row in full before designing the fix. **Gated** (`upload-actions.ts`,
  `chart-file-actions.ts`), so the builder stops at `built, awaiting review`.
- **Done-when:** one allowlist; the browser and the server agree about what they accept, with
  Beth's recorded answer behind it; a submitted cover key cannot name another chart by id
  (test-first) and the remaining `covers/unsaved/` half is stated in the work log rather than
  quietly left; both gated actions typed and using the shared error arms; gate green; fresh
  `/review` before merge. **Met, 2026-08-19, with one clause exceeded:** the `covers/unsaved/`
  half did **not** have to wait for P16 — the trap said it would need a "no other chart names this
  key" test, and that is one extra lookup, so all three save paths now check the owner segment
  _and_ that no other chart's row names the key. Beth's answer (CHF-001–CHF-003) removed `.zip`
  from the accepted list rather than adding anything: the first constant in the app narrowed by
  her word rather than widened by a guess. The agreement between browser and server is one shared
  function, `resolveChartFileContentType`, so the extension is an additional requirement and never
  a substitute for the declared type — which also tightened `installer.exe`-as-`octet-stream`,
  previously accepted. `.css` stays accepted and unsourced, recorded as CHF-004 / **Q-007** rather
  than dropped without asking.
- **Deliberately left, with a ledger row:** `chartFormSchema`'s `fileKeys` still accept any owner
  segment — the same defect as the cover keys, in the same create path, but copy-only (nothing
  discards a submitted file key) and outside a done-when that named cover keys. The fix shape is
  already written: `submittedCoverKeysAreOwn` applied to `fileKeys`.

### P14 Gate alignment — **gate-config changes pre-approved 2026-08-17**

- **Objective:** burn down the standing eslint warnings (**48 as of 2026-08-19** — P11 batch one
  closed the three `jsx-a11y` ones, the only real defects in the list; what is left is 35
  unused-vars and 13 `no-img-element`), then flip lint to `--max-warnings 0`; change CI to
  literally run `npm run gate`. Both approved on the record (drift 2026-08-17).
- **Cited specs:** the two ledger rows (55-warnings; CI re-implements the gate) ·
  `.claude/rules/quality-gates.md` — update it and `docs/` in the same PR.
- **Done-when:** lint step green at zero warnings and failing on any new one (demonstrated with
  a scratch warning), CI workflow is one gate invocation, rules/docs updated, gate green.

### P15 Optimize chart cover images — **created by Beth's ruling during P2 (2026-08-17)**

- **Objective:** chart covers are stored exactly as uploaded — a full-size phone photo is served
  in full every time the chart opens. Session photos already go through
  `processAndStoreImage` (1200px WebP + 400px thumbnail); covers get only a thumbnail via
  `generateThumbnail`. Put covers on the same pipeline, which also collapses two image paths
  into one and retires `generateThumbnail`.
- **Why it exists:** P2 deleted `confirmUpload`, the never-called code that would have done this.
  Beth ruled: delete it, build the shrinking properly and separately (drift 2026-08-17).
- **Runs after P8**, which owns cover-replace cleanup and the deterministic-thumbnail leak in the
  same code — building this first would make P8's brief stale.
- **Traps:** ① existing covers stay full-size unless a backfill is part of the item — decide and
  say which ② the optimized key replaces `coverImageUrl`, so the raw original is deleted only
  after the DB write succeeds (the ordering `session-actions.ts` already uses) ③ gated: this is
  `upload-actions.ts` and `chart-actions.ts`'s cover path — `/review` before merge.
- **Done-when:** a newly uploaded cover is stored as an optimized WebP plus a thumbnail,
  test-first; one image pipeline remains; the backfill decision is recorded; gate green;
  fresh `/review` before merge.
- **Backfill decision (trap ①) — Beth's ruling, 2026-08-17, in the P15 session:** **not in this
  item; queued as its own item P16.** P15 is forward-only — a cover shrinks when it is uploaded
  or replaced, and the covers already in the library keep their full-size originals until P16
  converts them. Asked as a decision because it is her library: converting hundreds of stored
  pictures cannot be tested from a machine with no R2 credentials and cannot run inside one
  request, so riding it along would have put an untestable production job inside a gated item.
  She chose to queue it. It is also the remaining pre-condition for the `covers/unsaved/`
  lifecycle rule P8 parked (maintenance-ledger row).
- **Test removals — Beth's approval, 2026-08-17, in the P15 session, on the record** (hard rule
  2): retiring `generateThumbnail` retires the tests written against it. Every assertion was
  carried to the new path first — the key-pin and ownership proofs moved onto
  `processAndStoreImage`, and `chart-actions-thumbnail.test.ts` became
  `chart-actions-cover-image.test.ts` with more clauses than it had.

### P16 Shrink the chart covers already in the library — **created by Beth's ruling during P15 (2026-08-17)**

- **Objective:** P15 made cover optimization forward-only. Every cover uploaded before it is
  still stored at full phone-photo size, under whatever key it was uploaded with — including
  `covers/unsaved/…` for anything saved from the create form. Convert them: run each existing
  cover through `processAndStoreImage`, point the chart at the derivatives, delete the originals.
- **Why it exists:** Beth's ruling during P15 (drift 2026-08-17) — the forward path and the
  conversion are separate work, and the conversion is what makes opening an _old_ chart fast.
- **Cited specs:** the P15 brief and its diff · `docs/INTEGRATIONS.md` (object lifecycle) · the
  maintenance-ledger row on abandoned pre-save uploads, whose pre-condition this closes.
- **Traps:** ① **It cannot run in one request.** Hundreds of charts × a download, two `sharp`
  encodes and three R2 calls each will exceed any serverless budget — it needs batching with
  resumable progress, and "how does Beth start it and see it finish" is a real design question,
  not an afterthought. ② `processAndStoreImage` pins the raw key to the one the row records, so
  the conversion must read each chart's current `coverImageUrl` and pass exactly that. ③ Already
  optimized covers must be skipped, and the test for "already optimized" has to be the row, not
  the key's spelling. ④ A cover whose object is missing from R2 must leave the row alone and be
  reported, never blanked. ⑤ **Gated** — `upload-actions.ts` and the cover path; `/review` before
  merge. ⑥ No R2 credentials exist on the build machine, so the run itself is exercised against
  the Vercel preview's scratch bucket (R-1) before it touches production.
- **Done-when:** every chart whose cover is not yet an optimized derivative has one, test-first;
  the originals are deleted only after each row is updated; a chart with a missing object is
  reported and left intact; Beth can start it and see it finish without running a command; the
  maintenance-ledger pre-condition is updated to say the `covers/unsaved/` lifecycle rule is now
  safe — and, in the same row, that the deletion sliver P15's `/review` found (a crafted save
  naming another chart's pre-P15 `covers/unsaved/…` cover) closes with it; gate green; fresh
  `/review` before merge.
- **Met, 2026-08-20, with one clause deliberately conditional.** Every clause is built and
  test-first (38 new tests, suite 2951 → 2989): the conversion runs one chart per call from a
  Settings card, the row names the derivatives before either old object is deleted (asserted by
  call order, not by inspection), a missing object leaves the row untouched and comes back named,
  and the run is resumable because the work list is a question about the rows rather than
  remembered progress. **The conditional clause is the ledger pre-condition:** built is not run,
  so the row says the `covers/unsaved/` rule and the deletion sliver close the moment Beth's run
  reports nothing left — writing "now safe" before the covers have actually moved would be the
  one sentence in this item that is not true. Trap ① answered with no job table; ③ answered on the
  row (both keys in the chart's own namespace) rather than on the `opt-` spelling, and the
  assumption that makes that sound — `CoverImageUpload` is handed no chart id — is now a ledger
  row instead of an implicit dependency. Trap ⑥ is the preview run, which doubles as Beth's
  layer-2 look: the preview reads the real bucket, writes to scratch and holds a Neon **copy**, so
  a full rehearsal there cannot touch a real object or a real row.
- **The conditional clause closed 2026-08-21.** The delta re-review passed, Beth ran the rehearsal on the
  preview and then the real thing on production the same day, and it finished with nothing left alone —
  every cover is now an optimized derivative, and the ledger row says the `covers/unsaved/` half of the
  lifecycle rule is safe and the deletion sliver is closed. Merged as PR #119.

### F-1 Series creation bugs — designerName and the dialog's pending text

- **Objective:** two defects on the series-create path, both reported by Beth (old backlog
  999.83, 999.85; requirement SERIES-01). ① Creating a series **with a designer selected** shows
  `designerName: null` in the resulting list row — the locally constructed `SeriesWithStats`
  carries the `designerId` but never the name, so the row Beth just created looks designer-less
  until a reload. ② `InlineNameDialog`'s pending text is hardcoded to `"Adding…"` and ignores a
  customized `submitLabel` prop, so a dialog that says "Create" reports "Adding…".
- **Cited specs:** `CROSS_STITCH_TRACKER_PLAN.md` (series as a domain object) · design canon for
  the series surfaces if any exists by then (`docs/design/screens/`), DesignOS otherwise — but
  note this item **changes no layout**, only what the row says.
- **Traps:** ① The honest fix for ① is either looking the name up from the already-loaded
  designers list **or** widening what `createSeries` returns — pick one and say why; widening a
  server action's return shape is the more durable fix and the one to prefer unless the list is
  provably always in hand. ② Do not "fix" it by refetching the whole list — that trades a wrong
  label for a round-trip. ③ ② is a shared dialog: check every call site before changing the
  prop's meaning, and test the default (no `submitLabel`) still reads "Adding…". ④ TDD: both are
  behavior changes, so failing test first, always (protocol §3).
- **Done-when:** creating a series with a designer selected shows that designer's name in the
  list row with no reload; `InlineNameDialog` pending text derives from `submitLabel` and falls
  back to "Adding…" when none is given; a failing-first test exists for each; `npm run gate`
  green; work log updated.
  _(Built 2026-08-18. **Defect ①'s data half was real; its described symptom was not.** The
  locally built `SeriesWithStats` did carry `designerName: null` while the server knew the name —
  fixed by widening what `createSeries` returns (trap ①'s preferred fix), so the name comes from
  the database rather than a client list that can only ever be as fresh as its last load. But no
  screen renders that copy's designer: the chart form's Series dropdown labels each option with
  the series name alone, and the two surfaces that do show a series' designer — the Series cards
  and `/series/[id]` — are server-rendered from `getSeriesWithStats`, which already filled the
  name in. **So there was no visible "designer-less row" to fix, and the done-when's first clause
  cannot be literally demonstrated** — what landed is the data being true rather than the screen
  changing. Defect ② landed as written: the pending label is derived from `submitLabel`
  ("Add Series" → "Adding Series..."), which reproduces "Adding..." exactly for the default label,
  so the fallback clause needs no separate branch. A neighbouring gap went to the backlog rather
  than into this diff: a series' designer can only be set by creating the series inline from a
  chart form.)_

### F-2 Fabric matching excludes projects with no fabric assigned

> **Absorbed into P7, and closed there 2026-08-17.** A-1 confirmed the deeper cause this brief
> anticipated: the fabric formula exists 3× with drifted rounding and the gated copy is unused
> (report P7). F-2 never ran as its own item. **Building it revealed the brief's premise was
> already stale:** the null-`fabricCount` short-circuit had been fixed in May 2026 (commit
> `18859b3`), so what remained was not a bug but an unasked question answered by code. Beth
> answered trap ② in the P7 session — **only pieces that actually fit are offered, on both halves
> of the list** — recorded as **FAB-006** and built inside the unified calculator. Trap ① holds:
> "no fabric assigned" still reports no required size at all, never a size of zero. The brief
> below stays as the requirement record.

- **Objective:** the Pattern Dive **Fabric Requirements** tab shows zero matches for projects
  that have no fabric assigned — a `null` `fabricCount` short-circuits the matching logic, so
  exactly the projects most in need of a fabric suggestion are the ones that get none (old
  backlog 999.21; requirement FIX-01).
- **Cited specs:** `CROSS_STITCH_TRACKER_PLAN.md` on what fabric matching is _for_ ·
  `src/lib/utils/fabric-calculator.ts` — **protocol §5 review-gated core.**
- **Review-gating:** if the fix lands in `fabric-calculator.ts`, this item **merges only from a
  fresh `/review` session** (hard rule 3), never from the session that built it. If the fix
  turns out to be purely in the tab's query or presentation, it is not gated — say which in the
  PR, explicitly, rather than letting the reader work it out.
- **Traps:** ① **A `null` fabric count is not a zero.** "No fabric assigned yet" and "fabric with
  a count of 0" are different states and must stay different; collapsing them is how this bug
  gets replaced by a worse one. ② **Domain fact, stop-and-ask:** what _should_ a project with no
  assigned fabric match against — every fabric, or fabrics filtered by some default? That is
  Beth's practice, not an inference (hard rule 5, protocol §7). If the answer is not already in
  `docs/domain/`, **ask her before writing the branch** — do not guess a default count.
  ③ The calculator has edge-case tests already (old 999.0.24, shipped Phase 37) — extend them,
  never loosen them.
- **Done-when:** the answer to trap ② is recorded (via `/stitch-fact`) before code is written;
  a project with no assigned fabric returns the matches that answer defines; a project with a
  real fabric count is unchanged (regression test proves it); failing-first tests for both;
  `npm run gate` green; the PR states whether the diff is review-gated; work log updated.

### F-4 Over-count is missing from the fabric size calculation

- **Objective:** `fabric-calculator.ts` never divides the fabric count by the project's
  `overCount`, so every over-two project (linen, most evenweave) is told it needs roughly half
  the fabric it actually needs. `skein-calculator.ts` already divides; `FAB-004` says both
  should. Drift **D-17**, Beth's ruling 2026-08-17: fix it in a short session directly after
  P7's review.
- **Cited specs:** `docs/domain/fabric.md` FAB-004 (over-count and effective count) and FAB-005
  (the size formula) · `src/lib/utils/fabric-calculator.ts` — **protocol §5 review-gated core**,
  so this merges only from a fresh `/review`.
- **Traps:** ① **This is not Q-002.** Q-002 asks how over-count is _decided_ and stays open; this
  item only applies the value already stored on the project. Do not infer an over-count from
  anything. ② **The margin does not move** — Q-005 stays open, and the margin is added after the
  effective count divides, exactly as today. ③ Every call site must pass the project's real
  `overCount`: `pattern-dive-actions.getFabricRequirements` does not currently select it, and the
  stash-matching branch for a project with no assigned fabric has no project over-count to use —
  say explicitly what that branch does rather than defaulting silently. ④ The displayed size
  reference table in `fabric-requirements-tab.tsx` walks seven counts for one project; decide
  whether those rows are effective counts or raw counts, and label them so Beth can tell.
- **Done-when:** the fabric size for an over-two project uses `fabricCount / overCount`,
  demonstrated test-first; a project at over 1 is unchanged (regression test proves it); every
  call site passes a real value; trap ③'s no-assigned-fabric branch has a stated, tested answer;
  FAB-004's claim about "both calculators" is true when the item lands; `npm run gate` green;
  fresh `/review` before merge; work log updated.
  _(Built 2026-08-18. **Trap ③'s premise was wrong and the answer is the simpler one:** every
  project row carries `overCount` (schema default 1), so the no-assigned-fabric branch has one to
  use — it judges each stash piece at that piece's own count divided by **the project's**
  over-count, because over-count is how Beth stitches the project, not a property of a piece she
  might buy for it. Inferring one from the fabric is Q-002 and stays open. Trap ④ resolved as:
  the reference rows stay the **raw** counts printed on fabric she buys, sized at the effective
  count, each labelled "works like N" when the project is over 2. `overCount` is a **required**
  argument on the calculator — no default, since a default of 1 is exactly the shape of the bug.)_

### F-5 "Fits if you stitch it over one" — the qualifier, not the hiding

- **Objective:** a spare fabric piece that fits a project **only** if it is stitched over one is
  currently hidden along with the pieces that fit no way at all (F-4's behaviour). Show it, with
  that qualifier. Domain fact **FAB-007**, Beth's ruling 2026-08-18 (drift **D-18**), in her
  words: _"this fits if you're stitching over 1, but not if you're stitching over 2"_. Her
  reasoning is the spec: a project with no fabric assigned may not have a settled over-count, so
  hiding the piece assumes a decision she has not made.
- **Cited specs:** `docs/domain/fabric.md` **FAB-007** (the rule), **FAB-006** (what stays true —
  a piece too small either way is still not offered) and **FAB-004** (effective count) ·
  `src/lib/utils/fabric-calculator.ts` and `src/lib/actions/pattern-dive-actions.ts` — the
  calculator is a **protocol §5 review-gated core**, so this merges only from a fresh `/review`.
- **Traps:** ① **There is exactly one new state, not two.** Over two always needs more fabric than
  over one, so "fits at over two but not over one" cannot happen. Three states total: fits either
  way · fits only at over one · too small either way. Do not build a general N-way comparison.
  ② **This is not Q-002.** Nothing infers an over-count from anything; the project's stored value
  still decides what the project needs, and the qualifier only answers "what if it were the other
  one". ③ **The qualifier is a label, not a match.** A piece that fits only at over one must not be
  counted as fitting — the row's fit state, the status icon and any count of fitting pieces stay
  keyed to the project's real over-count. ④ **The assigned-fabric branch has the same case** — a
  same-count spare that fits only at over one — so decide and state whether the qualifier appears
  in both halves of the list, as FAB-006 does. ⑤ **UI copy is a design surface**: canon in
  `docs/design/` if it exists by then, DesignOS otherwise (hard rule 4); it is a label added to
  existing rows, not a new region.
- **Done-when:** a piece fitting only at over one is shown with the qualifier and is not counted as
  fitting, demonstrated test-first; a piece too small either way is still absent (regression test);
  an over-one project is completely unchanged (regression test); the both-halves decision of trap ④
  is stated and tested; FAB-007's "not true of the app today" note is retired when the item lands;
  `npm run gate` green; Vercel preview to Beth (protocol §5 layer 2); fresh `/review` before merge;
  work log updated.
  _(Built 2026-08-18. **Trap ④ answered: the qualifier appears in both halves** — a same-count
  spare that fits only at over one is shown for a project with fabric assigned exactly as for one
  without, because over-count is the project's own setting either way and FAB-006 states its fit
  rule for both halves alike. The three states live in the calculator as `classifyFabricFit`, so
  the "over two always needs more than over one" invariant is tested where the math is: an
  over-one project can never reach the third state, and that short-circuit is what leaves it
  unchanged. The qualified pieces come back in their own `overOneOnlyFabrics` array rather than as
  a flag on `matchingFabrics` — trap ③'s "not counted as fitting" is then structural rather than a
  discipline every caller must remember. They render under their own heading, "Fits Only If You
  Stitch Over 1", each row carrying the qualifier in Beth's own words, and **with no Assign
  button**: assigning one would be assigning fabric that does not fit the project as it stands.)_

### F-3 Supply stitch-total hint is invisible outside Details mode

> **Rerouted (2026-08-17 `/cleanup`).** Beth chose trap ①'s fold: the hint's placement joins the
> chart-form redesign — recorded as a design-track input to DS-2/D-2 in `backlog.md`. Not built
> in Stage F; the gap stands until D-2 lands.

- **Objective:** the hint telling Beth the supply calculations depend on the chart's stitch count
  is only visible in Details mode — so while she is actually _working in supplies_, nothing tells
  her the number is missing or stale. Surface it in the SummaryBar or the supply-mode footer (old
  backlog 999.73; requirement FIX-02).
- **Cited specs:** design canon for the chart form once it exists (`docs/design/screens/`),
  DesignOS (`docs/design/DESIGN-REFERENCE.md` → `product-plan/sections/`) until then — hard rule
  4: this is a UI placement change and is **never** designed from imagination.
- **Traps:** ① **This item sits on the first surface D-07 redesigns** (chart form + detail). The
  cheap version is work done twice, and D-10 sent Phase 40's polish to the design track for
  exactly this reason. It is seeded here because the handoff placed FIX-02 among Phase 41's
  genuine items — **raise the overlap at the `/cleanup` that triages Stage F and let Beth
  choose**: fix it now as a small honest placement, or fold it into the chart-form redesign
  brief. Do not decide this silently in either direction. ② If it is built now, build the
  _smallest_ honest version — a hint in an existing container, not a new layout region the
  redesign will delete. ③ It is a visibility change, not a calculation change: nothing about how
  the total is computed may move (`skein-calculator.ts` is a §5 core).
- **Done-when:** Beth's routing decision is recorded in the work log before the branch opens; if
  built: the supply total is visible without entering Details mode, the placement traces to
  canon or DesignOS, no calculator file is touched, `npm run gate` green, Vercel preview link
  sent to Beth before merge (protocol §5 layer 2); work log updated.

---

### F-7 The chart form's calculator settings are never saved — **created at the 2026-10-24 `/cleanup`**

- **Objective:** the over-1/over-2 toggle, strand count and waste percent on the chart form reach
  the project when the chart is saved, creating and editing. Today they live only in the
  localStorage draft (`chart-merged-form.tsx` starts them at `DEFAULT_CALC_PARAMS`), and neither
  `chartFormSchema` nor `createChartAndProject`/`updateChart` carries them — so a project created
  "over 2" is stored over 1 and F-4's fabric sizing reads wrong for it (maintenance-ledger row
  2026-08-18).
- **Cited specs:** the ledger row · `docs/domain/fabric.md` (FAB-004, effective count) ·
  `updateProjectSettingsSchema` (the existing write path's rule — reuse it, don't restate it,
  `.claude/rules/form-patterns.md`).
- **Traps:** ① The defaults are domain constants — don't invent new ones; use what
  `DEFAULT_CALC_PARAMS` already traces to, and stop-and-ask if it traces to nothing. ② Editing an
  existing chart must not overwrite a project's saved settings with the form's defaults — the form
  has to start from the project's values. ③ Stats-visible mutation: keep the `revalidateTag`
  assertion (testing rule). ④ Not gated (`chart-actions.ts`, `validations/chart.ts`), but the
  calculators that read the value are — don't touch them.
- **Done-when:** test-first — create and edit both persist all three settings; editing preserves
  saved values; gate green; Beth has seen the preview (a chart created over 2 shows over-2 sizing).

#### F-16a The right numbers — **gated (schema, migration, skein calculator); UI-touching; preview, then `/review`; re-briefed 2026-10-31 by production's data (D-45): no skein maths in the migration, 3887 moves under DMC, one session**

- **Objective:** thread lines exist in the database, each with a skein length and a strand
  structure that may be unknown; the calculator works from the line; every saved need on a changed
  line is right or honestly unknown; and "unknown" reads as unknown on every screen that shows a
  skein count. Beth cannot yet type a length — that is F-16b — so a brand or line she adds in
  between reads unknown.
- **Scope:**
  - **First, see production.** Before designing the migration, ask Beth to reset the `preview`
    branch from production in Neon (`docs/INTEGRATIONS.md`, Migrations — her dashboard step; ask her
    to show the dialog before she confirms). That makes `preview` today's copy of her data, which
    this item's migration needs anyway because it changes data. Then read it, read-only: every brand
    with its type, any specialty item that looks like Kreinik, any threads under "Custom (Thread)",
    and the rows the recompute would reach. Anything trap ① names is a stop-and-ask before a line
    of SQL is written. The Kreinik line names are already hers (THR-012, trap ②) — never ask them
    again; in the same breath, ask Beth for any other line name the schema needs (a one-line brand's
    line, if it must carry one).
    _**Done 2026-10-31 (D-45).** Beth reset `preview` from production; read-only, it holds DMC
    (`THREAD`, 496 colours), "Custom (Thread)" (`THREAD`, one colour — 3887 "Very Dark Lavender")
    and Mill Hill (`BEAD`, empty); no brand named or near-named Kreinik, Weeks, Gentle Art or Anchor,
    of any type; no specialty items at all — trap ① does not fire. 2,116 project thread lines on 129
    projects: DMC 2,114 (1,457 with a stitch count; 6 overridden, 4 of them with no stitch count;
    1,455 calculated), 3887 two (both calculated, need 1). Every
    project with thread lines has strands 1–6, none over two and no fabric. Not yet asked: a line name
    for a brand's only line — trap ② says it need not show one, so ask only if the schema needs it._
  - **Schema + one migration** (wrapped in `BEGIN;` … `COMMIT;`, written with
    `migrate dev --create-only` against a throwaway database — protocol §2, `docs/INTEGRATIONS.md`
    Migrations): the thread line (trap ②), with uniqueness per line and colour code (D-42); a
    length and a strand structure on it, both able to be unknown; and a saved need that can be
    unknown (trap ⑤). Every reader of the need handles the
    unknown case — TypeScript lists them once the column is nullable.
  - **The data the migration writes** (D-40 ⑤): DMC gets 8 m, six-strand (THR-008); Anchor (8 m,
    six-strand), Weeks Dye Works and The Gentle Art (5 yd, six-strand — THR-009) and Kreinik with
    lines **Very Fine #4 Braid** (11 m), **Fine #8 Braid** (10 m) and **Blending Filament** (50 m)
    — her names, THR-012 — all used whole (THR-010, THR-013),
    are **created** where no brand of that name exists and **filled in** where a `THREAD` brand of
    exactly that name does (trap ①) — names as THR-007 spells them. **No other Kreinik line is
    created:** Beth gave no ribbon width (D-40 left the width hers), so the ribbon line D-40
    mentioned is hers to add when a project needs one (F-16b), length unknown until she gives it
    (THR-011; D-43 ②). The catalogue loader (C-1) loads colours into a line but never creates one,
    so the three lines C-1b loads into must exist first — they do.
    "Custom (Thread)" and any other brand keep unknown. `prisma/seed.ts` builds the same DMC data, so a fresh database and a migrated
    one agree.
    **3887 moves under DMC** (D-45 ②③): the migration moves the thread "Custom (Thread)" 3887 to
    DMC (and DMC's line) **only where DMC has no 3887 of its own** — `Thread`'s uniqueness
    (`@@unique([brandId, colorCode])` today, per line and code once this migration replaces it;
    guard against whichever is in force at the move) would otherwise abort the deploy, and a
    production failure jams every later deploy (D-37). Where the move is skipped, the "Custom
    (Thread)" 3887 stays and its two calculated needs become unknown by the rule below — honest,
    and the re-read would have put it to Beth first. Its `ProjectThread` rows keep their `threadId`,
    so both keep their saved needs. Nothing
    else about it changes (trap ⑮); it is a discontinued DMC colour, and marking it is the
    discontinued-colours plan's, not this item's. It is Beth's own entry, not catalogue data, so
    `prisma/seed.ts` does not gain it — the seed and the migration agree on DMC's catalogue, line and
    length, not on her additions. **Only 3887 moves:** a general rule ("move every Custom code DMC
    lacks") would assume every quick-added thread is DMC, and Beth ruled on 3887 alone — any other
    "Custom (Thread)" thread found at the trap ⑬ re-read goes to her the same way.
  - **"Unknown" instead of a recompute** (D-40 ③ as corrected, **narrowed by D-45 ①**, trap ⑨):
    in the same migration, every `ProjectThread` with a stitch count, `isNeedOverridden = false`,
    and a line that is not 8 m six-strand gets an **unknown** need. **The migration does no skein
    maths** — production holds no saved figure on a line whose length changes, so Beth dropped the
    SQL twin of the calculator; re-entering the stitch count works it out from the line. On the
    2026-10-31 data this reaches **nothing**: the 3887 move runs first, leaving "Custom (Thread)"
    with no threads. DMC and Anchor rows are never touched, and overridden rows never are. **The
    order inside the migration is fixed:** every line created and its length and structure filled
    in → the 3887 move → this rule. Run before DMC's line has its 8 m six-strand, the rule would
    catch every DMC row.
  - **The calculator** (`skein-calculator.ts`, gated): usable inches from the line's own length
    by whole 18-inch cuts of 15 usable inches (trap ③); the strand term from the line's structure
    (trap ④); unknown in, unknown out — never a number from a default.
  - **The supply table** reads the row's own line (the three adapters and `use-supply-table.ts`),
    so a stitch count entered after F-16a uses the right length.
  - **"Unknown" everywhere** (trap ⑤, D-40 ④): the project supply table, the shopping list and its
    overview, and the kitting figures. An unknown line is **still to buy** and **not in hand**, so a
    project cannot read fully kitted while one is there. The "still needed" predicate is written
    about nine times across six files (maintenance ledger, boundary-duplication row, junction arm —
    F-18 gathers them into one). F-16a must change every copy, and a test on each surface proves an
    unknown line is counted as still needed there: in TypeScript `0 < null` is false, so a missed
    copy silently counts an unknown line as in hand. Gathering the copies into one helper as F-16a
    touches them is F-18's objective arriving early — if the build does it, say so in the PR and trim
    F-18's brief. (Or the `/plan-feature` session may put F-18 first.)
  - **A row with no stitch count** keeps today's behaviour for every brand: its need starts at 1 and
    is hers to type, because it was never worked out from a length. F-16a's "unknown" is a need the
    calculator cannot work out. If the build finds a screen where that default reads as a guess,
    ask Beth rather than change it.
  - **Creating a thread** server-side lands it on a line: a brand's only line automatically; a
    brand with several lines (Kreinik) needs a line chosen, which the forms cannot offer until
    F-16b — until then, refuse it with a message saying so, never guess the line. A new thread
    brand gets its one line, length unknown. **Quick-add files every thread under "Custom
    (Thread)"** (`resolveDefaultBrandId` in `supply-actions.ts`; the add row passes no brand), so
    after F-16a a quick-added thread's need reads unknown where today it gets 8 m. That is honest
    (D-34) but visible: tell Beth in the preview note. Whether quick-add gets a brand picker is
    F-16b's question for her.
- **Traps (in addition to ①–⑨):** ⑩ ~~**Two writers of one formula.**~~ _Retired by D-45: the
  migration does no skein maths, so there is no SQL twin of the calculator to prove._ What remains:
  the adapters' `Math.max(1, …)` must pass an unknown need through, never clamp it to 1; and the
  migration is rehearsed on a local Postgres 17 seeded in the 2026-10-31 data's shape — DMC rows
  calculated and overridden, a "Custom (Thread)" 3887 on two projects, a case where DMC already has
  a 3887, and a calculated row on an unknown line — with what each row became stated in the PR. ⑪ **The whole-cut figures, for the tests** (the
  session's arithmetic from THR-006's derivation, not Beth's): 8 m = 314.96 in → 17 cuts → **255**
  (unchanged, so every DMC figure holds); 5 yd = 180 in → 10 cuts → **150**; 11 m = 433.07 in →
  24 cuts → **360**; 10 m = 393.70 in → 21 cuts → **315**; 50 m = 1968.50 in → 109 cuts → **1635**.
  Store lengths so 5 yd stays exact (whole millimetres do: 4572). ⑫ **Production is seen only through the reset `preview`.** If the reset cannot happen, do not
  write a data migration blind: stop and ask Beth. A failed production migration blocks every later
  deploy until it is recovered, and recovering needs a key no session holds (D-37). ⑬ The reset in
  the first scope bullet is also what INTEGRATIONS requires of a migration that changes data — do it
  before the PR's preview runs. _Done 2026-10-31. **Before pushing, Beth resets once more** (the
  same "Reset data" dialog, shown to the session first) — a re-read without a fresh reset sees
  nothing new — and the build re-reads `preview` for four things: trap ①'s checks again (a brand
  named or near-named Kreinik, Weeks, Gentle Art or Anchor, of any type; a Kreinik-like specialty
  item); still no saved figure on a line the migration fills in; every "Custom (Thread)" thread, so
  one beyond 3887 goes to Beth rather than silently reading unknown; and DMC still has no 3887. **A
  failed check is a stop-and-ask**, never a migration adjusted to fit. Production can change between
  the push and the merge, so **`/review F-16a` asks Beth whether she has added a brand or a thread
  since that reset** and, if she has, has her reset again and repeats the re-read before merging.
  Whatever the checks miss, the migration's SQL never aborts on a brand it did not expect — it
  creates a brand only where no brand of that name exists, of any type, case aside, and moves 3887
  only where DMC has none._ ⑭ ~~**Size:** if the size check fires again, the seam is the
  recompute — a second gated migration after this one, briefed by then.~~ _Resolved by D-45: with
  no skein maths in the migration, F-16a is one session, no split._ ⑮ **Leave `hexColor` and `colorFamily` alone.** C-1 makes both
  nullable on `Thread` and `Bead` and adds a bead line (D-42 ③); this item's migration must not
  touch them, so the two migrations stay independent and C-1 can follow this one's review without
  a rebase of intent. The same goes for `prisma/seed.ts`: keep it in step with this migration
  (DMC's line and length) and no more — C-1 folds it into the catalogue loader.
- **Done-when:** test-first, clause by clause: the calculator gives DMC and Anchor the same figure as
  today for the same inputs, and the migration leaves every DMC and Anchor row as saved; Weeks Dye
  Works, The Gentle Art and each Kreinik line computed from their own lengths (trap ④'s worked
  figure among the tests); Kreinik figures do not move with the project's strand count; an unknown
  length or strand structure gives an unknown need, shown as unknown — never 0, never 1 — on every
  surface listed above; an unknown line counts as still to buy and keeps a project short of fully
  kitted; the rehearsal (trap ⑩ as narrowed) shows 3887 moved under DMC with both its lines' needs as
  saved, the move skipped where DMC already has a 3887 (the "Custom (Thread)" 3887's needs then
  unknown), a calculated need on an unknown line made
  unknown, and overridden rows untouched; the migration ships through R-2's pipeline; `skein-calculator.ts` cites THR-006,
  THR-008–THR-011 and THR-013 (trap ⑥) — not THR-016, which this item deliberately does not
  implement; F-19 cites it. Gate green; Beth has seen the preview (a DMC project's
  supplies, unchanged; an unknown line on the shopping list; a quick-added thread reading unknown);
  stops at `built, awaiting review`; fresh `/review F-16a`.

### F-19 The length Beth cuts — **created by Beth's answer at the 2026-10-29 `/stitch-fact` (THR-016, D-44); gated (the skein calculator, a migration for D-47, possibly schema) — `/review` follows; preview before merge**

- **Objective:** the skein maths uses the length Beth actually cuts — **about 24 inches of floss
  and 15 of Kreinik, about 3 lost from each** (THR-016) — in place of the cited source's 18-inch
  cut with 15 stitched (THR-006). Today every figure assumes 18/15: a DMC or Anchor skein is
  credited with 255 usable inches where her cut gives 273, so the app has her buy slightly more
  than she needs; a Kreinik spool is credited with more than her shorter cut gives, so its figure
  runs short — about 7% for Very Fine #4 Braid, 4% for Blending Filament and 1% for Fine #8 Braid at
  the 15 inches she chose.
- **Opens with one question for Beth:** whether saved needs are recomputed. D-40 ③ as corrected
  kept DMC and Anchor rows exactly as saved, because a saved need was worked out with the project's
  settings at the time. A cut change moves every line's figure, so the same reasoning applies to
  every row. Put the options in her terms ("only newly worked-out figures change" against
  "recompute every saved figure from today's settings — never one you typed in yourself"), with the
  counts from the reset `preview` copy, and record her ruling before the branch opens. An overridden
  row is never touched either way (F-16a trap ⑨). "Never one you typed in yourself" cannot be
  promised for a need typed into the add-a-supply row, which saves unmarked (maintenance ledger,
  2026-10-31); say so in the option if the recompute is on the table.
  _**Answered (D-49, 2026-11-01): recompute every calculated need from today's settings** — the
  rows with a stitch count, not marked, on a line the calculator can read: 35 figures on the reset
  copy, Arctic Owl 3's DMC 310 among them (30 to 22)._
- **Clears the six wrongly marked needs, whichever way her answer goes (D-47).** Beth typed none of
  them on purpose, so this item's migration, needed for this even if no column is added, sets
  `isNeedOverridden = false` on these `ProjectThread` ids, each guarded by `"isNeedOverridden" = true`:
  `cmogdb777000004l4a7l2lbd0` (Arctic Owl 3, DMC 310) · `cmp0fggbc000204laiy8z8iiw` (Censored
  Eggplant, DMC 327) · `cmr2tv2kr000d04jx3aeta7fp`, `cmr2tv2ks000m04jx1eetyoa0` and
  `cmr2tv2ks000h04jxpfm5pdq6` (Pink Clouds, DMC 807, 3766 and B5200) · `cmvmz5vrr000c07jmfrq5ctg8`
  (Violet Tulip, DMC 310). **Only Arctic Owl 3's 310 changes number:** it takes the figure this
  item's calculator gives at its settings (33,678 stitches, 2 strands, 14 count over 1, 20% waste),
  not 30 and not today's 23. The clear runs before any recompute, so these lines join it. Re-read the
  marked rows on a freshly reset `preview` copy first: a marked row that is not one of the six goes
  to Beth, never into the migration. **The button can get there first:** `/tweak back to calculated`
  is live before this item, so the re-read may find fewer than six, and the guard skips a row Beth
  has already handed back. If that row is Arctic Owl 3's 310, it sits unmarked at the figure the
  button gave, and it takes this item's figure only if her ruling recomputes it — say so when
  putting the question.
- **Cited specs:** `docs/domain/threads.md` THR-006, THR-008–THR-013, THR-016 · `open-questions.md`
  Q-009 · drift D-40 ③ (as corrected), D-44, D-45, D-47 · F-16a's calculator and its traps ③, ④, ⑨, ⑩ (retired by D-45 — see trap ⑤) and ⑪
  (whole cuts; the used-whole strand term; overridden rows untouched; the recompute checked against
  the calculator; the pinned figures) · `docs/INTEGRATIONS.md` Deployment →
  Migrations, if a column is added.
- **Scope:** the calculator's usable inches from each line's length by **whole cuts of Beth's cut,
  less 3 inches each**, by this rule (D-44): **24 → 21** for the six-strand floss lines she has
  described — DMC, Anchor, Weeks Dye Works, The Gentle Art (THR-008, THR-009); **15 → 12** for every
  Kreinik line, since she said it of Kreinik, not of particular lines; **no cut** for any other
  brand's line until she gives one (Q-009) — her general "about 24 inches usually" was not put to
  her for those brands. **Where the cut lives is this item's schema call**, and it must not give a
  line a cut she did not (hard rule 5). _**Settled: on the line, `ThreadLine.cutLengthInches Int?`**,
  null until she gives one, so such a line reads unknown (D-49 ④)._ Lines without a length already read unknown, so this only bites a line she
  gives a length to later (F-16b). If the shape needs to know a cut for a line she has not
  described, stop and ask through `/stitch-fact` (Q-009 carries it). The figures F-16a's tests pin
  change on purpose: name each changed assertion in the PR as D-44's consequence, never as a
  loosened test (hard rule 2).
- **Traps:** ① **Whole cuts, as F-16a reads THR-006** — the session's arithmetic from THR-016,
  not Beth's words, for the tests: 8 m = 314.96 in → 13 cuts → **273**; 5 yd = 180 in → 7 cuts →
  **147**; Very Fine #4 Braid 11 m = 433.07 in → 28 cuts → **336**; Fine #8 Braid 10 m = 393.70 in →
  26 cuts → **312**; Blending Filament 50 m = 1968.50 in → 131 cuts → **1572**. ② Her figures are
  approximate — "I don't really measure", "3" lost is reasonable, if generous". Use them as given;
  no per-project cut setting, no extra precision. ③ The used-whole strand term (F-16a trap ④) is
  unchanged: one cut is one working strand. ④ Any mutation that moves a stats figure carries its
  `revalidateTag` test. ⑤ If a column is added **or saved needs are recomputed** (her ruling may
  make this a data-only migration), the migration is `BEGIN;` … `COMMIT;` (protocol §2), rehearsed
  on the throwaway Postgres against the reset `preview` copy, and every recomputed need is compared
  against `calculateSkeins` on the same inputs — that comparison goes in the PR. _F-16a's trap ⑩ was
  retired by D-45 (its migration does no skein maths), so if this item recomputes in SQL, the proof
  is built here for the first time._
- **Done-when:** Beth's saved-needs ruling recorded; then test-first: the calculator gives each line
  the usable inches in trap ① for the same inputs, a floss line at 24/21 and a Kreinik line at 15/12;
  no line takes a cut Beth did not give for it by default; saved needs follow
  her ruling; `skein-calculator.ts` cites THR-016; gate green; Beth has seen the preview (one DMC
  project's figures, before and after) and the Kreinik figures through the pinned tests — no Kreinik
  thread can exist on the preview before C-1b loads one or F-16b lets her add one, and the PR says
  so; stops at `built, awaiting review`; fresh
  `/review F-19`.

### R-1 R2 on preview deployments

- **Objective:** make Cloudflare R2 work on Vercel **preview** deployments, so a preview shows
  real images. This is not a nice-to-have: **"R2 not configured" blocked human verification in
  phases 26, 27 and 29**, the first surface D-07 redesigns is the most image-heavy in the app,
  and Beth's ruling D-13 made the preview link load-bearing — _previews that cannot show images
  break the process, not just a test._ Also quiets the build-time
  `R2_BUCKET_NAME not set, falling back to default` noise (ledger row 2026-08-16 ②).
- **Cited specs:** `docs/process/security-checklist.md` (credential handling — the whole point of
  the item is putting secrets somewhere new) · `src/lib/actions/upload-actions.ts` and
  `chart-file-actions.ts` for what is actually read at runtime.
- **Traps:** ① **Decide the bucket question with Beth first:** previews writing to the production
  bucket means preview sessions can create and delete Beth's real files. A separate preview
  bucket is the safe answer and the recommended one; it costs a bucket and a set of keys. This is
  a four-part-frame question (protocol §8), not an implementer's choice. ② Preview deploys build
  from PR branches — scope the credentials to the Preview environment only, never to Production
  and never committed. ③ `.env.local` is never committed and `$` in values needs escaping
  (protocol §1). ④ Verify by _looking at a real preview_, not by a green build: the failure mode
  this item exists to kill is invisible to the gate. ⑤ If a preview bucket is chosen, orphan
  cleanup there is nobody's job — say so in the ledger rather than discovering it later.
- **Bucket ruling (made 2026-08-17 at `/cleanup`, drift Ruled):** **read real, write scratch** —
  previews display the production bucket's images so design review is honest, but every write a
  preview makes (upload, delete) lands in a separate scratch bucket/prefix, never production.
  Trap ① is answered; build to this shape. Also in scope now: document the actual deployment
  topology (Neon branches, R2 buckets, Vercel environments) — the 2026-08-16 ledger row — in
  `docs/INTEGRATIONS.md` as part of this item.
- **Two passes, not one** (added 2026-08-17 after the first pass; rulings D-15/D-16 in `drift.md`):
  the item splits at the line no session can cross. **Pass 1 — the code** (done, PR #85): the
  read/write split, the required-and-lazy `R2_BUCKET_NAME`, the topology written down. **Pass 2 — the
  settings**: the Cloudflare scratch bucket, the Neon preview branch and the Vercel Preview variables
  are Beth's to create (D-16 — the keys stay with her), so pass 2 begins after her dashboard pass and
  ends with the preview demonstration. The exact settings list is in `notes.md` tagged R-1, including
  **the pre-merge check that Production has `R2_BUCKET_NAME` set** — without it, merging pass 1
  blanks every image on the live site.
- **Done-when, pass 1:** the read-real/write-scratch shape built and tested; no secret in the repo;
  the build-time R2 fallback warning gone or explained; deployment topology documented in
  `docs/INTEGRATIONS.md`; work log updated. **Done-when, pass 2:** preview deployments serve and
  accept R2 images, demonstrated on a real preview URL with a working image (state which PR and which
  image), with the preview's writes confirmed to land in scratch and the real bucket unchanged.

### R-2 A migration pipeline — **created by Beth's ruling D-24 (2026-10-24 `/cleanup`); gated (schema + migrations)**

- **Objective:** make a committed Prisma migration actually reach Neon. Today nothing applies one —
  `build` is `prisma generate && next build`, CI only generates, and every model since March arrived
  by an out-of-band `db push` (drift D-24 carries the evidence). Beth ruled **automatic on deploy**:
  record the database as it stands as a baseline, then have each deploy apply pending migrations.
- **Cited specs:** drift D-24 · `docs/INTEGRATIONS.md` (Neon: `DATABASE_URL` pooled for the app,
  `DIRECT_URL` direct for the CLI; the R-1 topology — previews have their own Neon branch) ·
  `prisma.config.ts` · protocol §2's definition of done (migration in the same PR). Prisma 7 —
  verify every `migrate` command and the baseline procedure in Context7 / `node_modules/`
  (hard rule 8), never from memory.
- **Traps:** ① **The baseline is the dangerous step.** The one existing migration
  (`20260328163529_…`) describes 4 of 18 models plus the `_ChartToGenre` join table; whether Neon's `_prisma_migrations` table even
  records it is unknown. Find out what the live database holds before writing anything, and baseline
  so that `migrate deploy` applies **nothing** to an already-current database — a baseline that
  tries to re-create existing tables fails the production build at best. ② **Previews must never
  migrate production.** Each environment migrates only its own database (preview → its Neon branch,
  production → main); prove which URL each environment's build reads. ③ No session on this machine
  has `.env.local`, so reaching Neon needs a credential from Beth's dashboard — ask her to show the
  screen before she copies anything (memory: dashboard screenshots), and never commit it. ④ This is
  a deploy-config change, and a failed migration now fails a deploy: say plainly what Beth would see
  if one ever did, and how it is recovered. ⑤ Schema drift: a `db push`-era database may differ from
  `schema.prisma` in small ways (`prisma migrate diff`); any difference found is a drift row, not a
  silent fix.
- **Done-when:** baseline recorded and shown to apply nothing to production; deploys apply pending
  migrations with previews scoped to their own branch; a trivial proving migration (or P9c's first)
  demonstrated reaching a preview database; `docs/INTEGRATIONS.md` and protocol §2 describe the real
  route; fresh `/review`. **Unblocks P9c.**

### R-3 A check that the migrations add up to the schema — **created by Beth's ruling D-39 (2026-10-25, during R-2); a gate addition, ruled**

- **Objective:** a pull request whose `prisma/schema.prisma` differs from what `prisma/migrations/`
  builds fails its checks. Since R-2, deploys apply migrations; a schema edit with no matching
  migration would pass every gate today, merge, and leave production's code querying a column the
  database does not have. The check is
  `prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --exit-code`
  (exit 0 = identical, 2 = different, 1 = error), which replays the migrations into a **shadow
  database** — so the check needs a throwaway Postgres wherever it runs.
- **Cited specs:** drift D-39 · `docs/INTEGRATIONS.md` (Deployment → Migrations; "Writing a migration"
  shows the shadow-database config) · `.claude/rules/quality-gates.md` and CLAUDE.md "Quality gates"
  (what the gate runs) · `.github/workflows/ci.yml` · Prisma 7 — verify `shadowDatabaseUrl` and the
  flags in `node_modules/` / `--help`, never memory (hard rule 8).
- **Traps:** ① **CI and pre-push run one invocation, `npm run gate`, by design (P14)** — and the
  pre-push hook runs on a machine with no database. Decide how the check fits that rule (e.g. a
  Postgres service container in CI plus a gate step that needs one) **without** quietly making CI
  and pre-push differ; if it cannot, that is a question for Beth, not an implementer's choice.
  ② `prisma.config.ts` is review-gated (D-38): a shadow URL added there makes this item gated —
  prefer a separate config passed with `--config`, or route the item to `/review`. ③ Prove it by
  breaking it: a throwaway commit that edits `schema.prisma` without a migration must fail the
  check, and main must pass. ④ Every doc that lists the gate's steps names the new one.
- **Done-when:** the check runs on every PR and fails on a schema/migration mismatch (demonstrated
  with a throwaway commit, then dropped) and passes on main; the gate's documentation (CLAUDE.md,
  `quality-gates.md`, `INTEGRATIONS.md` CI section) describes it; work log updated.

---

### M-1 Dependency maintenance — October 2026

- **Objective:** the first real run of the recurrence: `npm audit` plus a dependency review since
  P10 (2026-08-17, zero advisories). Patch what has advisories; review what has moved, especially
  the bleeding-edge stack (Next 16, the Auth.js **beta**, Prisma 7, Base UI) and the `overrides`
  block (ledger row 2026-08-17 — it must not outlive its reason).
- **Cited specs:** P10's brief above (the precedent) · `.claude/rules/bleeding-edge-libs.md` ·
  hard rule 8 — release notes / Context7 / `node_modules/`, never memory, for anything auth- or
  Next-adjacent.
- **Traps:** ① Versions stay exact-pinned; strip any `^`/`~` npm adds. ② Patch, don't modernise —
  a major bump is its own decision for Beth, logged, not taken. ③ A green gate does not prove login,
  upload and stats work: demonstrate them on the preview. ④ Upgrades touching `prisma` or
  `next-auth` reach gated cores' behaviour — say so in the PR and route to `/review` if any gated
  file changes.
- **Done-when:** advisories cleared or individually explained; gate green; preview demonstrated
  (login, upload, stats render); the work log's recurrence paragraph records this run and the next
  due date; the ledger's pinned-deps row closes (its condition was "the recurrence has run once").

### M-2 Zod 3 → 4 (created by M-1, Beth's ruling 2026-10-24)

- **Objective:** clear the last production advisory M-1 left: GHSA-mrhx-c7xc-m3w5, memory
  exhaustion while validating oversized constrained collections, fixed only in `zod` ≥ 4.6.6.
  Every 3.x is affected (3.24.4 installed; 3.25.76, the last 3.x, is too). Move the app to Zod 4
  and keep every boundary's behaviour, and every message Beth sees, the same.
- **Why it waited:** a major bump is Beth's decision (M-1 trap ②). She queued it as its own item
  right after F-7. **Exposure while it waits:** every collection-validating parse runs after
  `requireAuth()` (`chartFormSchema.genreIds`, which has no `.max()` — ledger row 2026-10-24 — and
  `batchSupplySchema`, capped at 500), and the one unauthenticated
  schema, `loginSchema`, holds no collection. So only a signed-in caller can reach it.
- **Cited specs:** `.claude/rules/form-patterns.md` (the `fields.ts` builders, `z.input` vs
  `z.infer`, `firstValidationMessage`) · `docs/STACK.md` (says "this is Zod **v3**", which goes stale)
  · hard rule 8: Zod 4's own migration guide via Context7 or `node_modules/zod`, never memory.
- **Traps:** ① Error messages and `ZodError` shape changed in v4 (`.errors` → `.issues`,
  `message` params → `error`, `.email()` and other string formats moved). Every test that asserts a
  validation message is the safety net, so **none may be loosened to get green** (hard rule 2).
  ② `src/lib/validations/auth.ts` is review-gated, so this item stops at `built, awaiting review`.
  ③ `z.input`/`z.output` semantics around `.default()` changed in v4. Check the action input types
  still accept what the forms send. ④ Exact-pin `zod`; check that `eslint-plugin-react-hooks` and
  `shadcn` still dedupe onto it.
- **Done-when:** `npm audit` reports no `zod` advisory anywhere in the tree; gate green; no validation-message test
  weakened; preview demonstrated (create and edit a chart, log a session, add a supply, a rejected
  input shows its message); `docs/STACK.md` updated; fresh `/review` (the auth schema is gated).
