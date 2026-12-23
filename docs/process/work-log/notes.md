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
(the W-1 note below). The four unscoped files remain a per-session context tax — keep them dense.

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
  cites "design spec D-20" for the 6-inch margin; it resolves only inside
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

---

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

## Stage M — the two standing recurrences (moved from the work log's front door at W-2a, 2026-12-04)

**Standing recurrence — the restore drill (quarterly; first run W-7, 2026-12-04; next due 2027-03-04 as M-D1).** It sits at the bottom of the queue because rows run in order, and **a date-driven row sinks**: M-4 went overdue that way. So every `/cleanup`, and every `/progress` from February 2027, names M-D1's date and moves the row up if the date is within a month. Its brief briefs and queues M-D2.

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
hold-back opened: the lint config stays a minor behind `next`. **Every run checks the open
dependency ledger rows**, and writes its own brief `M-<n>` in `build-plan.md` Stage M when it is
queued, so the recurrence never again waits for a `/cleanup` to brief it. **M-4 (2026-12-05)**, eleven days late, found 23 advisories: seven moderate in Next.js on the live site, cleared by 16.4.6, and the rest in build and test tools. Ten remain, none in the site's pages: M-3's Vitest family, and the Prisma CLI's exact-pinned `effect`, which `npm audit --omit=dev` still counts because `prisma` is a peer of `@prisma/client`, though it runs only at build time. Dependabot's first monthly batch was more than one session could check, so Beth split the in-major updates off as **M-4b**. **From M-5, each run also lists every major the project is behind on** and whether it is possible yet, because a closed Dependabot major goes silent (Beth's question at M-4). **M-5 (2026-12-06)**, eighteen days early, found the same ten advisories and nothing new, so it changed no package. Its list of majors found one that matters: Node 22 ends on 2027-04-30, and the open `"node": ">=22"` lets Vercel build the live site on 26 while CI tests 22. Beth queued the move to 26 next, as **M-5b**.

## M-3 · M-5b · every session — Node 26 on this machine, and the test switch it needed (2026-12-06)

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

**The test processes run Node with `--no-experimental-webstorage`** (`vitest.config.ts`). From Node
25, Node defines its own global `localStorage`, undefined without `--localstorage-file`, and Vitest
3.2.7's jsdom environment does not replace it: 104 tests in 5 files failed on 26 without it. **M-3
carries it over:** Vitest 4 removes `poolOptions`, so the switch moves to wherever Vitest 4 takes
`execArgv`. Read Vitest 4's own jsdom handling first (hard rule 8): if it already sets jsdom's
storage over Node's, the switch can go, and the 3521-test count is the proof either way.
