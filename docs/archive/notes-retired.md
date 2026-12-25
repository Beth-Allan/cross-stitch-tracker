# Retired notes and finished wishes — history, not authority

Consumed notes from `docs/process/work-log/notes.md` and finished wishes from
`docs/process/work-log/backlog.md`, moved here verbatim by `/cleanup`.

# Retired 2026-12-25 — notes

## R-2 at merge — production's first migration, and how to see it happened

**Tags:** `/review` · R-2 · P9c · F-16 · migrations · Neon · Vercel · W-15

The squash-merge of PR #142 is the **first time anything migrates production**. Production's build
will find the March migration recorded and the baseline not, check the database against
`schema.prisma`, record `20261026002357_baseline_db_push_era` as applied (never run), then apply
`20261026010000_pipeline_check`. PR #142's preview did exactly that to the `preview` branch on
2026-10-26 (00:35 UTC — the evening of the 25th, Mountain time), and the `preview` branch is a copy
of production with an unchanged schema
since May — but production itself is unverified until its own build runs.

**No session can read production's database** (D-37), **but since W-15 (2026-12-15, D-106) a
session reads Vercel's build log itself** through Vercel's connector, so after merging:

1. Wait for the production deployment of the squash commit to finish
   (`gh api repos/Beth-Allan/cross-stitch-tracker/commits/<sha>/status` — the `Vercel` context).
   A refusal or failed migration fails the deployment; success means the step exited 0.
2. Read that production deployment's build log through Vercel's connector, by the recipe in
   `docs/INTEGRATIONS.md` (Monitoring & Observability, "Reading a production build's log"), and
   quote its `[migrate]` and `[catalogue]` lines on the record, the host cut to its first two
   words. No screenshot from Beth. **Check the host's first words against `PRODUCTION_ENDPOINT`
   (`src/lib/utils/migration-baseline.ts`):** a host that no longer begins with it is the silent
   failure its ledger row describes, and a stop for Beth. _(Until 2026-12-15 this step was a screenshot from her; R-2's
   expectations below are that first read.)_ For R-2, expect
   `Vercel environment "production" → database "…" at <host>` with **no `-pooler`** in the host,
   then `Migration 20261026002357_baseline_db_push_era marked as applied.`, then
   `Applying migration 20261026010000_pipeline_check`. Record the first two words of the host
   (`ep-word-word…`, as the preview's is recorded — never the whole endpoint, the repo is public) in
   `docs/INTEGRATIONS.md` (Migrations) — it was not known until then; Vercel will not reveal the variable.
3. Load `https://cross-stitch-tracker-adolwyn.vercel.app/login` and one signed-in page.

**If the production deployment fails:** the live site keeps serving the previous deployment. A
`[migrate]` refusal (pooled host, missing `DIRECT_URL`, schema mismatch) wrote nothing — fix the
cause and redeploy; a mismatch is a drift row for Beth, never forced. A failure inside
`migrate deploy` itself needs production's key to recover, which no session holds — stop and ask
Beth (`docs/INTEGRATIONS.md`, Migrations).

**Handy for the reviewer:** the `preview` branch's direct key is in `.env.preview-db.local` on
Beth's machine (gitignored; D-37) — `set -a; . ./.env.preview-db.local; set +a; npx prisma migrate
status` reads it. The local rehearsal database was an OrbStack container (`r2-rehearsal`,
`postgres:17`, port 55432), removed at the end of the R-2 session; the INTEGRATIONS "Writing a
migration" bullet recreates one.

**Where it stands (2026-10-25, Fable 5.1 — the `/review R-2` session, completed by its follow-up the
same evening):** step 1 done, step 3 half
done, both recorded in the work log's session note — the squash commit `ce8acdb` deployed at
01:17 UTC on 2026-10-26 (Vercel deployment `7SjDiXPmk6RZXsspqytgiMXwey4w`, "Deployment has
completed", so the migrate step exited 0), and the live `/login` and `/api/auth/session` answer 200
(neither reads the database; the signed-in page is Beth's, and the app opening for her as usual
covers it). **2026-10-25, later the same evening (Fable 5.1, PR #144) — step 2 received:** Beth's screenshot of that build's log (19:16
Mountain time): `[migrate] Vercel environment "production" → database "cross_stitch_tracker" at
ep-hidden-star…` (the direct host, no `-pooler`), then `This database was built before migrations
were tracked. Checking it matches schema.prisma before recording: 20261026002357_baseline_db_push_era`.
The crop ends there — the next line is npm's own `cache-dir` warning, printed by the `npx prisma`
the runner spawns and caused by Vercel's build environment's npm settings, not this repo — and the
deployment's exit 0 is what says the check passed, the
baseline was recorded and `pipeline_check` applied: from that line the runner has no other way to
exit 0. The host's first two words are in `docs/INTEGRATIONS.md` (Migrations).

**Done** (2026-10-25): steps 1 and 2 done, step 3 as recorded above. `/cleanup` retires this note.

## The thread line as F-16a built it — what F-16b, C-1, C-1b and F-19 inherit

**Tags:** F-16b · F-16c · C-1 · C-1b · F-19 · F-18 · schema · thread line · cut length

F-16a (2026-10-31) added `ThreadLine` (`prisma/schema.prisma`). What the later items need to know
without re-deriving it:

- **A brand with one kind of thread has one line whose `name` is `""`** — never shown. Anchor,
  Weeks Dye Works, The Gentle Art and "Custom (Thread)" each have one; DMC's ordinary floss keeps
  its `""` line beside "Light Effects", its second (C-1i, 2026-12-13). Kreinik has exactly
  three, named as THR-012 spells them. So C-1's DMC fixture names DMC's line as `""` (or the loader
  treats "the brand's only line" as that line) — C-1's call, but the line it loads into exists.
- **Line names are unique per brand by exact text only** (`@@unique([brandId, name])`). "Case
  aside" (D-42) is not enforced by the database — Prisma 7.10.1 cannot express a `lower()` index
  without drift. F-16a creates no line from user input, so nothing can collide yet; **F-16b's form
  must refuse a line name that matches another in the same brand, case aside**, and test it.
- **A thread's line always belongs to its own brand** — `Thread` keeps `brandId` and a composite
  foreign key `[lineId, brandId]` → `ThreadLine[id, brandId]` enforces the match. Moving a thread
  to another brand must move its line in the same write (`updateThread` does).
- **Thread uniqueness is `@@unique([lineId, colorCode])`**; the old `brandId_colorCode` key is gone.
- **Length is `skeinLengthMm Int?`** (whole millimetres; 5 yd = 4572) and **structure is
  `strandStructure StrandStructure?`** (`SIX_STRAND` · `USED_WHOLE`). Either null is unknown, and
  `calculateSkeins` returns `null`. F-16b's form writes these two fields; metres and yards both
  convert to whole millimetres.
- **`ProjectThread.quantityRequired` is `Int?`**; null is "unknown" — shown as "Unknown", still
  to buy, never in hand. Beads and specialty needs stay non-null.
- _(Replaced by F-18, 2026-12-23: an unknown line is one of the items and adds nothing, KIT-007.)_ **The kitting percentage is capped at 99 while a project has an unknown line** — F-16a's
  stand-in so it can never read 100% (D-40 ④). How much an unknown line weighs is F-18's question
  for Beth; F-18 replaces the cap. **One visible effect while the cap stands** (found at
  `/review F-16a`): a project whose every thread is on an unknown line, with its fabric in hand,
  reads **99%** kitted — the known part, fabric alone, is complete — and so ranks above a
  90%-known project in What's Next. It needs every thread unknown, so a quick-added thread beside
  DMC rows cannot produce it, and production holds no unknown line at deploy. F-18's brief names it.
- **F-16b's length form refuses a length shorter than one cut.** `calculateSkeins` returns `null`
  for a recorded length that yields no whole cut (24 in = 609.6 mm on a floss line, 15 in = 381 mm
  on Kreinik), so such a line would read "Unknown" exactly like a line with no length — the bad
  value invisible. The form is the place to refuse it, reading the line's own cut, never retyped. Related: **the server trusts the client about which thread rows may hold a null need**
  (maintenance ledger, 2026-10-31) — F-16c carries that row (split from F-16b, D-112).
- **The cut is on the line too** (F-19, D-49 ④): `cutLengthInches Int?`, whole inches, 24 on the
  floss lines Beth has described and 15 on every Kreinik line. Null is unknown and `calculateSkeins`
  returns `null`, so any line built for F-16b needs all three fields before it gives a figure. A cut
  by strand structure was this note's first guess; it would hand 24 inches to a six-strand line she
  has not described. The 3 inches lost stays a constant, `INCHES_LOST_PER_CUT`.

Consumed when F-16c, C-1 and F-18 have all landed: **they have (2026-12-23); `/cleanup` retires this note.** **F-16b (2026-12-16) built the form:** both refusals above, and the cut box (D-112 ③).


## W-1's switches — where each one lives, and what it proved

**Tags:** W-1 · W-7 · W-2b · W-4a · `.claude/settings.json` · any session wondering why a tool is missing

- **Rules load by `paths:`** (the eight scoped files). Proved from the branch with a headless
  `claude -p` run and an `InstructionsLoaded` hook passed by `--settings`: a session that opens
  nothing loads CLAUDE.md and the four unscoped rules; reading `src/lib/actions/session-actions.ts`
  brings in `bleeding-edge-libs`, `auth-patterns`, `server-actions` and `form-patterns`, with
  `load_reason: path_glob_match`. **Always-loaded instruction bytes: 46,791 → 25,816.**
- **A new `.env.<name>` file needs its own deny entry.** The list names files; `.gitignore`
  ignores every `.env.*`, so a new name would be ignored by git yet readable by Claude.
- **Committed, in `.claude/settings.json`:** `"model": "claude-opus-5-5"` (beats Beth's own
  `/model` default in this repo, so a **Lane: Fable** row starts with `/model`); `Read` denied on
  `.env`, `.env.local`, `.env.*.local`, `.env.development`, `.env.production`, `.env.test` —
  `.env.example` stays readable; `i-have-adhd@i-have-adhd: false` (Beth chose "only switch off
  here" over removing it from her account, so nothing outside the repo changed).
- **What the `.env` rule does not stop, by design (brief trap ④):** proved on a dummy file, the
  `Read` tool and `cat` are refused, but sourcing the file in a shell (`set -a; . ./file`) works.
  That is the preview-reading recipe, which uses the key without printing it. Never echo a
  variable it loads.
- **Local only, in `.claude/settings.local.json`** (not committed: the names describe Beth's other
  work and this repository is public): `deniedMcpServers` for seven claude.ai connectors unrelated
  to this project; `skillOverrides` turning off nine account skills by plain name (it works on
  synced account skills: they left the session's skill list); `cowork-plugin-management@synced:
false`. Claude Docs, `docs`, `pdf`, `deep-research`, `skill-creator` and the browser skills stay.
  **The harness reports the denied connectors as "blocked by the organization's managed policy".**
  That message is this setting, not an administrator; delete the entry to bring one back.
- **Impeccable:** measured from `.impeccable/hook.cache.json`, 8 sessions since 2026-10-31: 89
  files scanned, 42 edits, **1 finding** (an 11px font size). The all-clear note is ~260 bytes
  (~60 tokens) per screen-file edit; the start hook adds nothing; the plugin's always-on cost is
  ~356 tokens. Not worth switching off: `hook.quiet: true` in `.impeccable/config.json`, tracked
  on purpose (force-added, like `design.json`, because `.impeccable/` is ignored). Proved by
  feeding the hook a clean file: silent after, the note before.
- **GitHub:** secret scanning, push protection and code scanning's default setup on (Dependabot
  security updates left off for W-5; on since W-5a, D-67). First scan, 2026-12-04 (2026-12-05 UTC, GitHub's date): **0 secrets; 8 code alerts** —
  #2–#4 (`r2.ts` log format) and #1 (`ci.yml` permissions, owner W-5b since the split, D-66) ledgered; #5–#7 (archived
  sketches) dismissed "won't fix"; #8 (session photo preview, a `blob:` URL) dismissed "false
  positive". **W-2b's start-of-session brief now prints the open count** (code scanning, Dependabot
  and secret scanning) every session; a session that sees it rise reports the new alerts to Beth.

**Consumed (W-4b, 2026-12-04):** every switch now has its home. CLAUDE.md carries the rules' `paths:` loading, the starting model and the `.env` refusal; protocol §1, "Switches that shape a session", carries the rest. What is left here is the record of what each was measured to do, and `/cleanup` retires the note.

# Retired 2026-12-25 — wishes that were built

- **Per-brand skein length** _(old 999.13 / FEAT-F09)_ — **planned 2026-10-25 as item F-16, split into F-16a and F-16b (D-40); its
  brief in `docs/process/build-plan.md` is the spec now.** The skein calculator uses a **single
  hardcoded 8 m skein length for every brand**. Beth stated the lengths at that day's
  `/stitch-fact`: right for DMC and Anchor, wrong for Weeks Dye Works and Gentle Art (5 yd) and for
  Kreinik, whose length depends on the thread type (THR-007–THR-011). Every other brand's length is
  hers to enter (D-34). Touches `src/lib/utils/skein-calculator.ts` and `prisma/schema.prisma` —
  **two review-gated cores** — and needs R-2's migration pipeline.

- **Discontinued colours, marked — and DMC's** · **Planned 2026-11-02 (D-51): C-1 adds the fields, C-1m the mark, C-1b Kreinik's, C-1d DMC's sixteen; the briefs in `docs/process/build-plan.md` are the spec now.** Beth's wish, at the 2026-10-29 `/stitch-fact`: "Load them, but we should find a way to visually identify them so I know they'll be hard to find and can find a substitute. By the way, we didn't load the DMC discontinued/hard to find threads and we should probably queue that at some point too." · —

- **DMC's other threads** · **Planned 2026-12-13 (D-104): C-1h the variegated and Color Variations colours, C-1i the "Light Effects" line with her 15-inch cut (THR-021), C-1j its colours and the old 52xx numbers; the briefs in `docs/process/build-plan.md` are the spec now.** Queued 2026-11-02 as `/plan-feature DMC's other threads` (D-51 ④); Beth's facts are THR-019 to THR-021. · —

- **One home per rule** _(noticed 2026-10-24, D-27)_: several rules are stated in three to five
  places — branch-first and nothing-merges-red (CLAUDE.md, session-protocol §1, `git-workflow.md`,
  `quality-gates.md`), the gate sequence word-for-word in CLAUDE.md and `quality-gates.md`, TDD,
  warts-to-the-ledger, the context budget. Every copy costs context each session and the copies can
  drift apart. A tidy-up would keep each rule in one home and point to it from the others. It
  touches CLAUDE.md and the always-loaded rule files, so it is Beth's to schedule. **Done
  2026-12-04:** W-4a (CLAUDE.md, the rules, the doors; PR #170) and W-4b (the protocol; PR #171).

- **Seeing a production migration run without a screenshot** _(noticed 2026-10-25, the `/review R-2`
  session; raised by its layer-1 review)_: since R-2, every merge that carries a migration runs it on
  production inside the Vercel build, and the build log is the only place that shows what happened.
  No session can read that log or production's database (D-16, D-37), so today the proof is a
  screenshot from Beth after each such merge — R-2's is the first, and F-16a, P9d and every schema
  change after them will ask the same. Two ways to stop asking, both Beth's to weigh: a read-only
  Vercel token scoped to logs, kept the way the preview key is (D-37), or a line the runner leaves
  where a signed-in page can show it. Until she rules, the ask stays a step in the reviewing
  session, recorded in the work log — not a rule written into protocol by a reviewer. **Beth asked
  for it on 2026-12-13** (`/work-item C-1j`, after another build-log screenshot): "Can I connect you
  to vercel so you can check these for yourself?" It wants a session of its own (`/tweak`).
  **Planned 2026-12-13 at `/tweak` as item W-15 (D-106):** Beth chose Vercel's own connector over
  a GitHub job that would keep the key from Claude; its brief in `docs/process/build-plan.md` is
  the spec now. **Done 2026-12-15 (W-15):** a session reads the build
  log itself through Vercel's connector (`docs/INTEGRATIONS.md`, Monitoring & Observability), and
  the post-merge check (`notes.md`, "R-2 at merge") no longer asks Beth for a screenshot.
