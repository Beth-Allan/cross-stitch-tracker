# Cross-Stitch Tracker — Session Protocol

**Status:** Authoritative from the workflow overhaul (2026-08-16; `WORKFLOW-OVERHAUL-HANDOFF.md`, Beth's rulings D-01–D-14).
**What this is:** the per-session playbook for every Claude Code session in this repo. CLAUDE.md
carries the always-loaded summary; this file is the full authority — where they seem to disagree,
this file wins and the disagreement is a bug (fix CLAUDE.md). The repo skills
(`.claude/skills/`, installed at overhaul step 4, 2026-08-16) — the build doors `/work-item`,
`/review`, `/stage-review`, and Beth's doors `/progress`, `/broken`, `/tweak`, `/cleanup`,
`/stitch-fact`, `/design-session`, `/plan-feature`, `/walkthrough` (§8) — are thin wrappers that
point here. `WORKFLOW-REFERENCE.md` is Beth's one-page card of the same list, in her language; a
session that changes a door updates the card in the same PR. There is no `/deploy` door:
**merging to main IS the deploy** (Vercel auto-deploys production on merge), which is why §5's
before-merge discipline exists. Every session, whichever door opened it, obeys §8's
communication contract and §9's session-wide rules.

---

## 1. Session mechanics (every session)

- **Branch first, never main.** `git fetch origin main && git checkout -b <branch> origin/main`.
  Branch names: `item/<id>-<slug>` (build-plan items) · `fix/<slug>` (bugs) · `chore/<slug>`
  (process/maintenance) · `docs/<slug>` (doc-only) · `design/<slug>` (design track).
- **The Up-next queue.** The queue at the top of `docs/process/work-log.md` is the single
  running order: what Beth types next and what it is. Session start: **the start-of-session
  brief prints its top row** — a SessionStart hook (`.claude/hooks/session-brief.sh`, W-2b) that
  fires on a new session, `/clear` and compaction and prints about 1 KB: the branch, open PRs with
  their checks, row 1 with its lane, open drift rows, open security alerts and the log files'
  sizes. It warns when row 1's lane and the session's model differ (D-59); when Claude Code sends no
  model (after `/clear`, and sometimes at startup) it prints the lane and no warning. Session end:
  update it (pop the finished row, add rows this session created), and the closing message to
  Beth names the new top row — the literal thing she types. **No session ends without telling
  her the next one.** Model lanes: **Opus is the default build lane**; Fable keeps the judgment
  work — design sessions, `/plan-feature`, audits, and `/review`/`/stage-review` (the lane is
  restated inside those doors, §5, because that is where it binds). The queue marks lane
  exceptions only; there is no per-row lane column.
- **GitHub identity:** two `gh` accounts coexist on this machine (LifeOSIA — another project's,
  never touch — and **adolwyn**, this project's). Never run `gh auth switch`. Every `gh` command
  here is prefixed: `GH_TOKEN=$(gh auth token --user adolwyn) gh ...` (`gh` lives at
  `/opt/homebrew/bin`). Git push/pull works directly via **`origin`** — `github-bethallan` is
  the SSH _host alias_ inside origin's URL (`git@github-bethallan:Beth-Allan/…`), not a remote
  name, so `git push github-bethallan …` fails.
- **Toolchain:** Node/npm from Homebrew. `npm run dev` for the Next.js dev server. Database:
  PostgreSQL on Neon (`DATABASE_URL` in `.env.local`); file storage: Cloudflare R2. Prisma MCP
  tools (`Prisma-Studio`, `migrate-dev`, `migrate-status`) are available in-session — prefer
  them over the raw CLI when working interactively. `.env.local` gotcha: bcrypt hashes must
  escape `$` as `\$` or Next.js interpolates them away.
- **Git hooks are live:** pre-commit runs `lint-staged`; pre-push runs `npm run gate` (the full
  gate — see `.claude/rules/quality-gates.md`; ~2.5 min, test suite itself is ~16s). A failing hook is
  a problem to fix, never to bypass — `--no-verify` and force-pushes are forbidden, always.
- **Guard hook is live** (`.claude/hooks/guard-git.sh`, wired as a PreToolUse fence in
  `.claude/settings.json`): refuses `--no-verify`, force-pushes (a `+ref` included), any push
  targeting or from main (a `git -C <dir> push` included), and `gh pr merge --admin`. It reads
  the commands a call actually runs (`shell_commands.py`, ported from horse-database), so a
  commit message or a note that merely names a flag passes. Branch protection on main requires
  PR + green CI, enforced for admins too. **The same hook carries the review fence** (§5): it
  notes which session runs each `gh pr create`, and refuses a `gh pr merge` that §5's records do
  not allow. D-03 ("no `guard-merge`", August) is **superseded by D-55 ③ and D-57**. Its
  self-test is `npm run check:guards`, inside the gate. A guard firing is the process working;
  work with it, never around it.
- **Merges:** squash-merge via PR (`GH_TOKEN=$(gh auth token --user adolwyn) gh pr merge <n>
--squash --delete-branch`). PR title = the future squash commit: a plain imperative summary,
  prefixed with the item id when the work is a build-plan item. Nothing merges red.
  **Merge = production deploy.** Before any merge, in order: the per-PR auto-review has passed
  (§5 layer 1); UI-touching PRs have Beth's word on the Vercel preview (§5 layer 2);
  review-gated diffs (§5 layer 3) merge only from a fresh `/review` session.
- **Session end:** the work log is updated (§4) — including the Up-next queue — before the
  session finishes, and the closing message names the queue's next row. No exceptions. **What
  leaves the front door** at the same time: finished lines past 30 days, by §4's archive-by-date
  rule, and a handoff or failure note whose item has resumed. The front door stays at 20 KB or
  less because `npm run gate` refuses more (`check:work-log`), and its failure message lists what
  to move and where.

## 2. Work-item session flow (`/work-item <id>`)

1. **Start.** Branch `item/<id>-<slug>` off fresh main.
2. **Read, in order:** CLAUDE.md (auto-loaded) · your item's brief in
   `docs/process/build-plan.md`, including its traps · every doc the brief cites
   (`CROSS_STITCH_TRACKER_PLAN.md` sections, design canon in `docs/design/screens/`, the
   codebase docs in `docs/`) · the domain files the item touches (`docs/domain/`) · the
   work-log front door (`docs/process/work-log.md`) — rules + the live-stage lines · open
   drift rows that touch this item (`docs/process/work-log/drift.md`) · the maintenance ledger's
   Open list, searched for the files your item touches (§9) · only the
   `docs/process/work-log/notes.md` entries whose tags name this item or stage — never the
   file whole.
3. **Confirm scope.** Restate the brief's done-when in your own words before writing code.
   Ambiguity, contradiction, or a missing domain fact = stop and surface to Beth (§8 frame);
   she may rule on the spot (record it) or park it for `/cleanup`. Never interpret creatively.
   **Size check:** if the brief honestly cannot fit one clean session inside the context
   budget (§9), say so now and propose a split with a recommendation — never knowingly start
   a marathon.
4. **Build, test-first.** TDD per §3. Final quality — no placeholders, no TODOs-instead-of-code.
   Follow the conventions `.claude/rules/` auto-loads (Server Components by default, Zod at
   boundaries, semantic tokens, LinkButton, no nested forms) and the design canon for any UI —
   hard rule 4: never build UI from scratch; canon lives in `docs/design/`, DesignOS
   (`docs/design/DESIGN-REFERENCE.md` → `product-plan/sections/`) for screens without canon.
5. **Verify — the definition of done.** All true, and the PR description carries the checklist:
   - [ ] Every done-when clause literally demonstrated (state how, one line each)
   - [ ] `npm run gate` green locally
   - [ ] Behavior changes were built test-first; no existing test weakened, skipped, or deleted
   - [ ] Schema touched? → migration committed in the same PR, wrapped in `BEGIN;` … `COMMIT;`
         (`prisma migrate dev --create-only` against a throwaway local database; never a bare
         `db push` for work that merges). Deploys apply it since R-2 — the PR's preview to the
         Neon `preview` branch, the merge to production — so a migration that can fail on data
         gets `preview` reset from production first (`docs/INTEGRATIONS.md`, Migrations)
   - [ ] Descriptive docs the change makes stale are updated (§6); domain docs untouched
         without Beth's ruling (§7)
   - [ ] Work log updated: status flip on the front door, a dated one-line note in the journal
         (§4), date, model
6. **Ship.** Push; open the PR. Run the per-PR auto-review and fix or ledger its findings
   (§5 layer 1). UI-touching? → send Beth the Vercel preview link with a plain note of what to
   look at, and wait for her word (§5 layer 2). Review-gated (§5 layer 3)? → stop, set work-log
   status `built, awaiting review`, and tell Beth a fresh `/review` session is next. Otherwise:
   CI green → squash-merge, delete the branch, set status `built`.

## 3. TDD + test policy

- **Tests first, always, for app behavior.** Every behavior change starts with a failing test.
  Catching yourself writing implementation first means stop, delete, start over. This is the
  project's oldest rule and survives the process change.
- **What deserves tests:** server actions (auth guard, validation, happy path, error responses)
  · utilities and calculations (boundary conditions, edge cases) · components (rendering,
  interaction, error states, accessibility) · forms (validation messages, submission flow).
  Test failure modes, not just happy paths — auth expiry, network errors, missing data.
- **Test infrastructure:** import test utils from `@/__tests__/test-utils`, never
  `@testing-library/react` · shared mocks from `@/__tests__/mocks/` · colocate `foo.test.tsx`
  beside `foo.tsx` · factories over hand-built objects.
- **What doesn't:** pure markup/styling changes (verify by looking at the page) ·
  doc/process/tooling changes. Adding low-value tests to look thorough is itself a review
  finding.
- **Never weaken:** deleting, skipping, or loosening an existing test to get green is the one
  unforgivable move — it converts a visible failure into an invisible one. Test removals need
  Beth's approval, on the record.

## 4. The work log (`docs/process/work-log.md`)

The project's only memory between sessions. **The front door is small enough to read whole —
20 KB or less (D-55 ②), which `npm run gate` enforces since W-2b (`check:work-log`):** the
rules, the Up-next queue (§1), and one line per live item (`item · status · date · model · PR`),
grouped by stage. Everything else lives where a search
finds it and nothing is told to read it whole:

- **A session's dated note** (`YYYY-MM-DD · model · one line`) goes to the foot of
  `docs/process/work-log/journal/YYYY-MM.md`, the current month — append-only, never required
  reading. **The long story** (what was measured, tried and ruled) goes in the PR description; a
  record that used to need its own notes-only PR rides on the next real one.
- **Sub-files beside it** in `docs/process/work-log/`: `drift.md` (drift & decisions — open rows
  on top; a ruling is found by searching its `D-` number), `notes.md` (notes to future sessions —
  read only those whose header names your item or stage), `backlog.md` (feature wishes + design
  backlog).
- **History** sits in `docs/archive/` (history, not authority): the stage tables as they stood
  before W-2a (`work-log-2026-12-04.md`) and resolved ledger rows
  (`maintenance-ledger-resolved.md`); older history in `docs/process/work-log-archive.md` and git.
- **Finished briefs** sit in `docs/process/build-plan-finished.md` — not history: they are the
  spec `/stage-review` checks a stage against (§5).

**Archive by date** — the rule that keeps the front door from regrowing while a stage waits for a
seal: a finished item's line (`built`, `reviewed`, `done`, `accepted`) stays on the front door 30
days after its date. A line reading `built, awaiting review`, `in progress` or `blocked` never
leaves by date. The first session that ends after that moves the line, verbatim, to the foot
of the current month's journal, and moves the item's brief from `build-plan.md` to
`docs/process/build-plan-finished.md`, leaving its heading behind as a one-line stub so a search by
heading text still lands. A stage whose items have all left keeps one line. A handoff note or a failure note (§9) sits
beside its item's line until the resuming session finishes, then moves to the journal.

Statuses: `queued` → `in progress` → `built` → (`built, awaiting review` → `reviewed`, where §5
requires) → `accepted` (stage sealed after Beth's walkthrough). Every session updates the log
before finishing; a session that can't finish honestly finishes by documenting (§9 handoff).
_(Created at overhaul step 2, 2026-08-16; reshaped at W-2a, 2026-12-04.)_

## 5. Review policy — four layers + sensitive cores

Merge deploys production, so review happens before merge, in layers (Beth's rulings D-11, D-13,
and D-55 ③ with D-57, which superseded D-03 and built the review fence below). Every layer
consults `docs/process/security-checklist.md` — security review happens
because the process consults that file, never because Beth remembers to ask.

**Layer 1 — every PR: delegated auto-review.** Before any merge, an independent pass reviews
the full diff against `security-checklist.md` and the quality bar: DRY/SOLID/YAGNI/KISS, repo
conventions (`.claude/rules/`), test honesty (§3). Independent means never the builder
re-reading its own diff. **It is the same two passes every time** (Beth's ruling D-27), each
run outside the builder's own context — a forked skill or a subagent — which also keeps the
session lean (§9):

1. **`/code-review high`** on the PR — correctness bugs.
2. **The `checklist-reviewer` agent** (`.claude/agents/checklist-reviewer.md`, W-4a; D-55 ③ as
   narrowed by D-57) reads
   the full diff against `security-checklist.md`, the quality bar, and test honesty — the parts a
   bug hunt does not cover. The file fixes its model (Opus 5.5), its effort (high) and its tools
   (read and search only), so this pass is the same every time rather than improvised. Hand it
   the diff as a file (`git diff origin/main...HEAD`) and the item's brief, never the builder's
   own account of the change.

Each finding is checked against the code before acting on it, then **fixed, ledgered, or
dismissed with one line saying why it is not real** — the bug hunt at `high` errs toward
surfacing, so false alarms are expected and are never "fixed" for the sake of it. All of it goes
on the record in the PR under a line reading exactly

    Layer-1 review — `/code-review high` + checklist pass

as a heading of its own or a plain line, in the description or a comment. **That line is the
layer-1 record the review fence looks for**; quoted inside a sentence it does not count.

**Layer 2 — UI-touching PRs: preview before merge.** Beth gets the Vercel preview link with a
plain-language note of what to look at; her word ships it. **The note has one shape** (W-4a),
so she never has to work out what she is being shown: ① the link; ② **where to click** — the
steps from the page the link opens to the thing that changed; ③ **what to look for** — what is
different now; ④ **the phone-width check in
Safari** — the one thing to look at with the page narrow, on her phone or with the Safari
window pulled thin, because Safari is her browser and the gate cannot see a layout. This is the walkthrough analogue at
PR grain (stage-level `/walkthrough` still happens at seals, §8) and the safety valve on D-01,
since merge deploys production instantly.

**Layer 3 — review-gated cores: fresh `/review` session, Fable lane, never the builder.**
The cores are every path in **`.claude/hooks/review-gated-paths.txt` — the one list**, whose
comments give each family's reason and ruling (schema and migrations with the deploy step that
applies them, the catalogue loader, auth and rate limiting, the calculators, the stats cache
layer, the R2 storage family, and since D-57 the fence's own files: `.claude/hooks/`,
`.claude/settings.json`, `.github/workflows/`, `.husky/`). It is not restated here, because two of
its four copies had already fallen behind. Changing it is a gate-config change (drift, Beth's
ruling on the record). One link is gated by convention rather than path: the `build:deploy` line
of `package.json` (D-38), reviewed as if gated whenever a diff touches it.

**The review fence** (item W-3; D-55 ③, D-57). `guard-git.sh` hands every `gh pr merge` to
`merge_guard.py`, which asks GitHub for the PR's changed files and records:

- **Sensitive** (any file, or a renamed file's old name, is on the list): refused when this
  session opened the PR, refused while the PR lacks its layer-1 record, and refused while no PR
  comment **posted after the latest commit** carries the layer-3 record. A push after the review
  needs a fresh record.
- **Notes only** — every file is a record: `docs/process/work-log.md` and its folder, the
  maintenance ledger, `docs/process/work-log-archive.md` and `docs/archive/` (Beth's ruling D-61).
  Passes. Everything that steers a later session (CLAUDE.md, `.claude/`, the protocol, the
  checklist, the build plan, the codebase, domain and design docs) is not notes.
- **Other code:** refused while neither the description nor a comment carries the layer-1 record.
- **GitHub cannot say what changed:** refused. The fence never guesses.

So that the PR checked is the PR merged, a merge must name its PR (`gh pr merge <number>`), and a
merge with `-R` or through `gh api` is refused.

"This session opened the PR" is the test, not "this session committed to the branch", so a
reviewer may land a trivial fix and still merge. The note of who opened what is local state in
`.claude/run/pr-openers.tsv` (git-ignored): a PR opened on another machine, or before W-3, has
none, and the layer-3 record alone decides. There is no pass file and nothing for Beth to type.
**What the fence cannot do:** builder and reviewer share one GitHub account, and a record is a
comment any session can write. The fence makes a review impossible to forget, not impossible to
fake; a session that writes a record for work nobody reviewed has broken hard rule 3 in plain
sight. Nor does a record say which commits a layer-1 review read; only the layer-3 record is tied
to the latest commit. A merge run some way the hook cannot read (a script calling `gh`, a `gh`
alias) is out of its reach: it guards against a session drifting, not one working against Beth.
Dependabot's PRs carry no layer-1 record until the session that reviews them adds one, and the
fence refusing them until then is it working.

**`/review` flow:** fresh session, **Fable lane**, never the session that built the item. Read
the item's brief, the PR diff, and the cited docs. Check out the branch; run `npm run gate`.
Checklist: ① done-when literally verified ② conventions spot-check on the diff ③ schema change
matches `prisma/schema.prisma` intent and the migration is in the PR ④ tests honest and
sufficient (§3) ⑤ domain facts trace to their source (§7) ⑥ `security-checklist.md` pass over
the diff ⑦ work log/docs current. **Pass:** post the layer-3 record as a PR comment whose line
reads exactly

    Layer-3 review — passed in a fresh `/review` session

then squash-merge (`gh pr merge <number> --squash --delete-branch`), status `reviewed`, one-line
REVIEW note in the journal (§4). The comment goes on only after the review of the latest commit
has passed, so any fix the reviewer lands comes first, and never from the session that built the
item. **Findings:** PR comments + a REVIEW block in the PR, pointed to by a
dated journal line; fixes land on the same branch
(trivial ones the reviewer may fix); re-review the delta only.

**CodeRabbit — retired (Beth's ruling D-50).** A trial of three gated reviews (D-33) found no
code or data defect our own layers missed, so it was switched off on 2026-11-02 and `/review`
does not ask it for anything. The app remains on the organisation for `ffh-horse-database`, with
this repository off its list; the tally is in `docs/process/work-log-archive.md`. **Setting that
app back to "All repositories" would put this repository back on its list**, and with
`.coderabbit.yaml` gone it would run on its defaults: every PR reviewed once the repository has
10 stars, and descriptions rewritten.

**Layer 4 — `/stage-review <stage>`:** when a stage's items are all `built`/`reviewed`, a fresh
session — **Fable lane**, never one that built any of the stage's items — reviews the stage as
one piece, before Beth's walkthrough. Read the stage's briefs (a finished item's brief is in
`docs/process/build-plan-finished.md`, §4), then the full stage diff (every
squash commit the stage landed on main). Sweep: ① the seams between items — each done-when
still holding when the items meet ② convention drift beyond the gate's checks ③ schema and
cache coherence for everything the stage touched ④ test honesty and adequacy across the stage
(§3) ⑤ UI-touching stages: Impeccable critique/audit on the built surfaces — fidelity findings
become `fix/` items, improvement ideas go to the backlog, never applied mid-review ⑥ an
explicit `security-checklist.md` pass where the stage touched auth, input handling, uploads, or
caching. Findings → `fix/` items + a STAGE REVIEW block in the session's PR description, pointed to by a
dated journal line (§4); clean → tell Beth the
stage is ready and her next step is `/walkthrough`.

**Stage seal:** after a clean `/stage-review`, `/walkthrough <stage>` (Beth's door, §8) walks
her through what the stage built — plain language, one step at a time — and confirms it does
what she expects; passing seals the stage: the stage's front-door line reads `sealed <date>`, any of
its item lines still there flip to `accepted` and leave with it, and a dated journal line records
the seal (§4).

## 6. The drift rule

Discovered mid-session, any of: a doc contradicting the code, a doc contradicting another doc,
a spec gap, a wrong assumption baked into either. Route by kind:

- **Product behavior, domain facts, calculations, schema intent** → a drift row in
  `docs/process/work-log/drift.md` + surface to Beth in §8's four-part frame. She rules (record
  it) or parks it for `/cleanup`. Never silently resolve, never pick a side unilaterally.
- **Merely descriptive staleness** (a doc describing code that has moved on — renamed
  component, changed signature, dead example) → fix the doc in the same PR, note it in the work
  log. No ruling needed; docs that describe code follow code.
- **Improvement ideas** (nothing contradicts; it could just be better) → the backlog
  (`docs/process/work-log/backlog.md`), never applied mid-item.

## 7. Domain facts — never assume

Cross-stitch is Beth's domain, and this app encodes her practice of it. Every domain constant
baked into code or data — skein lengths per brand, overCount inference thresholds, fabric count
conventions, thread colour data, what "kitted" means — must trace to Beth or a documented
source; an undocumented constant is a **stop-and-ask, never a guess**. The backlog already
carries the scars this rule prevents: 999.13 (a hardcoded 8m skein length that is wrong for
Weeks Dye Works, Gentle Art, and Kreinik) and 999.14 (overCount inference thresholds).

- **Knowledgebase:** `docs/domain/` — per-topic files with provenance tags (`vocabulary`,
  `threads`, `beads`, `fabric`, `kitting-and-storage`, `chart-files`, `sessions-and-progress`), plus
  `open-questions.md`, the `/stitch-fact` queue tiered by what each gap blocks. `README.md`
  carries the ID scheme and the provenance vocabulary; read only the topics your item touches.
  **Most of it was seeded from `CROSS_STITCH_TRACKER_PLAN.md` §3 at overhaul step 5 and has not
  been said back to Beth yet** (each fact's provenance tag says which), so a session that has her
  attention should take a question off the queue.
- **`/stitch-fact` is the only write path** (Beth's ruling D-12). Beth states a fact; it is
  recorded with provenance. Conflicts with recorded facts become drift rows for her ruling,
  never silent overwrites.

## 8. Beth's doors + the communication contract

Beth is the product owner and domain expert, **not a coder**. These doors exist so she can
drive everything without reading logs, editing files, or opening GitHub.

**The communication contract (all Beth-facing output, every session):**

- **Plain language, always:** what happened · what it means for her · what happens next.
  Technical terms translated or dropped; file paths and section references glossed in plain
  words.
- **Cause before fix:** when something broke, explain why before showing what changed.
- **Beth is never asked to edit a file, run a command, resolve a merge, or open GitHub.**
  Claude performs every file operation. Her explicit in-session approval ("yes", "merge it",
  "approved") IS her ruling — Claude executes on her word.
- **Questions are decisions, not tasks:** options, plain trade-offs, a recommendation — one at
  a time, never a wall.
- **Anything surfaced to her** uses the four-part frame: _what happened · why it needs you ·
  your options (with a recommendation) · what happens after you choose._
- **A misfiled report is rerouted, never bounced:** a `/broken` that's really a wish, a
  `/tweak` that's really a defect — say so kindly and route it right. The taxonomy is Claude's
  to know.

### The doors

- **`/progress`** — where are we? Read-only, guaranteed. Reads branch/PR state, the work-log
  front door, open drift, the ledger and backlog counts. Output: a short plain brief — what
  shipped, what's in flight, what's waiting on Beth — ending with the Up-next queue's top row:
  the literal thing to type. Read the queue, never change it. "Nothing is waiting on you" is a
  complete answer.
- **`/broken`** — something's broken. Reproduce/locate before diagnosing — never theorize from
  the description alone; explain the cause in plain words before the fix. Classify and say
  which: **defect** (built ≠ spec) → fix on `fix/<slug>`, TDD, gate green, PR — routine fixes
  merge on green after the layer-1 review; anything touching a §5 core waits for `/review`.
  **Works-as-designed** (she dislikes the spec) → reroute to `/tweak`. **Gap** (spec never
  covered it) → drift row; ask in-session if it blocks, else park. A merged fix is live in
  production — say so plainly.
- **`/tweak`** — Beth wants something different. Log the wish in her own words to the backlog;
  offer now (a scoped session on the spot) or later (waits for the design track). A tweak that
  changes something already built also queues the fidelity fix so the app actually changes — a
  tweak that only changes paper is not done.
- **`/cleanup`** — the triage ritual, runnable anytime and at every stage seal. One decision at
  a time through the four-part frame: open drift rows, parked questions, then
  maintenance-ledger triage (trivial-batch · own-fix-item · accept-and-record — approved
  batches become their own `fix/` branch, never code in the cleanup PR). Log hygiene: apply §4's
  archive-by-date rule, archive sealed stages, retire consumed notes — the log leaves every
  cleanup smaller than it arrived. **The look-back** (Beth's ruling D-59, in place of a `/retro`
  door) is the last step, at most once a month (due when the journal has no `LOOK-BACK` line yet):
  read the journal and the rulings since the last
  `LOOK-BACK` journal line (the first one reads from 2026-12-04, when W-4a added the step) — where
  sessions stalled or handed off, which stops were needless
  asking, which rules, checks or records nobody used — and bring Beth **at most three proposed
  changes to the process, at least one of them a removal**, so the process cannot only grow. An
  accepted change becomes its own queued row (a gate change is drift, hard rule 6), and a dated
  `LOOK-BACK` journal line records what was proposed and what she ruled. This is the one door that reads the whole ledger, through a
  delegated read (a subagent that returns the rows needing a decision), so the triage list
  arrives without the ledger's full text in the conversation.
  Every ruling is recorded the moment it's made; "skip this one" and "stop for today" are
  always acceptable.
- **`/stitch-fact`** — the only write path into `docs/domain/` (§7). Beth states a fact; it's
  recorded with provenance; conflicts with recorded facts surface as drift.
- **`/design-session`** — the design track, **Fable lane**. Beth reacting to variants IS the
  review; her approval makes canon; canon lands in `docs/design/screens/<slug>.md` — **and that
  landing queues a fidelity rebuild item on the build track**. Canon never merges straight into
  code. Full-page variants are shown as private artifact links, never the Claude Design pane
  (the pane crunches pages into unreadable cards — it is for components); every variant shown
  is archived to the "Cross Stitch Tracker" Claude Design project. Impeccable is the design
  tool, never a process authority; a session that changes `DESIGN.md` also refreshes
  `.impeccable/design.json` before it ends.
- **`/plan-feature`** — a planning conversation, **Fable lane**: turns a feature wish into
  staged build-plan items with briefs, cited specs, traps, literal done-whens, and domain-fact
  prerequisites.
- **`/walkthrough <stage>`** — the stage-seal ritual (§5): after a clean `/stage-review`, walks
  Beth through what the stage built — plain language, one step at a time; her pass seals the
  stage.

## 9. Session-wide rules (every session, every door)

- **The maintenance ledger** (`docs/process/maintenance-ledger.md`): noticing a pre-existing
  wart — a warning, deprecation, flaky behavior, dead code, silent failure, odd error — creates
  an obligation to log it there (one list line: date · where · what · noticed-by). The phrase
  "pre-existing, ignoring" is banned; the honest sentence is "pre-existing — not mine to fix
  mid-item, logged for `/cleanup`." Fixing unrelated code mid-item is equally forbidden (scope
  discipline); silence about it is too. **The ledger has three states:** **Open** — still owed,
  each row annotated with the item that will close it or why it waits; **Accepted** — Beth
  ruled it not worth work, so no session re-triages it (a _fresh instance_ is still a new row);
  and resolved, which leaves the file verbatim for `docs/archive/maintenance-ledger-resolved.md`
  the same session. Rows are never deleted. **A build session searches the Open list for the
  files and surfaces its item touches** (a path or a component name) and reads the rows that
  match; `/cleanup` is the one door that reads all of it (§8).
- **One item per session, one concern per branch.** Warts to the ledger, wishes to the backlog,
  contradictions to drift — the branch carries only its own change.
- **Context budget (Beth's ruling D-14): a conversation targets ≤150–200k tokens.** Fresh
  session per chunk. Heavy reading and reviews are delegated to subagents so the main session
  stays lean — the layer-1 auto-review is delegated by design, and the audit runs as parallel
  read-only subagent sweeps. At every natural seam, assess: if the session has been
  compacted/summarized or the remaining work is another session-sized chunk, stop cleanly —
  commit WIP on the branch, write a handoff note in the work log, and tell Beth the one command
  that resumes fresh. The handoff note is its own block beside the item's row — the one-line
  note format does not apply to it. **It must retain six things** (Beth's ruling D-27):
  1. problems hit and how each was handled;
  2. options tried or set aside, and why;
  3. Beth's decisions and the constraints in force, **stated exactly** — her words, not a
     paraphrase;
  4. where things stand — done, not done, what state the branch is in;
  5. open items, with the exact next action first;
  6. exact names, numbers, paths, and links — never "the file we discussed".

  Condense the session's own reasoning; keep what Beth said close to verbatim. A note missing
  one of the six is how a ruling quietly changes shape between sessions.

- **Finish the work; stop only where a stop is wanted** (Beth's ruling D-27). A text-only
  progress update is a report, not a finish — an item is done when §2's definition of done is.
  **Wanted stops:**
  - **Beth's word is needed** — every stop-and-ask this protocol names, including: scope
    ambiguity, a missing domain fact, drift, a screen with no design reference (hard rule 4),
    an item too big for one session (§2 size check), the Vercel preview before a UI merge, a
    test removal, a gate change.
  - **The next step is protected from this session:** a review-gated diff waits for a fresh
    `/review`, and a guard-hook refusal is never something to route around.
  - **The item is finished** — its close-out done (§1), the session ends by telling Beth the
    queue's next row. One item per session: the next row is announced, never started.
  - **The recovery protocol says stop** (below) — the debugging bound is reached, or you are
    stuck twice.
  - **The context budget's seam** (above) — stop by handing off cleanly.

  **Unwanted stops — keep going instead:**
  - ending a turn by announcing this item's next step ("next I'll…") instead of taking it;
  - asking "shall I?" about work the item or Beth already asked for;
  - pausing at a milestone only to report;
  - listing decisions that block nothing — take the documented default, note it in the work
    log, and carry on.

  **When Beth describes a problem, asks a question, or is thinking out loud, and has not asked
  for action, the deliverable is your assessment:** report it and stop. Acting on it waits for
  her word. Inside a door she typed, the door decides — `/broken` fixes, `/progress` changes
  nothing (§8). A door that opened itself from her words (a skill matching a passing remark)
  is not that word: confirm she wants it acted on before changing anything.

- **Merges by spoken approval:** wherever this process wants Beth's sign-off, her explicit
  in-session approval IS the ruling, and Claude executes the merge. She never needs GitHub.
- **Never assume a bleeding-edge library API** (hard rule 8). Next.js 16, Auth.js v5 beta,
  shadcn/ui v4 on Base UI, Tailwind v4, Prisma 7 — training data is wrong for these. Check
  Context7 or read `node_modules/` source; known footguns live in
  `.claude/rules/bleeding-edge-libs.md`.
- **Recovery protocol (something broke):**
  1. _Git first, debugging second._ Broken working tree → reset to the branch's last good
     commit. Branches are disposable; main is never touched. **A bad merge on main is a
     production incident** — main auto-deploys, so `git revert` the squash commit immediately,
     work-log entry, fix-forward on `fix/<slug>`. **A revert does not undo a migration:** the
     database keeps it and the old code runs against the new schema — survivable only because
     every migration is safe for the code it replaces (`docs/INTEGRATIONS.md`, Migrations).
     Undoing a schema change is a new migration, forward. **Bringing data back** — a migration
     or a click that damaged rows — is `docs/INTEGRATIONS.md`, Backups and restore: 7 days of
     instant restore, 30 days of daily snapshots, and the order that keeps a restore from
     re-running the migration that caused it.
  2. _Bounded debugging._ Three distinct falsifiable hypotheses or ~45 minutes, whichever ends
     first. Then stop and write the failure note on the work log's front door, as a block
     beside the item's line (like a handoff note, §4): symptom, exact repro, hypotheses
     eliminated, current suspicion. The next session reads it first — that's why it exists.
  3. _Escalate, don't grind._ Stuck twice → surface to Beth with options (re-scope, split, or a
     ruling via the drift rule).
  4. _Never push through blind._ Weakening a gate, skipping a test, or bypassing a convention
     to get green converts a visible failure into an invisible one. Gate-config changes are
     drift and go to Beth.
  5. _Environment breakage_ (Node, Neon, R2, Vercel): stop build work, restore known-good, log
     it. Dependency upgrades are their own maintenance sessions — a recurring ~monthly work-log
     row (`npm audit` + dependency review), never a side effect of other work.
