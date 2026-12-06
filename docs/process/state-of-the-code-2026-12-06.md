# State of the Code — 2026-12-06

**What this is:** the A-2a review (build-plan Stage W; Beth's rulings D-56 and D-77): the August
audit's method (`state-of-the-code-2026-08-17.md`, item A-1) applied to **what has changed since
A-1 merged** (`5484ea5d`, 2026-08-17). That is 102 merges, about 10,700 added lines of app code in
191 files (`src/` and `prisma/`, tests apart) and 18,800 of tests in 157.

**How it ran:** ten parallel read-only sweeps (Opus lane), one per dimension: access control and
the login · inputs, integrity and the storage paths · silent failures · queries and cache · the
schema, migrations and the catalogue loader · domain constants and calculations · behaviour bugs
in the changed screens · test honesty, in three parts (server actions, the rest of the library,
screens). The main session (Fable lane) ran the mechanical checks, read the live site's headers,
and **read each proposed item at its file and line before it landed here**, except the
sub-findings marked otherwise (§7 has the count). **Zero application code changed.**

**Where findings live (one home each):**

- **Proposed items** (§3): the list `/cleanup` triages with Beth. They are numbered `A2-1` to
  `A2-9` so they cannot be mistaken for August's P items; `/cleanup` gives the adopted ones their
  real ids.
- **New maintenance-ledger rows** (21, dated 2026-12-06, "A-2a") and one annotation on the
  2026-08-19 `fileKeys` row, in `docs/process/maintenance-ledger.md`.
- **Three open drift rows**, parked for `/cleanup`, in `docs/process/work-log/drift.md`: the
  calculator's fallback settings, width × height stored as the count, and the three different
  "per day" averages.
- **Report-only notes** (§4): context that needs no tracking of its own.
- **A-2b adds a "Measurements" section here** (knip, jscpd, Stryker), so one `/cleanup` reads one
  document. §5 lists what this review tripped over for A-2b to confirm by measurement.

---

## 1. Summary for Beth

The code written since August is in good shape where it matters most. Every one of the 104 server
actions still checks who you are before it touches anything. Every change that can move a figure
on the stats page still refreshes it, and each has its own test. The migrations that now run on
every deploy were read line by line and none can lose data. The skein and fabric figures each trace
to a recorded fact. Most are facts you gave; four are still waiting for your word (how many strands
a skein splits into, the skein formula with its 20% waste, how the app decides over-count, and the
6-inch fabric margin), each already in `/stitch-fact`'s queue. And the security headers the August
audit could not check are in place on the live site.

The review still found real problems. Five matter most:

1. **A file you attach while editing a chart is lost.** The edit screen shows the "Digital Working
   Copies" box. A file dropped there uploads, appears in the list, and the save says it worked. It
   is never attached to the chart, and the upload is left in storage with nothing pointing at it.
   Attaching a file while _creating_ a chart, or from the chart's own page, works. **This may be
   how Cat In Alps and Censored Eggplant came to have no file**: that is a lead for the `/broken`
   session already queued, not a conclusion.
2. **"Create & Add" on a project's Supplies tab adds the supply, then loses your stitch count.**
   The new colour is added to the project at once, with 0 stitches and a need of 1. The row then
   asks for the stitch count, and when you press Enter it answers "already linked to this project"
   and throws the number away. A second fault sits beside it: adding a second thread with no code
   fails every time with "Try again", which can never work.
3. **A session logged today reads "Yesterday" from about 5 p.m.** The dashboard's
   currently-stitching card counts in the wrong clock. It is the one place the August date fix
   missed.
4. **Correcting a catalogue colour's code brings the wrong one back.** If you fix a code in the
   app (DMC 868, which never existed, to 967, say), the next deploy re-adds the original as a
   second row. This needs a decision before the Kreinik, Mill Hill and Anchor catalogues load
   through the same door.
5. **One safety check on migrations is weaker than its description.** A preview build is stopped
   from touching the live database only if its two connection settings disagree with each other.
   If both were ever set to the live database by mistake (the restore instructions have you
   re-enter them), every preview would run its unreviewed changes there. Nothing is wrong today;
   the lock should not depend on that.

Beyond those five: the tests are honest overall, but a second round of repairs is worth doing (some
tests would pass even with the code they guard deleted, and saving an edited chart is barely tested,
which is why problem 1 was never caught). There are three questions only you can answer, parked for
`/cleanup`, and a batch of small visible fixes.

Nothing here is an emergency, and the login and the inner checks hold. **One ordinary action can
lose data you already have:** deleting a colour from the supply catalogue also removes it from
every project that used it, stitch counts and needs included, and the dialog does not say so (it
sits with problem 4, A2-4). Problems 1 and 2 are the ones you would meet in ordinary use.

---

## 2. Mechanical runs

**`npm audit`** (Node 26.14.0): 10 advisories (2 critical, 3 high, 5 moderate), the same ten as
M-5 recorded this morning. Production graph: 3 high, all one chain (`prisma` → `@prisma/config` →
`effect`), reached only through the Prisma command line. The two criticals are in the test tool
(`vitest`, `tinypool`) and never ship. **All ten are already queued:** M-3 (Vitest 3 → 4) and M-6.
Nothing new.

**Lint:** nothing to report. The gate has refused any warning since P14 (August), and main is green.
August's 55 warnings are gone.

**The live site's response headers** (one plain request each to `/login` and `/`, no sign-in;
A-1 §7 could not do this). Present: the Content-Security-Policy exactly as
`src/lib/security-headers.ts` builds it for production (no `'unsafe-eval'`; `frame-ancestors
'none'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`), `Strict-Transport-Security:
max-age=63072000; includeSubDomains; preload` (Vercel's own; the app does not set it),
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy:
strict-origin-when-cross-origin`, `X-Robots-Tag: noindex`. A signed-out request to `/` is sent to
`/login` (307). **Absent:** `Permissions-Policy`. **Noted:** `X-Powered-By: Next.js` on the
redirect, and `Access-Control-Allow-Origin: *` on the prerendered login page (Vercel's default for
a static page; it carries nothing private). → ledger row (security headers).

`docs/CONCERNS.md`'s section on the Content-Security-Policy still described August's policy
(`'unsafe-eval'` in production, a TODO in the file). It is corrected in this PR as descriptive
staleness.

---

## 3. Proposed items — for `/cleanup` triage

Ordered by this review's judgment of severity; the order is Beth's. "Gated" means the fix touches
a path on `.claude/hooks/review-gated-paths.txt`, so it merges only from a fresh `/review`.

### A2-1 · A file attached while editing a chart is never recorded — **medium-high**

`chart-merged-form.tsx:658-663` renders `<ChartFileUpload>` in both modes; nothing guards it with
`isEdit`. In edit mode the file uploads to storage under `files/unsaved/` and travels to
`updateChart` as `chart.fileKeys` (`use-chart-form.ts:222`, sent on both paths). `updateChart`
(`chart-actions.ts:322-461`) never reads `fileKeys`: only `createChartAndProject` writes `ChartFile`
rows (`:82`). The save reports success. The code predates A-1 (2026-05-16); no ledger row, drift row
or brief mentions it.

Two ways to fix it, and the choice is a product one: take the box off the edit screen (the chart's
own page already adds files through `addChartFile`, which verifies them), or make the edit save
record them through that same verified path (then gated: `chart-file-actions.ts`). The first is
smaller and cannot collide with F-11.

**Why nothing caught it:** saving an edited chart is effectively untested. The only `updateChart`
assertion in any screen test (`use-chart-form.test.tsx:539-557`) checks that the calculator fields
are absent; the chart id, the redirect to the chart's page and the failure message are never
asserted, and every `mockPush` assertion in `chart-merged-form.test.tsx` is the create path's
`"/charts"`. The repair belongs in this item, test first.

Same screen, same item: a working copy removed while another is still uploading comes back
(`chart-file-upload.tsx:142-201`, the batch keeps the list it started with), and a failed upload
stays listed with no way to dismiss it. _(These two are from the sweep, not re-read.)_

**For the queued `/broken` (two charts with no file):** check first whether those two charts were
given their files on the edit screen. If so, the objects may still sit under `files/unsaved/`.

### A2-2 · The supply quick-add on a project's Supplies tab — **medium**

Three faults in one flow:

- **Create & Add, then "already linked".** The adapter's `createSupply` calls
  `createAndAddThread` / `Bead` / `Specialty`, which create the supply **and** link it to the
  project (`stitchCount: 0, quantityRequired: 1`). `handleCreateSupply` then calls
  `selectItem(created)` (`use-supply-table.ts:228-234`), so the add row shows the new colour and
  waits for a stitch count. Enter runs `adapter.addThread`, the unique key fires, and the toast
  says "This thread is already linked to this project" (`supply-actions.ts:541`, `:579`, `:617`).
  The typed figure is lost. The new-chart flow uses the catalogue-only `createThread` and is not
  affected.
- **The reason is thrown away.** Both adapters turn a refusal into `throw new Error(result.error)`
  and the catch shows a fixed "Couldn't create supply. Try again." A blank code is stored as
  `"CUSTOM"`; `Thread` is unique on line and code; and `createAndAddThread` is the one create in
  the file with no duplicate-key branch. So the second code-less quick-add fails on every retry.
- **The tests cannot see either.** The three "creates … and links to project in a transaction"
  tests (`supply-actions.test.ts:1279`, `:1375`, `:1545`) assert only that `$transaction` was
  called; the link row is never inspected. This is the pattern A-1's P12 repaired in the session
  tests.

Ungated; UI-touching, so a preview before merge.

### A2-3 · A preview build would migrate production if both its settings named it — **medium, gated**

`readDeployTarget` (`src/lib/utils/migration-baseline.ts:36-75`) refuses only when `DIRECT_URL`
and `DATABASE_URL` name different databases. `VERCEL_ENV` is printed (`prisma/migrate-deploy.ts:68`)
and never checked. With both Preview variables set to production's strings, every pull request's
preview build would run its **unreviewed** migrations and the catalogue loader against production,
and the preview app, the click-through test included, would read and write live data.

`docs/INTEGRATIONS.md:381-384` claims more than the code does ("a variable saved for the wrong
environment … stops the build instead"): true for one wrong variable, not for two. The test titled
"a preview pointed at production" has the same blind spot. The restore runbook's step 5 is where
the two strings get re-entered by hand.

Fix shape: refuse when `VERCEL_ENV` is not `production` and the endpoint is production's, which
`INTEGRATIONS.md` already names. This is the seam between R-2's runner and W-7's restore drill;
each was reviewed alone.

### A2-4 · The catalogue loader and Beth's own corrections — **medium; decide before C-1b**

The loader decides "missing" by the exact pair of line and code, and inserts with
`createMany … skipDuplicates` (`prisma/catalogues/load-catalogues.ts:160`). `updateThread`
(`supply-actions.ts:152-178`) lets Beth change a colour's code, or its brand, which moves its line.
After either edit the fixture's key is free again, and the next deploy inserts the original beside
her corrected row. The ledger's known DMC faults (868 and 967, row 2026-11-02) invite exactly this
repair, and `prisma/fixtures/README.md:53` tells the reader a fix is "Beth's own edit in the app".
D-54 ruled on deleting a catalogue colour, not on editing one.

For C-1b, C-2 and C-3 the same exact match means a colour Beth entered by hand with a near-identical
code (case, leading zeros, inner spaces) becomes a second row, silently: the only sign is the
"n added" count, which their briefs read as success.

Needs Beth's decision on what a correction should mean (fix the fixture in the same breath; make
the code uneditable on a catalogue row; have the loader remember what it loaded). The loader is
gated.

Beside it, two delete dialogs that say the wrong thing (ungated; could ride with this item or
A2-9): deleting a catalogue thread removes every project line that used it
(`ProjectThread.thread` cascades, `schema.prisma:276`) while the dialog says only "from your
supply catalog", and since D-54 the colour returns at the next deploy while the project lines do
not; and the brand dialog promises "N supply item(s) from this brand will also be deleted"
(`designers/delete-confirmation-dialog.tsx:55`) where the database refuses the delete
(`schema.prisma:215`, `:238`, `:257`) and the toast says only "Failed to delete brand".

### A2-5 · A session logged today reads "Yesterday" by evening — **medium, small**

`currently-stitching-card.tsx:22-29`: `formatDaysAgo` subtracts a session's calendar date, stored
as midnight UTC, from `Date.now()`. In Edmonton a session dated today is 24 hours old at 5 p.m. in
winter (6 p.m. in summer), so the card says "Yesterday", and every later bucket is shifted the same
way. This is P4's calendar-date rule missed in one file, unchanged since before A-1. Ungated; one
function and its test, with the expected values written by hand at an evening hour.

### A2-6 · The session dialog tells the wrong story — **low-medium**

One screen, `sessions/log-session-modal.tsx`:

- Both failure branches ignore the server's reason and print "Check that stitch count is a positive
  number and a project is selected" (`:257-259`, `:276-278`). Editing a session from `/sessions`
  and choosing another project is refused by the server ("Changing the project for an existing
  session is not supported", `session-actions.ts:196`), and Beth is told to check two things that
  are already right. A future date is relabelled the same way.
- The edit branch never clears the photo preview (`:111-122`), so after logging a photo, the next
  session opened shows that photo as its own. It saves correctly. The object URLs are never
  released.
- A session of a finished or unstarted project, edited from `/sessions`, shows "Select a
  project..." though the project is set (`:138-141`). _(From the sweep.)_
- **The dialog has no failure test at all**: zero refused or rejected mocks in its test file, and
  the hours-and-minutes arithmetic is never asserted on a create.

Ungated; UI-touching.

### A2-7 · Anyone who knows the address can hold the login shut — **low-medium, gated; a decision**

The rate limiter's only key is the submitted email (`rate-limit.ts:58-75`, `auth.ts:62`). Five
wrong passwords for Beth's address every 30 seconds keep her correct password refused, for as long
as the sender keeps going, on whichever server instance both land on. `docs/CONCERNS.md` describes
the limiter's other weakness (it does not bound guessing across instances); this direction is not
recorded for her address, only for the test address (W-6b). F-9's ledger row (login timing) is the
related weakness.

It is a trade, not a bug: keying on the sender as well lets Beth through but gives a guesser more
tries. Natural home: F-9, which already opens the gated auth files.

### A2-8 · Test-honesty repairs, round two — **medium; two halves**

The suite's structure is clean (§6). These are the places a test would stay green with its code
deleted. **Renaming or removing a test needs Beth's word and the trailer** (hard rule 2, D-71); a
test strengthened under its own title needs neither.

**(a) Server actions and the library:**

- Five settings-validation tests cannot fail (`chart-actions-settings.test.ts:45-73`): each asserts
  only "not success" with no project mocked, so "Project not found" would satisfy them with the
  validation deleted. The schema they claim to pin (`updateProjectSettingsSchema`: strands 1–6,
  over 1 or 2, waste 0–50) is tested nowhere else.
- `updateChart`'s validation test passes on "Chart not found" and never reaches validation
  (`chart-actions-errors.test.ts:88-94`), and `updateChart` is the only export of its file with no
  signed-out test. Two create tests accept any failure, including a crash.
- Two gated stats queries never have their filters checked: `completion-estimates.test.ts` and
  `fastest-completions.test.ts` assert no query arguments, and call only the all-years scope. The
  status filter, the owner check (`completion-estimates.ts:113`) and the year filter could each be
  dropped with every test green. **Gated** (the stats folder).
- Smaller: the oversized-email test in `auth.test.ts:120-127` cannot fail for its stated reason;
  one skein test compares the calculator to itself (`skein-calculator.test.ts:317-323`, against
  D-65); five reads never assert their owner filter; the server-side "stitch count or dimensions"
  rule (`validations/chart.ts:64`) has no test; nothing tests that `next.config.ts` applies the
  security headers; four titles describe a path their test does not take.
- One cause behind several: `vitest.config.ts` sets no mock reset, and `vi.clearAllMocks()` keeps a
  mock's programmed answer, so one test's setup can answer the next. One real leak was found
  (`chart-file-actions.test.ts:124`).

**(b) Screens, weighed against the redesign.** Of 26 interactive components with a save, 14 have
any failure test and none asserts that the dialog stays open with Beth's typing kept; deleting from
a detail page is never exercised; three `supplies-tab` tests are titled for settings they cannot
see; the picker's open-and-close behaviour is mocked away. The design track will rebuild every
screen, so the recommendation is: repair now only what guards behaviour Beth relies on daily
(A2-1's edit save, A2-6's session dialog, the cover upload flow), and make "failure path tested,
dialog stays open" a done-when of each D-item. §4 has the redesign's test bill.

### A2-9 · Small visible fixes, second batch — **low; UI-touching**

Each confirmed by reading unless marked:

- **The fabric form forgets what Beth typed when she adds a brand from inside it**
  (`fabric-form-modal.tsx:99-131`: the reset effect re-runs when the brand list changes, and picks
  the first brand, not the new one). _Likely: the mechanism is standard, not run in a browser._
- **A new bead or specialty item can save under a thread brand** without Beth choosing one
  (`supply-form-modal.tsx:118` defaults to the first brand of any type while the picker shows
  "Select brand…"). The client-side door into ledger row 2026-10-31.
- **The fabric tab's "Assigned" mark goes stale** and its toast hides the server's reason
  (`fabric-requirements-tab.tsx:168-181`). _(From the sweep.)_
- **"Save Draft" says "Saved!" when nothing was saved** (storage full or unavailable;
  `chart-merged-form.tsx:383-392`). _(From the sweep.)_
- **Deleting a chart file during a database blip leaves a dead dialog**: `deleteChartFile` has no
  `try`, and the dialog's catch only logs (`chart-file-actions.ts:133-159`, gated).
- **The focal-point click is measured across the banner, not the picture**, for covers narrower
  than the banner. _Likely, reasoned from the CSS; needs a look in Safari._
- **Escape may still save in a number cell in Safari.** _Unsure; a ten-second check by hand._

---

## 4. Report-only notes

- **The redesign's test bill.** Screen tests hold 172 assertions on class names, 13 of them on raw
  colour scales the D-1 token swap will rename (`fabric-requirements-tab.test.tsx:235-265`,
  `gallery/cover-placeholder.test.tsx`). Worst files: the two `editable-number` tests (15 and 13),
  `cover-placeholder` (12), `cover-image-upload.test.tsx` (11: all nine of its tests are layout
  pins and its upload flow is untested), `gallery-card` (7). One domain behaviour is pinned _only_
  by a class name: "an unknown need never reads as fulfilled" (THR-011) is
  `not.toContain("bg-selected")` in `quantity-control.test.tsx:141-145`, which goes silently
  vacuous when that class is renamed. Only 6 class assertions were added since August; the debt is
  older. For DS-1 and D-1 to carry.
- **Seven expected values are computed with the calculator itself** (D-65), all written before
  D-65: `chart-merged-form.test.tsx:807`, `supplies-tab.test.tsx:475,509`,
  `creation-flow-adapter.test.ts:222`, `server-action-adapter.test.ts:516`,
  `supply-table.test.tsx:627`, `use-supply-table.test.ts:190`. Each still catches wrong settings
  being passed, not a wrong figure.
- **The shared test double hands the outer database client in as the transaction**
  (`src/__tests__/mocks/factories.ts:863-867`), so a write made outside the transaction by mistake
  passes; and every fixture record and every mocked session is the same user, so an owner bug shows
  only where a test asserts the query's filter. Opt-in stricter doubles exist and are used in 5 of
  50 files. A design limit to know, not a defect to fix in one go.
- **Statistical choices, not craft facts:** a project too slow to project prints a finish year
  around 3026 (`MAX_PROJECTION_DAYS`), and an estimate needs three sessions (`MIN_SESSIONS`).
  Neither has a recorded source; neither is a domain constant.
- **What the preview test login grants** (already told to Beth, D-72 and D-74): the same account as
  hers, on the preview copy of the data. The only routes by which it could reach live data are a
  Vercel custom environment holding its secret beside real credentials, or Preview variables pulled
  into a local file. Neither exists.
- **Vercel's Instant Rollback serves old code against the new schema.** The rule "every migration
  is safe for the code it replaces" covers a normal deploy, not a rollback past a non-additive
  migration. Not examined further; worth one line in the restore notes when M-D1 runs.

---

## 5. Noted for A-2b to confirm by measurement

This review did not hunt for duplication or dead code. What the sweeps tripped over:

- **Dead:** `getAvailableYears` (exported, called only by the stats barrel; also one of P9c's four
  scans) · `createMockRouter` in the shared mocks (no users; 34 test files hand-roll the router
  mock) · the `hasKnownNeed` filters at `use-chart-form.ts:293-306`, unreachable after the guard
  above them · `LocalStateAdapter` (already in the ledger, 2026-11-01).
- **Copied:** the Popover and Command mock block, verbatim in `chart-merged-form.test.tsx` and
  `searchable-select.test.tsx` · four copies of "width × height when there is no count"
  (`chart-actions.ts:33-38` and `:345-349`, `chart-merged-form.tsx:285-290`,
  `size-category.ts:19-28`).
- **Stryker predictions, to compare against the run.** Fabric calculator, expected to survive:
  `>=` → `>` at `fabric-calculator.ts:64` and `:65`, and `&&` → `||` across them (only one test
  reaches the rotated branch, and neither of its comparisons is exact). Skein calculator, expected
  to survive: `:39` `<=` → `<` and `:68` `stitchCount <= 0` → `< 0` (both leave the answer the
  same), and the `strandCount <= 0` clause at `:68` (negative strands are never tested). Everything
  else is expected to be caught. _(The sweep's predictions; the main session read the code, not the
  test coverage behind them.)_

---

## 6. What was checked and found sound

So the next session does not re-audit it:

- **Access control.** 104 of 104 exported functions in `src/lib/actions/` call `requireAuth()` as
  their first statement (a syntax-tree script, not a sample; the two public exports are the login
  and logout actions). No fallback user id anywhere. Every read and write of an owned row in the 20
  action files changed since A-1 is scoped by user or by a verified parent. The outer fence admits
  only `/login` without a session, and its matcher excludes only the auth route and static assets.
- **The login.** The preview test login accepts only on `VERCEL_ENV === "preview"` exactly, with
  its own hash present and whole, and each refusal is pinned by a test that runs the real code
  against real bcrypt. A test-login cookie is ended anywhere else. No open redirect. Cookies are
  Auth.js's defaults: `httpOnly`, `SameSite=Lax`, secure, host-only.
- **Secrets and the browser.** None of the 146 client files imports a server-only module; no
  `process.env` in pages or components; no secret in the diff since A-1; no action returns a raw
  error message.
- **Inputs.** Every changed action with object input parses with a schema first; text is trimmed
  before the length check; no raw SQL; one `dangerouslySetInnerHTML`, fed only by static config; no
  `userId` from the client; no mass assignment.
- **Storage.** Keys are built on the server and cannot traverse; size and type are checked against
  the stored bytes, not the client's claim, **on every path but two**: files attached while
  creating a chart keep the client's own type and size (F-11's brief), and a session's photo key is
  unchecked (ledger, 2026-12-06 and the 2026-08-19 `fileKeys` row). Uploads' links last 10 minutes
  and downloads' an hour, each for one key; on every ordinary path the row goes before the object.
- **Integrity.** Every multi-write mutation read is inside a transaction, and none holds a storage
  call.
- **Stats cache.** 59 actions write; 25 can move a stats figure and all 25 refresh the cache on
  every success path, never on a refusal; 18 more refresh as a precaution. All 43 have a test
  naming the mutation with the `{ expire: 0 }` argument, and each of the 8 test files has a
  negative. All 18 cached reads are keyed, tagged and timed by the named constants. The form used
  still expires at once in Next 16.4.6 (source read).
- **Queries.** No N+1 anywhere; link signing is still de-duplicated and parallel; the kitting
  figures use the database's own grouping.
- **Deploy and migrations.** A failed build never touches the database; any failed step fails the
  deploy and the old version keeps serving; the baseline step cannot mark unapplied work as done;
  no fallback database address exists. All six migration files read whole: the four written since
  the rule are wrapped in a transaction, none can lose data, each backfill is guarded and matches
  the code that reads it, and nothing in them is invisible to `check:migrations`. The 23 foreign
  keys match the schema. The loader only inserts, one transaction per fixture.
- **Silent failures.** 207 `catch` blocks counted; the 26 that do not log are all accounted for (14
  are the recorded browser-storage exception). August's claim still holds. All 21 stats catches log
  and rethrow. P6's honest failure states stayed fixed and the screens added since follow them. Of
  the 160 action call sites, all but one check the result before a success message (the exception,
  `supply-table.tsx:98-102`, is a ledger row, 2026-12-06); every optimistic update rolls back.
- **Domain constants.** Every figure in the two calculators, the three migrations that carry
  lengths and cuts, and the seed data traces to a fact id (THR-004, 006, 008–013, 016; FAB-004,
  005, 007, 008; SES-002; D-31), and THR-016's five worked figures reproduce. **A fact id is not
  Beth's word:** THR-004 and THR-006 are tagged as from a cited source, FAB-004 and FAB-005 as
  unverified, with Q-002, Q-005 and Q-006 open in `docs/domain/open-questions.md`, and the
  calculator's fallback settings have no fact at all (open drift row, 2026-12-06). The SQL copy of the
  skein arithmetic matches the code. All stats date code reads calendar dates in UTC.
- **Tests.** 249 test files: no skipped, only or todo tests; none without an assertion; no
  unawaited interaction or promise assertion; no direct imports of the testing library. Exemplars
  worth copying: `supply-table/editable-number.test.tsx`, `supplies-tab.fabric.test.tsx`,
  `server-action-adapter.test.ts`, `rate-limit.test.ts`, `r2.test.ts`, the `login/actions.test.ts`.

---

## 7. Coverage — what this review did and did not examine

**Checked at source by the main session:** 37 of the sweeps' claims were read at their file and
line before landing. 35 stood (one, the fabric-fit prediction in §5, only as far as the code; its
test-coverage half is A-2b's to measure). 2 were dropped as already in the ledger (the stale
cookie comment in `auth.ts`, row 2026-12-05; the Need box that cannot be emptied, row 2026-11-01).
Every finding in §3 not marked "from the sweep", "likely" or "unsure" is among the 35. **By
proposed item: all nine (A2-1 to A2-9) were checked at source.** Eight sub-findings inside three of
them were not read, or could not be settled by reading, and each is marked where it sits: two in
A2-1, one in A2-6 and five in A2-9. The low findings that
went to the ledger are the sweeps' own, and each row says "A-2a sweep".

**Out of scope by the brief:** the process machinery Stage W built and reviewed in December
(`.claude/`, `scripts/`, `e2e/`, `.github/`), and how any screen looks.

**Not examined** (the union of the sweeps' declared limits): no code was run and no browser opened,
so every screen finding is from reading, with Safari unchecked · no database access, so no real
query plans · Vercel's dashboard (which environment each variable is saved for, custom
environments, whether old previews still serve) · Prisma's behaviour when the database holds a
migration the folder lacks · about a third of the changed screen files were read as diffs only
(`chart-merged-form.tsx`, `chart-file-list.tsx`, `cover-image-upload.tsx`, `overview-tab.tsx`,
`session-table.tsx`, the shopping and gallery files) and a few not opened (`portal-autocomplete`,
`project-accordion`, the dashboard cards) · 48 of the 73 changed screen test files were covered by
structural searches, not read · in the action tests, long middle ranges of the `pattern-dive`,
`supply`, `session` and `fabric` files · the stats breakdown arithmetic beyond a search · indirect
imports of server code into client files · duplication and dead code, which are A-2b's.
