# Cross-Stitch Tracker — Backlog

**What this is:** things that could be built but are not queued — **feature wishes** and **design
backlog**. Nothing here is a commitment and nothing here is a defect.

**Where things go instead:** defects and code-health warts → `docs/process/maintenance-ledger.md`
· contradictions and spec gaps → `docs/process/work-log/drift.md` · briefed, ordered work →
`docs/process/build-plan.md`. A backlog item leaves this file by becoming a build-plan item
through a `/plan-feature` session, or by Beth ruling it out at a `/cleanup`.

**How things arrive:** `/tweak` (Beth wants something different — logged in her own words), the
drift rule's third branch (an improvement idea, never applied mid-item — protocol §6), and
`/stage-review` (improvement ideas found during review go here, never applied mid-review).

**Seeded 2026-08-16** at workflow-overhaul step 2 from the `999.x` list that lived in CLAUDE.md
(git history, commit `2860057`) and from `docs/archive/planning/REQUIREMENTS.md`'s Future Requirements
section, which had already sorted most of them as `FEAT-F01`–`F16`. Old ids are kept in brackets
purely so a reader can trace a line back through the archive.

---

## Domain-fact-gated — these need Beth before they can be planned

**Two wishes could not be specified at all until Beth ruled on a cross-stitch fact** — one still
cannot. They are the project's two documented scars — the reason hard rule 5 and `/stitch-fact` exist — so they lead
this file rather than sitting in the list below. **The fact comes first, through `/stitch-fact`
into `docs/domain/`; the feature is planned second.** Guessing either constant is the banned move.

- **Per-brand skein length** _(old 999.13 / FEAT-F09)_ — **planned 2026-10-25 as item F-16, split into F-16a and F-16b (D-40); its
  brief in `docs/process/build-plan.md` is the spec now.** The skein calculator uses a **single
  hardcoded 8 m skein length for every brand**. Beth stated the lengths at that day's
  `/stitch-fact`: right for DMC and Anchor, wrong for Weeks Dye Works and Gentle Art (5 yd) and for
  Kreinik, whose length depends on the thread type (THR-007–THR-011). Every other brand's length is
  hers to enter (D-34). Touches `src/lib/utils/skein-calculator.ts` and `prisma/schema.prisma` —
  **two review-gated cores** — and needs R-2's migration pipeline.
- **Auto-infer overCount from fabric count** _(old 999.14 / FEAT-F10)_ — when a fabric is linked
  to a project, infer whether stitching is over 1 or over 2 from the fabric count, with Beth able
  to override. The old backlog wrote the thresholds as "≤25 → over 1, ≥28 → over 2", **which were
  invented, not sourced** — and 26 and 27 are unaccounted for either way. What the thresholds are,
  whether they are thresholds at all, and what should happen to an existing manual override are
  all Beth's practice. Touches the calculators — review-gated.

## Feature wishes

Ordered roughly by how often the old backlog note suggested Beth ran into them; the order carries
no commitment.

| wish                                                        | what it is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | old id              |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| **Thread and specialty-thread catalogues**                  | **Planned 2026-10-25 as Stage C — C-1 Kreinik (with the loader), C-2 Mill Hill beads, C-3 Anchor (D-42); the briefs in `docs/process/build-plan.md` are the spec now. Her hand-dyed brands are C-4, not yet briefed: "Hand-dyed brands later" — a second `/plan-feature` when she asks.** Beads joined the plan on her word: "and we should build in bead catalogues to the plan too since they're related." Pre-load other brands' catalogues the way DMC's ~500 colours are. Beth's words: "We wanted to bulk add these large thread/specialty thread catalogues, right?" — first Kreinik ("populating the database with the kreinik stock first"). The plan names Mill Hill beads, Kreinik and Anchor (`CROSS_STITCH_TRACKER_PLAN.md` §9) and leaves the data source open (§10 item 4); beads are in, on her word (D-42 ①). A Kreinik catalogue needs F-16a's thread lines to load into (D-40).                                                                                                                                                                                                                                                                                                                                                                     | —                   |
| **Catalogue swatches where the maker publishes none**       | **Beth ruled no stand-in swatch (D-42 ③, 2026-10-25):** a Kreinik, Mill Hill or Anchor colour shows its code and name with a "no published colour" mark. The two options she declined stay available as a later `/tweak`: an approximate colour read off Kreinik's own chart by a script (metallics would look dull), and the nearest DMC's swatch for a bead via the Mill Hill–DMC conversion chart. The Anchor dataset C-3 reads (`Kate-nc/cross-stitch`, ISC) also carries RGB it calls "screen approximations", left out under the same ruling — switching them on is the cheapest of the three.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | —                   |
| **Discontinued colours, marked — and DMC's**                | **Planned 2026-11-02 (D-51): C-1 adds the fields, C-1m the mark, C-1b Kreinik's, C-1d DMC's sixteen; the briefs in `docs/process/build-plan.md` are the spec now.** Beth's wish, at the 2026-10-29 `/stitch-fact`: "Load them, but we should find a way to visually identify them so I know they'll be hard to find and can find a substitute. By the way, we didn't load the DMC discontinued/hard to find threads and we should probably queue that at some point too."                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | —                   |
| **DMC's other discontinued threads**                        | **Queued 2026-11-02 as `/plan-feature DMC's other threads`, after C-1d and before C-2 (D-51 ④).** Inputs for that session: Sirithre's list (`https://sirithre.com/discontinued-dmc-hard-to-find-threads-and-their-replacements/`) names 38 discontinued variegated threads, 24 Variations and several Light Effects, some with Kreinik or Cosmo replacements; Studio Koekoek lists 60 variegated and Variations numbers with no replacements. None has a colour value. **Facts needed from Beth first:** whether she uses them, their lengths, and how she uses them. **A trap for the plan:** a second DMC line makes DMC a several-line brand, and `supply-actions.ts` refuses a hand-added thread in such a brand until F-16b.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | —                   |
| **A restored chart draft re-reads its threads' lines**      | A draft saved in the browser keeps each thread row's need and the line it was worked out from. If a thread's line changes between saving and restoring — F-16a's deploy (rows saved before it carry no line at all), or a thread moved to another brand in the catalogue — the restored need is the old line's figure, and it reaches the saved project as a calculated need. Rare and short-lived (a draft lives only until the chart is saved), and never a wrong figure for DMC, which is all production holds. Fix: on restore, look each thread up by its id and recompute the needs not typed by hand from the current line, unknown where the line is unknown. Raised by CodeRabbit at `/review F-16a` (2026-10-31), widening the pre-deploy case PR #150 already records. **Widened again by F-19** (CodeRabbit at `/review F-19`, 2026-11-01): a draft saved before F-19's deploy restores each thread row with `line: null` and the need worked out at the old 18-inch cut — up to about a skein high — until a stitch count is edited, so "never a wrong figure for DMC" no longer holds for a draft that straddles that deploy. PR #154's layer-1 dismissal ("reads unknown rather than wrong") was half right: the line reads unknown, the need does not. | —                   |
| **Estimated completion dates**                              | "at this pace, finish on <date>", computed from session averages and remaining stitches, shown on project detail and dashboard cards. The estimate engine already exists (`queries/stats/completion-estimates.ts`) — this is largely about putting it where Beth looks.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 999.7 / FEAT-F08    |
| **The thread line on the stats page**                       | C-1 shows a several-line brand's line (Kreinik Very Fine #4 Braid, Fine #8 Braid…) on the supply screens (moved there from F-16b by D-42); the stats page's thread insights (`src/lib/queries/stats/thread-insights.ts`) still name a thread by brand and colour code only. Left out because the stats queries are review-gated; a small gated item if Beth wants it once she has Kreinik colours logged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | —                   |
| **Duplicate chart detection**                               | warn before creating a chart that may already exist. At 500+ charts this is a real risk, and the warning has to be a nudge rather than a block — near-duplicate names are legitimate in a series.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | 999.0.4 / FEAT-F01  |
| **Quick-add missing supplies from project detail**          | create a supply inline, without navigating away and losing the page.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | 999.0.10 / FEAT-F02 |
| **Supply detail modal**                                     | read-only view of a supply with a "used in projects" list. Detail note at `docs/archive/planning/backlog/999.1-supply-detail-modal.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 999.1 / FEAT-F05    |
| **Bulk supply editor**                                      | edit many supplies at once instead of one at a time. Detail note at `docs/archive/planning/backlog/999.2-bulk-supply-editor.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 999.2 / FEAT-F06    |
| **Fabric type hierarchy**                                   | replace the flat fabric-type dropdown with a hierarchy. **Partly a domain question** — what the hierarchy's levels are is Beth's vocabulary, so this needs a `/stitch-fact` pass before planning. Detail note at `docs/archive/planning/backlog/999.3-fabric-type-hierarchy.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | 999.3 / FEAT-F07    |
| **Auto-status from kitting activity**                       | auto-move a project to "Kitting" when supplies start being added. **Also domain-gated**: whether Beth wants her status column moving without her is her call, and `/stitch-fact` records what "kitting" means before anything automates it. _2026-10-25: for **Kitted** she has ruled — she sets it herself (KIT-006); whether **Kitting** should move by itself is still hers to say._                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 999.10 / FEAT-F11   |
| **Stats from library data, not only from sessions**         | thread colours, designer completion, stitched genres and similar sections show nothing until sessions are logged, though the collection itself could populate them. Beth's framing: these should be available on a library basis. Probably the highest-value wish here — it makes the stats page useful on day one instead of after months of logging.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 999.67 / FEAT-F13   |
| **Project supplies as a separate tab**                      | move supplies off the chart detail page into `/charts/[id]/supplies`. Written 2026-04-10 when the page was shorter; **the design track will answer this on its own** at the chart-detail redesign, so it is here as an input rather than a feature to plan separately. Detail note at `docs/archive/planning/backlog/999.4-project-supplies-tab-layout.md`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | 999.4               |
| **Collapsible projects in shopping list**                   | collapsed as the default state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | 999.0.12 / FEAT-F03 |
| **SearchToAdd side-by-side layout**                         | desktop two-column grid while active, mobile overlay fallback. Design-track input as much as a feature.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 999.0.15 / FEAT-F04 |
| **Thread detail pages**                                     | `ThreadInsightList` items are not links because there is nowhere to link to — the wish is the destination page, not the link.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 999.43 / FEAT-F15   |
| **StatusGroup per-group deselect**                          | "Select all" is additive-only today; make it a toggle.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | 999.59 / FEAT-F14   |
| **Visible commit affordance on the supply table's add row** | Enter works, but a mouse-first user has nothing to click. Design-track input.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | 999.15              |

**Cross-reference:** old `FEAT-F12` (StorageLocation/StitchingApp multi-user hardening, 999.0.17)
is **not** in this list. Its access-control half — no ownership validation on writes — is a
security wart and lives in the maintenance ledger, where the A-1 audit will pick it up. Only the
multi-user _feature_ would be a wish, and this is a single-user app.

## Tweaks taken on the spot

A `/tweak` Beth chose to have built **now** is logged here in her own words and marked taken, so
the wish is on paper even though it never waited in the list above.

- **One count list everywhere** _(2026-10-24, D-29 / D-31 — taken now, `fix/one-count-list`)_:
  _"they should be the same everywhere. The same 10 as the fabric picker."_ Pattern Dive's size
  reference stopped at 28; it now reads the fabric picker's ten. On the closed row's quick look,
  first _"Keep 14, 18, 25 — but all three should always be over 1"_, then, on seeing over-1 sizes
  beside "stitched over 2": _"You're right that the always over 1 is weird when they're
  specifically marked over two"_ — so over-1 rows show 14, 18, 25 and over-2 rows 28, 32, 36.

## Design-track inputs

**Not wishes and not queued work** — these are the things a `/design-session` must have in front
of it when it reaches the relevant screen. Beth's ruling D-10 dissolved Phase 40 and the display
half of Phase 41 into this list, on the reasoning that **polishing UI that is about to be
redesigned is work done twice**: every item below sits on a surface the D-07 redesign order
reaches. Nothing was dropped.

**These move to `docs/design/screens.md` (the manifest **file** — not `docs/design/screens/`, the directory canon lands in)** when that manifest is scaffolded at overhaul step 8,
filed against the screen each belongs to. Until then this is their only home — do not let step 8
leave them behind.

**Whole-app, every date field:**

- **Empty date boxes in Safari look filled.** Safari on macOS draws today's date into an empty
  `<input type="date">`, so a blank Start/Finish/FFO Date reads as set and cannot visibly be
  cleared — the value really is empty and saves as no date (Beth confirmed, 2026-10-14). Every
  native date box in the app inherits it (chart form, session log), and any future date field will too. A session deciding date
  fields should cover: what an empty date looks like, and how a set date is taken back out. Beth
  deferred the fix here rather than patch it ahead of the redesign (D-23). _(from a 2026-10-14
  `/broken`)_

**Whole-app, any image-bearing screen** — no single redesign owns it:

- **How should images load?** P14 turned `@next/next/no-img-element` off (2026-08-20, Beth's
  ruling) because it asks for something this app cannot do: every image is a presigned R2 URL
  expiring in an hour, so `next/image`'s optimizer cannot cache or transform it, and the three
  components already on `next/image` all pass `unoptimized`. That silenced the warning, **not the
  question** — the app renders **16** raw `<img>` tags across the gallery, dashboard, chart tabs and
  the session modal (a 17th is a test's mock), with no shared component, no consistent placeholder or failure state, and no
  answer on sizing, `loading`/`decoding` defaults or layout-shift. The real shrinking happens at
  upload (`processAndStoreImage`, P15; P16 backfills the library), which is the right layer — what
  a design session owns is what the browser is asked to draw. _(from the 2026-08-16
  maintenance-ledger row, which flagged this as a design-track question, not a lint opinion)_

**Chart form + detail** — redesign #1 (D-07), design item DS-2 → build item D-2:

- **The cover's crop guide dims the whole page.** In focal-point edit mode the 4:3 guide dims
  everything outside it with a `9999px` box-shadow and no clipping ancestor, so the title, buttons
  and header darken too, not just the picture. What the edit mode should look like is a design call
  — Beth handed it here at the 2026-10-24 `/cleanup` (ledger row 2026-10-14 ①). _(from the ledger)_

- The supply stitch-total hint is visible only in Details mode — nothing warns, while actually
  working in supplies, that the stitch count is missing or stale. Was build item **F-3**;
  rerouted here by Beth at the 2026-08-17 `/cleanup` (fixing placement on a screen about to be
  redesigned is work done twice). The redesign owns where the hint lives; smallest honest
  surface, not a new layout region. _(old 999.73, FIX-02)_

- Chart form has an unexplained gap above the breadcrumb/SummaryBar in supply mode. Not a Phase
  27 regression — the Activity component predates it. _(old 999.74, POLISH-05)_
- `InlineCreateDialog` labels are generic across supply types; they should contextualize per type
  ("Colour Name" for beads, "Product Name" for specialty) and say what is optional. _(999.17,
  POLISH-05)_
- Focal-point action bar overlaps the hero image in edit mode, making the bottom ~25% of the
  image unreachable for focal-point placement. Needs the controls moved off the image or floated.
  _(999.20, POLISH-03)_
- Series name should appear under pattern details on `/charts/[id]`. _(999.87, SERIES-02)_
- Cover image preview aspect ratio — `object-contain` or a dynamic ratio instead of the current
  crop. _(999.6, FEAT-F16)_
- The supply stitch-total hint is invisible outside Details mode — **this one also exists as
  build item F-3**, which is a live overlap Beth rules on at the Stage F `/cleanup`: fix it small
  now, or fold it into this redesign. Recorded in both places on purpose so neither loses it.
  _(999.73, FIX-02)_

**Browse + gallery** — redesign #2, DS-3 → D-3:

- **`/charts` loads everything at once.** `findMany` with no `take`/`skip`, and the page eagerly
  loads all five tab datasets every render (≈33 queries at today's volume; junction rows ≈30×
  chart count). The product is specified for 500+ charts, so page-by-page loading is designed into
  this screen rather than retrofitted — Beth's ruling at the 2026-10-24 `/cleanup` (ledger row
  2026-08-16, pagination). P9b's `/sessions` pattern is the one to reuse. _(from the ledger)_

- Shopping-for bar pills should be squared-off chips with borders in a contained card-like bar,
  matching the mockup, instead of full-round pills. _(999.12, POLISH-02)_
- Series name on gallery and project cards. _(999.88, SERIES-02)_

**Dashboard + stats** — redesign #3, DS-4 → D-4:

- What's Next cards should use gallery-card presentation matching the Browse tab. _(999.8,
  POLISH-02)_
- The "Kitting" label is misleading at 0% progress when no supplies are tracked — needs a
  different label or none. **Half domain question**: what Beth calls that state is hers to say.
  _(999.9, POLISH-02)_
- `BucketProject` cards use `object-cover` but never apply focal-point styling, so the focal
  point Beth set is ignored on the dashboard. Needs `focalPointX/Y` threaded through the type,
  the query and `bucket-project-row.tsx`. _(999.18, POLISH-03)_
- Centralize the 7-status colour palette as CSS custom properties — raw Tailwind scales are
  scattered across `gallery-card`, `bucket-project-row`, `whats-next-tab`, `status-badge` and
  `fabric-requirements-tab` (the last named by F-5's layer-1 review, 2026-08-18: the tab is
  emerald/amber/stone throughout, and F-5's new qualifier card matched its neighbours rather than
  standing alone in semantic tokens).
  **This is D-1's territory, not a separate job**: the token swap is where it gets fixed, and the
  no-hardcoded-colour grep joining the gate is what stops it growing back. _(999.66)_

**Supplies + shopping** — redesign #4, DS-5 → D-5:

- **The discontinued mark (C-1m, D-51) was never designed.** It is an outline badge reading
  "Discontinued" and a muted note under the colour's name, chosen by Beth from a text mock, and it
  sits beside C-1's empty swatch and the thread's line in the label. DS-5 should settle how the
  three read together on a row.

- **The shopping list reads every junction row.** `getShoppingCartData` loads every
  thread/bead/specialty row of every unfinished project with its supply and brand joined — the
  only unbounded read whose rows are the point. Designed into the D-5 shopping screen, not
  retrofitted — Beth's ruling at the 2026-10-24 `/cleanup` (ledger row 2026-08-20). _(from the
  ledger)_

- Supplies page flashes a wrong view on first load — likely SSR cookie or middleware. _(999.5,
  POLISH-05)_

**Reference data (fabric, designers, series, storage)** — redesign #5, DS-6 → D-6:

- Series detail page `/series/[id]` should use card-style rows rather than the current list.
  _(999.86, SERIES-02)_
- **A series' designer can only ever be set while adding a chart.** The "Add Series" button on
  the Series page creates the series with no designer and offers no way to pick one, and editing
  a series afterwards keeps whatever designer it already had. The only path that sets one is the
  inline "Add New Series" box inside the chart form, which copies the chart's designer. So a
  series card reads "by <designer>" only if it happened to be born that way. _(Noticed during
  F-1, 2026-08-18 — F-1's scope was the wrong name, not the missing form field.)_
- Pattern Dive Series tab should show chart cover-image previews per series, grid or carousel.
  _(999.89, SERIES-03)_

## Deferred hardening

Not wishes, not warts — hardening Beth has explicitly deferred, recorded so it is findable.

- **A safety net for deleted charts' files** _(deferred at W-7, 2026-12-04, D-60)_: deleting a
  chart removes its covers, files and session photos from R2 on purpose (P8), and no Neon restore
  brings an object back, so a chart restored from a snapshot comes back with its rows but without
  its pictures and PDFs. Beth keeps her own copies of the chart PDFs "mostly elsewhere", so it
  waits. The options when it is wanted: a "recently deleted" period before objects are removed, or
  a regular copy of the bucket. R2 shows no versioning, and a bucket lock would make the app's own
  deletes fail (`ObjectLockedByBucketPolicy`), so neither is a setting alone.
- **Nonce-based CSP `script-src`** _(deferred at the 2026-08-17 `/cleanup`)_: the real fix for
  `'unsafe-inline'` needs per-request CSP in middleware **and** forces dynamic rendering
  app-wide (A-1 report §4). The cheap wins (dropping `'unsafe-eval'` in production,
  `frame-ancestors`/`base-uri`/`form-action`/`object-src`) land via build item P11; this
  remainder waits until the trade is worth it.
- **Refusing an edit to a migration that has already run** _(found 2026-11-02, R-3's layer-1 review;
  not yet put to Beth)_: `check:migrations` replays from empty, so a column added to an existing
  migration file passes it, and production never reruns that file. The fresh `/review` that any
  change to `prisma/migrations/` needs is the only thing that catches this today. A check comparing
  `migration.sql` files with `main` would catch it mechanically, but it is a new gate step, so it
  needs her ruling, and it must allow a comment edit (`/review R-2` made one, harmlessly).
- **Proving `check:migrations` can still fail** _(found 2026-11-02, R-3's layer-1 review)_: the
  failure path was demonstrated once, on PRs #158 and #159. Its tests stub Prisma, so if an upgrade
  changed what `migrate diff --exit-code` returns, the check could pass everything with every test
  green. An upgrade session can re-run the demonstration by hand; a control inside the runner
  (`--from-empty --to-schema … --exit-code` must exit 2) would make it permanent for about a second
  per gate.

## Process wishes

Improvements to how sessions run — nothing contradicts, it could just be better.

- **One home per rule** _(noticed 2026-10-24, D-27)_: several rules are stated in three to five
  places — branch-first and nothing-merges-red (CLAUDE.md, session-protocol §1, `git-workflow.md`,
  `quality-gates.md`), the gate sequence word-for-word in CLAUDE.md and `quality-gates.md`, TDD,
  warts-to-the-ledger, the context budget. Every copy costs context each session and the copies can
  drift apart. A tidy-up would keep each rule in one home and point to it from the others. It
  touches CLAUDE.md and the always-loaded rule files, so it is Beth's to schedule.
- **Writing a migration without OrbStack** _(noticed 2026-11-02, R-3)_: `prisma migrate dev
--create-only` needs a throwaway Postgres, and every migration session starts OrbStack, runs a
  container and stops it again (`docs/INTEGRATIONS.md`, Writing a migration). R-3's
  `check:migrations` showed `@prisma/dev`'s embedded Postgres replays all of this project's
  migrations in about two seconds with no Docker. A small helper on the same footing could replace
  the routine case. Rehearsing against a copy of real data would still want a real Postgres.
- **Seeing a production migration run without a screenshot** _(noticed 2026-10-25, the `/review R-2`
  session; raised by its layer-1 review)_: since R-2, every merge that carries a migration runs it on
  production inside the Vercel build, and the build log is the only place that shows what happened.
  No session can read that log or production's database (D-16, D-37), so today the proof is a
  screenshot from Beth after each such merge — R-2's is the first, and F-16a, P9c and every schema
  change after them will ask the same. Two ways to stop asking, both Beth's to weigh: a read-only
  Vercel token scoped to logs, kept the way the preview key is (D-37), or a line the runner leaves
  where a signed-in page can show it. Until she rules, the ask stays a step in the reviewing
  session, recorded in the work log — not a rule written into protocol by a reviewer.
