# Cross-Stitch Tracker — Session Protocol

**Status:** Authoritative from the workflow overhaul (2026-08-16; `WORKFLOW-OVERHAUL-HANDOFF.md`, Beth's rulings D-01–D-14).
**What this is:** the per-session playbook for every Claude Code session in this repo. CLAUDE.md
carries the always-loaded summary; this file is the full authority — where they seem to disagree,
this file wins and the disagreement is a bug (fix CLAUDE.md).

**Each rule has one home** (Beth's ruling D-55 ①). The rules every session loads are written once:
in CLAUDE.md (the eight hard rules, the domain-facts rule, the session-end rule, the context
budget, the routine steps that need nobody's approval) and in the four always-loaded files of `.claude/rules/` (git, the gate, test removal,
comments). This file points to them and does not repeat them, and a pointer states nothing: for a
rule this file only points to, the home's wording is the rule. Everything else about how a
session runs is written once here, and those files and the doors point to it. The repo skills
(`.claude/skills/`) — the build doors `/work-item`, `/review`, `/stage-review`, and Beth's doors
(§8) — are thin wrappers that point here. Every session, whichever door opened it, obeys §8's
communication contract and §9's session-wide rules.

---

## 1. Session mechanics (every session)

The commands and their traps are in the always-loaded files and are not repeated here: branches,
the `gh` identity prefix, commits, merging and what the guard hook refuses in
`.claude/rules/git-workflow.md`; the gate and the git hooks in `.claude/rules/quality-gates.md`;
the stack, the `.env` rules and the Prisma tools in CLAUDE.md, "Stack facts". What this section
adds:

- **The Up-next queue.** The queue at the top of `docs/process/work-log.md` is the single
  running order: what Beth types next and what it is. Session start: **the start-of-session
  brief prints its top row** — a SessionStart hook (`.claude/hooks/session-brief.sh`, W-2b) that
  fires on a new session, `/clear` and compaction and prints about 1 KB: the branch, open PRs with
  their checks, row 1 with its lane, the Node version against `.nvmrc`, open drift rows, open security alerts and the log files'
  sizes. It warns when row 1's lane and the session's model differ (D-59); when Claude Code sends no
  model (after `/clear`, and sometimes at startup) it prints the lane and no warning. Session end
  is CLAUDE.md's "Session discipline", the one home of that rule: the queue is updated and the
  closing message names its new top row. What leaves the front door at the same time is §4's
  archive-by-date rule.
- **Model lanes.** **Opus is the default build lane**; Fable keeps the judgment work — design
  sessions, `/plan-feature`, audits, and `/review`/`/stage-review` (the lane is restated inside
  those doors, §5, because that is where it binds). The queue marks lane exceptions only; there
  is no per-row lane column.
- **The machine.** The second `gh` account `git-workflow.md` warns about is LifeOSIA, another
  project's. `gh` lives at `/opt/homebrew/bin`; Node and npm come from `fnm` inside this folder (the major `.nvmrc` names, switched by a block in `~/.zshrc`, M-5b) and from Homebrew everywhere else; `npm run dev`
  starts the Next.js dev server. `DATABASE_URL` is in `.env.local`, and the `\$` escape CLAUDE.md
  asks for there is because Next.js otherwise interpolates a bcrypt hash away.
- **The guard hook and the review fence.** `.claude/hooks/guard-git.sh` is wired as a PreToolUse
  fence in `.claude/settings.json`. What it refuses is listed in `git-workflow.md`, and its
  self-test, `npm run check:guards`, runs inside the gate and again as a CI step of its own
  (D-62), and asserts every refused form, a `+ref` force-push and a `git -C <dir> push` to main among them. Branch protection on main requires a PR as well as the green
  check, for admins too. **The same hook carries the review fence**, whose rules are §5. D-03 ("no `guard-merge`", August) is
  **superseded by D-55 ③ and D-57**.
- **A PR's title** is the future squash commit, and its shape is in `git-workflow.md`, "Merging". The
  before-merge order is listed there too; its policy is §5.
- **Switches that shape a session, and where each lives** (W-1). The committed ones every session
  needs are in CLAUDE.md, "Stack facts" and "Conventions": the starting model, the refusal to
  read `.env` files, and rules loading by `paths:`. The rest have their home here, so a session
  wondering why a tool is missing looks here first:
  - **A new `.env.<name>` file needs its own deny entry** in `.claude/settings.json` (a
    review-gated file, §5). The deny list names files and one pattern, `.env.*.local`, while
    `.gitignore` ignores every `.env.*` but `.env.example`. A new name outside that pattern
    would be ignored by git yet readable by Claude.
  - **Three plugins are switched off in this repo only**, committed in `.claude/settings.json`:
    `i-have-adhd` (W-1; Beth chose that over removing it from her account), and
    `superpowers-laravel` and `hookify` from before it.
  - **Local only, in `.claude/settings.local.json`** (not committed: the names describe Beth's
    other work and this repository is public): `deniedMcpServers` for the claude.ai connectors
    unrelated to this project, `skillOverrides` turning off account skills by plain name, and
    `cowork-plugin-management@synced: false`. **The harness reports a denied connector as
    "blocked by the organization's managed policy".** That message is this setting, not an
    administrator; deleting the entry brings the connector back.
  - **Vercel's connector** (W-15): the server is committed in `.mcp.json` (review-gated, D-108),
    Beth's approval of it is `enabledMcpjsonServers` in `.claude/settings.local.json`, and her
    sign-in is in Claude Code's credential store on her machine. A session without the `vercel`
    tools needs Claude restarted (it reads `.mcp.json` only at start), then `/mcp` if the
    sign-in lapsed (`docs/INTEGRATIONS.md`, Monitoring & Observability).
  - **Impeccable's hook is quiet:** `hook.quiet: true` in `.impeccable/config.json`, tracked on
    purpose (force-added, like `design.json`, because `.impeccable/` is git-ignored). A clean
    screen-file edit prints no all-clear note; a finding still prints.
  - **GitHub's scanning is on:** secret scanning, push protection and code scanning's default
    setup. Dependabot's security updates are on (D-67), and its version updates arrive monthly,
    grouped, each release a week old (`.github/dependabot.yml`, W-5a). The start-of-session brief
    prints the open count, and a session that sees it rise reports the new alerts to Beth.

## 2. Work-item session flow (`/work-item <id>`)

1. **Start.** Branch `item/<id>-<slug>` off fresh main.
2. **Read, in order:** CLAUDE.md (auto-loaded) · your item's brief, including its traps · every
   doc the brief cites
   (`CROSS_STITCH_TRACKER_PLAN.md` sections, design canon in `docs/design/screens/`, the
   codebase docs in `docs/`) · the domain files the item touches (`docs/domain/`) · the
   work log's slice for the item, which the brief's command prints after it, never the whole file
   (§4 says which door reads what) · open drift rows that touch this item (`docs/process/work-log/drift.md`) · the maintenance ledger's
   Open list, searched for the files your item touches (§9) · only the
   `docs/process/work-log/notes.md` entries whose tags name this item or stage — never the
   file whole.

   **How a brief is read** (W-14, D-100), the one home of it: `npm run -s brief <id>` prints the
   item's brief verbatim, from `docs/process/build-plan.md` or, once the item is finished,
   `build-plan-finished.md`. It matches the whole id, and an id with no heading of its own (W-10a)
   prints the brief that holds it and says so; a miss names the nearest ids.
   `npm run -s protocol <n>` prints one numbered section of this file. Neither file is searched
   or read whole for a brief or a section. After the brief the same command prints the work log's
   slice (§4); `npm run -s brief:only <id>` prints the brief alone, and is what the review doors
   use (§4). §5 is read at step 6, when the
   session reaches shipping, not here.

3. **Confirm scope.** Restate the brief's done-when in your own words before writing code.
   Ambiguity, contradiction, or a missing domain fact = stop and surface to Beth (§8 frame);
   she may rule on the spot (record it) or park it for `/cleanup`. Never interpret creatively.
   **Size check (Beth's rulings D-64, D-91 ②):** an item is the smallest piece that can still be
   finished, checked and merged by itself. If the brief holds separable jobs, or honestly cannot
   fit one clean session inside the context budget (§9), split it the way you would recommend and
   carry on, without stopping to ask — never knowingly start a marathon. This session builds the
   first piece, and its PR cuts this item's brief to that piece, the heading naming the split.
   The rest is briefed in `build-plan.md`, its heading naming what it was split from and when,
   and queued after this item's row, or after its `/review` row when this piece is gated, so it is
   built on the first piece merged. The journal note (§4) records the split, since it makes no
   drift row, and the close tells Beth (CLAUDE.md, "Session discipline"). She reverses it on a
   word. A piece that could not merge by itself is not a split: work is not sliced thinner than is
   useful. **A split that is not plain still stops for her word:** one that drops scope from the
   brief, changes what Beth gets, or adds a `/review` the item as briefed
   would not have needed (hard rule 3).
4. **Build, test-first.** TDD per §3. Final quality — no placeholders, no TODOs-instead-of-code.
   The conventions are CLAUDE.md's "Conventions" and the rule files that load with the files
   you open; any UI follows hard rule 4 (canon, then DesignOS, else stop and ask).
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
   - [ ] Work log updated: status flip on the front door with its date and model, and the
         journal's one-line note in §4's shape. §4 is where each record goes, the statuses, and
         how a line leaves by date: a build session, which reads the slice, reads it here
6. **Ship.** Push; open the PR. Run the per-PR auto-review and fix or ledger its findings
   (§5 layer 1). UI-touching? → send Beth the Vercel preview link with a plain note of what to
   look at, and wait for her word (§5 layer 2). Review-gated (§5 layer 3)? → stop, set work-log
   status `built, awaiting review`, and tell Beth a fresh `/review` session is next. Otherwise:
   CI green → squash-merge, delete the branch, set status `built`.

## 3. TDD + test policy

**The rule is hard rule 2 in CLAUDE.md**, the project's oldest, which survived the process
change. **How** — what deserves a test and what does not, the test infrastructure, catching
yourself writing implementation first, the per-mutation stats-invalidation rule — is
`.claude/rules/testing-requirements.md`, which loads with code and test files; removing, renaming or
skipping a test is `.claude/rules/test-removal.md`, always loaded.

Where a review layer checks test honesty (§5), it reads the diff against hard rule 2 and those two
files, and **opens `testing-requirements.md` itself**: a diff read with `gh pr diff` opens no code
file, so the file does not load by itself (CLAUDE.md, "Conventions", says what opening counts).

## 4. The work log (`docs/process/work-log.md`)

The project's only memory between sessions. **The front door is small enough to read whole —
20 KB or less (D-55 ②), which `npm run gate` enforces since W-2b (`check:work-log`):** the
rules, the Up-next queue (§1), and one line per live item (`item · status · date · model · PR`),
grouped by stage. Everything else lives where a search
finds it and nothing is told to read it whole.

**Which door reads what** (D-143, W-19), the one home of it: every door reads the front door whole
but `/work-item`. A build session reads its slice instead, which `npm run -s brief <id>` prints
after the brief: the Up-next queue, the item's stage line, the lines naming the item with any
handoff or failure note beside them, and the finished lines due to leave by date (below). The
review doors print a brief with `npm run -s brief:only <id>`, the slice being part of what they
read whole. The slice excuses no session from its close, which still edits the whole file, within
the limit and in the queue's order. A note beside a line is indented deeper than the line, and
runs to the next line opening with `- **` no deeper than it, so a note's own bullets are indented.

What lives elsewhere:

- **A session's dated note is one line** (D-91 ①), at the foot of
  `docs/process/work-log/journal/YYYY-MM.md`, the current month — append-only, never required
  reading. This is the one home of its shape: six parts, in order, **date · model · item · PR ·
  outcome · next row**, as in

  ``- 2026-12-11 · Opus 5.5 · `/work-item W-11` · PR #219 · built · next `/work-item W-12` ``

  The outcome is the status the session left (`built`, `built, awaiting review`, a handoff), and
  a split the size check made follows whichever it is, as `split: <id> queued` (§2 step 3); a
  `/review` session's reads `REVIEW: pass` or `REVIEW: findings` (§5). A look-back keeps its
  own line, `YYYY-MM-DD · LOOK-BACK · …`, whose content is §8's, because `/cleanup` finds the last one by that word. **The long story** (what was measured, tried and
  ruled) goes in the PR description, a review's in its REVIEW block or layer-3 record, a ruling's
  in its drift row; a record that used to need its own notes-only PR rides on the next real one.
  A handoff or failure note (§9) is not a session note, and keeps its own length (archive by
  date, below). Notes already in the journal are records and stay as written.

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
beside its item's line until the resuming session finishes, then moves to the journal verbatim,
at its full length.

Statuses: `queued` → `in progress` → `built` → (`built, awaiting review` → `reviewed`, where §5
requires) → `accepted` (stage sealed after Beth's walkthrough). Updating the log before a
session finishes is CLAUDE.md's "Session discipline"; a session that cannot finish hands off (§9).
_(Created at overhaul step 2, 2026-08-16; reshaped at W-2a, 2026-12-04.)_

## 5. Review policy — four layers + sensitive cores

Merge deploys production, so review happens before merge, in layers (Beth's rulings D-11, D-13,
and D-55 ③ with D-57, which superseded D-03 and built the review fence below). Every layer
consults `docs/process/security-checklist.md` — security review happens
because the process consults that file, never because Beth remembers to ask.

**Layer 1 — every PR: delegated auto-review.** Before any merge, an independent pass reviews
the full diff against `security-checklist.md` and the quality bar: DRY/SOLID/YAGNI/KISS, repo
conventions (`.claude/rules/`), test honesty (§3), and since D-65 the brief's done-when, which
on an ungated PR no one but the builder had checked. Independent means never the builder
re-reading its own diff. **On code it is the same two passes every time** (Beth's ruling D-27),
each run outside the builder's own context — a forked skill or a subagent — which also keeps the
session lean (§9):

1. **`/code-review high`** on the PR — correctness bugs.
2. **The `checklist-reviewer` agent** (`.claude/agents/checklist-reviewer.md`, W-4a; D-55 ③ as
   narrowed by D-57) reads
   the full diff against the brief's done-when, `security-checklist.md`, the quality bar, and
   test honesty — the parts a bug hunt does not cover. The file fixes its model (Opus 5.5), its effort (high) and its tools
   (read and search only), so this pass is the same every time rather than improvised. Hand it
   the diff as a file (`git diff origin/main...HEAD`) and the item's brief, never the builder's
   own account of the change.

**A notes-only PR takes the second pass alone** (Beth's ruling D-91 ③): on notes the two passes
largely repeated each other, and the useful finds came from the checklist pass. Notes means what the
gate's fast path means by it (D-69, whose home is `quality-gates.md`), and the fence asks the
fast path's own script, `scripts/change-scope.sh`, rather than keep a copy of the rule. An answer it
cannot work out is code: both passes.

Each finding is checked against the code before acting on it, then **fixed, ledgered, or
dismissed with one line saying why it is not real** — the bug hunt at `high` errs toward
surfacing, so false alarms are expected and are never "fixed" for the sake of it. All of it goes
on the record in the PR under a line reading exactly

    Layer-1 review — `/code-review high` + checklist pass

or, for a notes-only PR that took the checklist pass alone,

    Layer-1 review — checklist pass alone, notes only

as a heading of its own or a plain line, in the description or a comment. **That line is the
layer-1 record the review fence looks for**; quoted inside a sentence it does not count, and the
second form does not count on code.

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
comments give each family's reason and where it comes from: its ruling, or, for the four
families no numbered ruling names (schema, auth, the math, stats), the overhaul's plan
(`WORKFLOW-OVERHAUL-HANDOFF.md` §3.4) and any unnumbered ruling since. It is not enumerated here or in the `/review`
door: the summaries kept beside it fell behind (D-55 ①, D-76), and a family added to the list
is protected without editing either. Changing it is a gate-config change (drift, Beth's ruling on the record). One link
is gated by convention rather than path: the `build:deploy` line of `package.json` (D-38),
reviewed as if gated whenever a diff touches it.

**The review fence** (item W-3; D-55 ③, D-57). `guard-git.sh` hands every `gh pr merge` to
`merge_guard.py`, which asks GitHub for the PR's changed files and records:

- **Sensitive** (any file, or a renamed file's old name, is on the list): refused when this
  session opened the PR, refused while the PR lacks its layer-1 record, and refused while no PR
  comment carries the layer-3 record **naming the PR's head commit**. A push after the review
  needs a fresh record.
- **Records only** — every file is a record: `docs/process/work-log.md` and its folder, the
  maintenance ledger, `docs/process/work-log-archive.md` and `docs/archive/` (Beth's ruling D-61).
  Passes. Everything that steers a later session (CLAUDE.md, `.claude/`, the protocol, the
  checklist, the build plan, the codebase, domain and design docs) is not a record.
- **Notes only** — `change-scope.sh` reads every file, a renamed file's old name included, as notes
  (D-69, D-91 ③): refused while neither the description nor a comment carries either layer-1
  record. `.claude/` is code there, so no notes-only PR touches a gated path.
- **Other code:** refused while neither the description nor a comment carries the layer-1 record
  of both passes.
- **GitHub cannot say what changed:** refused. The fence never guesses.

**A record counts only from an account with access to the repository** (D-97 ②), which is
public: GitHub's author association `OWNER`, `MEMBER` or `COLLABORATOR` — a comment's author for a
comment, the PR's author for its description. Claude's `adolwyn` comments and PRs read `MEMBER`; a
bot's or a stranger's do not count, so a Dependabot PR's layer-1 record goes in a comment.

So that the PR checked is the PR merged, a merge must name its PR (`gh pr merge <number>`), and a
merge with `-R`, through `gh api` or with `--auto` (which merges later, whatever the head is then)
is refused. A sensitive PR's merge also names the reviewed commit with `--match-head-commit`
(D-98), so GitHub itself refuses it if a push lands between the check and the merge.

"This session opened the PR" is the test, not "this session committed to the branch", so a
reviewer may land a trivial fix and still merge. The note of who opened what is local state in
`.claude/run/pr-openers.tsv` (git-ignored): a PR opened on another machine, or before W-3, has
none, and the layer-3 record alone decides. There is no pass file and nothing for Beth to type.
**What the fence cannot do:** builder and reviewer share one GitHub account, and a record is a
comment any session can write. The fence makes a review impossible to forget, not impossible to
fake; a session that writes a record for work nobody reviewed has broken hard rule 3 in plain
sight. Nor does the notes-only answer see a test main gained after the merging checkout was cut: it greps
that checkout's test files, so such a doc's PR can pass on the checklist record alone, while CI
still runs the test. Nor does a record say which commits a layer-1 review read; only the layer-3 record is tied
to a commit, the head it names. A merge run some way the hook cannot read (a script calling `gh`, a `gh`
alias) is out of its reach: it guards against a session drifting, not one working against Beth.
Dependabot's PRs carry no layer-1 record until the session that reviews them adds one, and the
fence refusing them until then is it working.

**`/review` flow:** fresh session, **Fable lane**, never the session that built the item. Read
the item's brief (read as §2 says), the PR diff, and the cited docs. Check out the branch; run `npm run gate`.
Checklist: ① done-when literally verified ② conventions spot-check on the diff ③ schema change
matches `prisma/schema.prisma` intent and the migration is in the PR ④ tests honest and
sufficient (§3) ⑤ domain facts trace to their source (§7) ⑥ `security-checklist.md` pass over
the diff ⑦ work log/docs current. **Pass, in this order:** ① commit any fix and the work log's
status `reviewed` with its one-line REVIEW note in the journal (§4) to the branch, and push, then
start and read the click-through run (`git-workflow.md`, the before-merge list); ②
post the layer-3 record as a PR comment naming the commit you reviewed and pushed, by its full
40-character hash: `git rev-parse HEAD` in the checkout you read, which must equal `gh pr view
<number> --json headRefOid -q .headRefOid` (if it does not, someone pushed since: review the new
commits first); its line reads exactly

    Layer-3 review — passed in a fresh `/review` session of commit <that hash>

③ squash-merge (`gh pr merge <number> --squash --delete-branch --match-head-commit <that
hash>`). The record names a commit so
that a push after it needs a fresh review (D-97 ②), which is why nothing is committed between ②
and ③. Never posted from the session that built the item. **Findings:** PR comments + a REVIEW block in the PR, pointed to by a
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
one piece, before Beth's walkthrough. Read the stage's briefs (as §2 says), then the full stage diff (every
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

**The rule is CLAUDE.md's "Never assume domain facts"**, always loaded, which also names the
knowledgebase, `docs/domain/`. What this section adds:

- **The scars the rule prevents** are in the backlog: 999.13 (a hardcoded 8m skein length that is
  wrong for Weeks Dye Works, Gentle Art, and Kreinik) and 999.14 (overCount inference
  thresholds).
- **The knowledgebase's topics:** `vocabulary`, `threads`, `beads`, `fabric`,
  `kitting-and-storage`, `chart-files`, `sessions-and-progress`, plus `open-questions.md`, the
  `/stitch-fact` queue tiered by what each gap blocks. `README.md` carries the ID scheme and the
  provenance vocabulary. A session that has Beth's attention should take a question off the
  queue.
- **`/stitch-fact` is the only write path** (Beth's ruling D-12). Beth states a fact; it is
  recorded with provenance. Conflicts with recorded facts become drift rows for her ruling,
  never silent overwrites.

## 8. Beth's doors + the communication contract

These doors exist so Beth can drive everything without reading logs, editing files, or opening
GitHub. Her one-page card of them is `WORKFLOW-REFERENCE.md`, in her language; a session that
changes a door updates the card in the same PR.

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
- **`/stitch-fact`** — the only write path into `docs/domain/`; §7 says how a fact is recorded.
- **`/design-session`** — the design track, **Fable lane**. Beth reacting to variants IS the
  review; her approval makes canon; canon lands in `docs/design/screens/<slug>.md` — **and that
  landing queues a fidelity rebuild item on the build track**. Canon never merges straight into
  code. Full-page variants are shown as private artifact links, never the Claude Design pane
  (the pane crunches pages into unreadable cards — it is for components); every variant shown
  is archived to the "Cross Stitch Tracker" Claude Design project. A session that changes
  `DESIGN.md` also refreshes `.impeccable/design.json` before it ends.
- **`/plan-feature`** — a planning conversation, **Fable lane**: turns a feature wish into
  staged build-plan items with briefs, cited specs, traps, literal done-whens, and domain-fact
  prerequisites.
- **`/walkthrough <stage>`** — the stage-seal ritual (§5): after a clean `/stage-review`, walks
  Beth through what the stage built — plain language, one step at a time; her pass seals the
  stage.

## 9. Session-wide rules (every session, every door)

- **The maintenance ledger** (`docs/process/maintenance-ledger.md`) is where hard rule 7 sends
  a pre-existing wart — a warning, deprecation, flaky behavior, dead code, silent failure, odd
  error — as one list line: date · where · what · noticed-by. The honest sentence is
  "pre-existing — not mine to fix mid-item, logged for `/cleanup`." **The ledger has three states:** **Open** — still owed,
  each row annotated with the item that will close it or why it waits; **Accepted** — Beth
  ruled it not worth work, so no session re-triages it (a _fresh instance_ is still a new row);
  and resolved, which leaves the file verbatim for `docs/archive/maintenance-ledger-resolved.md`
  the same session. Rows are never deleted. **A build session searches the Open list for the
  files and surfaces its item touches** (a path or a component name) and reads the rows that
  match; `/cleanup` is the one door that reads all of it (§8).
- **One item per session, one concern per branch** (CLAUDE.md, "Session discipline";
  `git-workflow.md`). What the branch should not carry has a place: warts to the ledger (above),
  wishes to the backlog, contradictions to drift (§6).
- **Context budget (Beth's ruling D-14).** The target and the delegation rule are CLAUDE.md's
  "Session discipline". In practice the layer-1 auto-review is delegated by design, and the audit
  runs as parallel read-only subagent sweeps. At every natural seam, assess: if the session has been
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
    a split that is not plain (§2 size check: it drops scope, changes what Beth gets, or adds a
    `/review` — a plain split goes ahead and is told at the close), the Vercel
    preview before a UI merge, a test removal, a gate change.
  - **The next step is protected from this session:** a review-gated diff waits for a fresh
    `/review`, and a guard-hook refusal is never something to route around.
  - **The item is finished** — its close-out done (CLAUDE.md, "Session discipline"), the session ends by telling Beth the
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

- **Merges by spoken approval** is §8's contract, its third point.
- **Bleeding-edge library APIs** are hard rule 8; the known footguns are in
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
     to get green converts a visible failure into an invisible one (hard rules 2 and 6).
     Gate-config changes are drift and go to Beth.
  5. _Environment breakage_ (Node, Neon, R2, Vercel): stop build work, restore known-good, log
     it. Dependency upgrades are their own maintenance sessions — a recurring ~monthly work-log
     row (`npm audit` + dependency review), never a side effect of other work.
