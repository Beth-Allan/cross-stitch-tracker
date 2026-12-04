# Workflow review — December 2026

_Prepared 2026-12-04 for Beth. Scope: the machinery (tools, rules, skills, hooks, review, CI) — not
the app's code. The codebase review comes next, run with whatever this review settles._

## The short version

- **Why sessions start full.** Three things, all fixable. A labelling bug loads every rule file in
  every session. The files that carry memory between sessions have grown to over a megabyte, half
  of it blank padding. And the startup routine tells each session to read big parts of them.
  Before any code is written, a `/work-item` session spends an estimated 50–100k tokens on reading.
- **Why rules get forgotten.** Of about seventeen important rules, four are enforced by a machine.
  The rest depend on someone remembering. One of them, "sensitive work merges only after a fresh
  review", has nothing at all behind it. The list of sensitive paths isn't read by any tool, and
  merging is pre-approved with no prompt.
- **The good news.** Your horse-database project solved most of this last month: a capped work
  log, a one-kilobyte start-of-session brief, a merge blocked until review, and a CI check that
  refuses a deleted test. Those are proven patterns from your own work, so they come first.
- **Outside skills.** None is worth installing whole except the official Prisma skills. About a
  dozen specific ideas are worth folding into your own doors. Impeccable stays as the one design
  tool.
- **What I need from you:** rulings on the nine decisions at the end. Nothing changes until you
  rule.

---

## 1. Why sessions start full

| Cause                                                                                                                                                                                                                                                                 | Size                                                                       | Fix                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **Rule files mislabelled.** Eight rules are meant to load only when matching code is touched. They use the label `globs:`; Claude Code reads only `paths:` and silently ignores anything else, so all twelve load every session. (Confirmed in the Claude Code docs.) | ~12k tokens, every session                                                 | Rename the label. Five-minute change.                                                              |
| **Formatter padding.** Prettier pads every markdown table to its widest cell, so the log files are mostly spaces. One work-log row is 9,030 characters holding 134 characters of text.                                                                                | Doubles work-log (491 KB → 225 KB of text), ledger (306 → 164 KB), backlog | Stop using wide tables for long rows (lists, one line each), or exclude these files from Prettier. |
| **History never leaves.** The work log only archives when a stage is sealed, and Stages P and F never were. 85% of the work log, 98% of `drift.md` and about half of `build-plan.md` is finished history.                                                             | work-log 491 KB, ledger 306 KB, build-plan 186 KB, drift 121 KB            | Archive by date, not by stage seal; cap the front door in CI (horse-database does 20 KB).          |
| **"Read it whole" instructions.** Protocol §9 says to read the open maintenance ledger whole: 190 KB. The `/work-item` reading list also takes in the product plan (46 KB), ARCHITECTURE (25 KB), INTEGRATIONS (32 KB) and 69 KB of work-log front door.              | Estimated 50–100k tokens before code                                       | A start-of-session brief prints the state; sessions read only their own brief and grep the rest.   |
| **Account extras.** Gmail, Drive, PubMed and Recraft connectors, the Wellness Centre and Topline skills, and long instructions from the artifacts and Chrome tools all load into coding sessions here.                                                                | Small each, adds up                                                        | Switch them off for this project only (a setting; they stay available elsewhere).                  |
| **Impeccable's hooks run in every session.** It adds hooks at session start, after every file edit, and at stop (a 30-second "design deep pass"), even in non-design sessions. What it injects couldn't be inspected.                                                 | Unknown                                                                    | Measure; if it costs, enable it only where design work happens.                                    |

---

## 2. Rules that depend on memory

| Rule                                                     | Today                                                                                                                                                                  |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No bypassing hooks, no force-push, no `--admin` merges   | **Machine** (guard hook). It has gaps: it reads the command's _text_, so `git -C dir push` and `+ref` force-pushes slip through, and docs that mention a flag trip it. |
| Nothing merges red; migrations match the schema          | **Machine** (CI + branch protection)                                                                                                                                   |
| `LinkButton`; `requireAuth` via `auth-guard`             | **Machine** (lint)                                                                                                                                                     |
| Branch first                                             | **Partial**: pushing from main is blocked, committing on main isn't                                                                                                    |
| Failing test first; never delete or weaken a test        | Memory only                                                                                                                                                            |
| Every PR gets an independent review                      | Memory only (followed 19 of the last 20 times)                                                                                                                         |
| Sensitive cores merge only after a fresh `/review`       | **Nothing.** `review-gated-paths.txt` isn't read by any tool, and `settings.json` pre-approves `gh pr merge` with no prompt.                                           |
| You see the preview before a UI merge                    | Memory only                                                                                                                                                            |
| Work log updated before finishing                        | A reminder after each commit; nothing checks                                                                                                                           |
| Stats-refresh test on every data change                  | Memory only (review catches it)                                                                                                                                        |
| Design reference before building UI; domain facts traced | Memory only                                                                                                                                                            |
| Context budget and handoff                               | Memory only                                                                                                                                                            |
| The right model for each job (Fable lane)                | Memory only                                                                                                                                                            |

**Duplication makes it worse.** The same rule is often written in four to fifteen places, and the
copies drift apart. "Update the queue before you finish" appears in 15+ places. The sensitive-path
list has four copies, and two of them have already fallen behind (they're missing the deploy files
and `prisma/catalogues/`). The review layers are described in six places. One rule in one place,
read by a machine where possible, is the fix.

---

## 3. What your other projects already solved

**Copy from horse-database (ffh-horse-database):**

1. Work log capped at 20 KB **by CI**, one line per item ("built — PR #n"), with history in monthly
   journal files and drift kept to open rows plus the last ten rulings. Its front door is 7 KB.
   (`scripts/check-conventions.sh`, protocol §4.)
2. A ~1 KB **session-start brief** (hook): branch, open PRs and their CI state, the next queue row,
   open drift count. It replaces reading the log. (`.claude/hooks/session-status.sh`.)
3. **Merge blocked** until the review has happened, enforced by a hook on the merge command.
   (`.claude/hooks/guard-merge.sh`.)
4. **Guards that understand the command** rather than matching its text, with their own self-tests
   in CI. (`.claude/hooks/shell_commands.py`, `test-guards.sh`.)
5. CI refuses a **deleted or skipped test** unless the commit quotes your approval.
   (`scripts/check-test-removals.py`.) That turns hard rule 2 into a machine rule.
6. **Docs-only changes skip the 2.5-minute gate.** 160 of its 300 PRs were notes-only.
7. **Model and effort on every queue row**, printed by the start brief.

**Copy from TopLineSim:**

1. Rules scoped with the correct `paths:` label.
2. **Reviewer agent files with the model pinned** (`model: opus`, read-only tools, turn limit), so a
   review is the same every time instead of improvised. (`.claude/agents/fix-reviewer.md`.)
3. A GitHub-side "second look" review that runs on every PR without a Claude session remembering
   to start it. (`.github/workflows/second-look.yml`.) It's optional because it needs an API key
   and costs a little per PR.
4. **gitleaks** secret scanning, GitHub Actions pinned to exact versions, and a rule that blocks
   Claude from reading `.env` files. This repo has a `.env.preview-db.local` at its root and no
   such block.
5. **`/retro`**: a monthly look back that proposes at most three changes, **one of which must be a
   removal**, so the process can't keep growing.

**Don't copy:** TopLineSim's logs (worse than ours: 454 KB and 965 KB), its 20–30 KB skills, the
16 KB of library boilerplate in horse-database's CLAUDE.md, or horse-database's one-time
unlock-file dance for merging, which sometimes made you type commands yourself. TopLineSim's own
retro found process commits outnumbering game commits three to one, and 54 of your last 129
messages there were a bare "yes". The goal here is **less prose and more machine**, not more
doors.

---

## 4. What the model guides say

From Anthropic's guides for Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5, plus the general
best-practices page.

- **"Never" is taken literally, and caution piles up.** Fable treats "never" as absolute, and
  instruction files collect cautions that keep firing after their reason has gone, which leads to
  needless asking. Write each rule once, plainly, **with its reason and its scope**. Drop the bold
  "Hard rules" and capitals; the guides say emphatic wording now causes over-triggering. Name the
  routine steps that need no approval (branch, gate, commit, push to a branch) and keep explicit
  stops only for the risky ones (merge, schema, deploy).
- **A fresh session beats a squeezed one.** New models rebuild state well from files when told
  exactly what to read first. That is the start-of-session brief.
- **Model jobs.**
  - **Opus 5.5** is "strongest on multistep work in a real repository" and better at code review
    ("more bugs caught … and fewer false alarms").
  - **Fable 5.2** is best at planning, orchestrating and the hardest unattended work.
  - **Sonnet 5.5** suits well-specified smaller work and research helpers.
  - **Haiku 5.5** suits short lookups.
  - Avoid the top effort settings unless they're shown to help.
- **Reviewers.** Give a reviewer the diff and the brief, never the builder's conclusions. Have it
  read the diff itself (Fable's PR summaries "often left out small changes"). Ask it to report, not
  fix, and to say what it didn't check.
- **Finish properly.** A "done" needs a real check that exercises the change. If a check couldn't
  run, the session says which one and why.
- **No over-building.** "The right amount of complexity is the minimum needed." Extras get
  mentioned at the end, not built.
- **Ownership trade-off.** Telling Fable "you own this code long-term" makes it tidy up instead of
  piling on (from under 10% of runs to about 75%). It also raises usage 70–80% and adds unrequested
  changes. Use it for cleanup items, not routine ones.
- **UI.** "Avoid the AI look" doesn't work. Naming the specific patterns to avoid does, and that's
  what Impeccable and design canon are for.

---

## 5. Skills and plugins — verdicts

| Repo                                   | Verdict                     | Why / what to take                                                                                                                                                                                                                                                                      |
| -------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **pbakaus/impeccable**                 | **Keep**                    | Already your design tool; covers critique, audit, polish, accessibility, UX copy and DESIGN.md. Check what its always-on hooks cost (§1).                                                                                                                                               |
| **prisma/skills** (official)           | **Adopt** 3 skills          | `prisma-client-api`, `prisma-upgrade-v7`, `prisma-postgres`. Official, small, no hooks. They directly address "training data is wrong for Prisma 7".                                                                                                                                    |
| mattpocock/skills                      | Borrow                      | **TDD rules**: test at agreed seams, no tautological tests, expected values from an independent source. The **two-reviewer code review** (one for standards, one for spec, each fresh). `handoff`. `grill-with-docs` as a model for `/plan-feature`.                                    |
| obra/superpowers                       | Borrow ideas, don't install | "No completion claims without fresh verification evidence." Reviewers get the diff and a brief, never the session's history. Installing it would add a second process authority, and its every-session hook is written in the "ABSOLUTELY MUST" style the guides warn against.          |
| garrytan/gstack                        | Borrow one idea             | A **Stop hook that won't let a review session finish until the review's output exists.** Its own data: specialist reviewers ran in 42 of 66 sessions only after the hook stepped in. The toolkit itself is too heavy and rewrites global settings.                                      |
| dietrichgebert/ponytail                | Borrow ideas                | The **smallest-complete-change ladder**: reuse existing code, then the standard library, then an installed package, then the minimum new code, never cutting validation, security or accessibility. A "shortcut: limit, when to upgrade" comment. Its hooks are invasive, so skip them. |
| trailofbits/skills                     | Borrow + periodic           | The **differential-review** method for sensitive reviews: count the callers of changed code, check that the changed lines are covered by tests. Run `supply-chain-risk-auditor` now and then, after reading it first.                                                                   |
| vercel-labs/agent-skills               | Borrow                      | `react-best-practices` as a `/stage-review` reference. `web-design-guidelines` as a cheap on-demand UI checklist (forms, focus, touch, Safari details). _The two research passes disagreed on whether it fetches rules live; verify that and its licence before installing._            |
| blader/humanizer                       | Borrow ~1 KB                | Its list of "AI writing tells", folded into PR and doc guidance and the plain-language contract. The 33 KB skill itself isn't needed.                                                                                                                                                   |
| cloudflare/security-audit-skill        | Occasional deep audit       | Multi-agent and thorough. Run it per stage or quarterly, and after auth or upload changes, in its own session, not per PR. Read it before installing.                                                                                                                                   |
| multica-ai/andrej-karpathy-skills      | Skip                        | No licence, and 90% already covered. Keep one line: "every changed line traces to the request".                                                                                                                                                                                         |
| nextlevelbuilder/ui-ux-pro-max-skill   | Skip                        | Picks styles and palettes from a catalogue, which pushes toward generic choices and competes with Impeccable and your canon. Ships unaudited Python.                                                                                                                                    |
| leonxlnx/taste-skill                   | Skip                        | Built for marketing websites. It installs a Stop hook that runs a large script for up to 10 minutes, scanning home folders: a security and speed risk.                                                                                                                                  |
| heydamir/unslop                        | Skip                        | Despite the name it's a UI tool, not a writing one, and it duplicates Impeccable.                                                                                                                                                                                                       |
| anthropics/skills `frontend-design`    | Skip                        | Duplicates Impeccable.                                                                                                                                                                                                                                                                  |
| ayghri/i-have-adhd                     | Remove or leave dormant     | Installed, but switched off (costs nothing). Your plain-language contract is stricter and fits you better: it's written for a non-technical reader, not a developer.                                                                                                                    |
| anthropics/claude-code-security-review | Not now                     | A GitHub Action that reviews every PR for security, billed per PR to an API key. It overlaps the in-session review. Reconsider alongside TopLineSim's "second look".                                                                                                                    |

---

## 6. Security and quality checks for the workflow

These are the checks the workflow should run. Adding any of them to the gate or CI is a gate change,
so each gets a drift row and your ruling.

**On every PR (fast, quiet):**

- The existing gate.
- **gitleaks** (secret scanning; GitHub's own is a paid add-on for private repos).
- **osv-scanner** for known-vulnerable packages. It reports, but doesn't block for advisories that
  existed before the PR.
- **knip** (dead code and unused packages), once a one-time cleanup is done.
- A small **dependency-cruiser** ruleset (e.g. components must not import server-only code).
- GitHub Actions pinned to exact versions.
- **vitest-axe** accessibility checks on key components.
- The test-removal check.
- The docs-only fast path.

**Nightly or weekly (scheduled):**

- Nightly vulnerability scan.
- A Playwright smoke test of 5–8 real clicks (log in, open a chart, add a chart, upload a file) with
  accessibility checks, run against the preview.
- Weekly duplication report (**jscpd**).
- **Stryker** mutation testing on the skein and fabric calculators only. This shows whether the
  tests would actually catch a wrong number.
- A Lighthouse speed check with loose budgets.
- A nightly database backup to R2.

**Dependencies:**

- Keep Dependabot, matching your other projects, but monthly and grouped (Next/React, Prisma,
  Auth.js, test tools).
- Add a **3–7 day "cooldown"** so a brand-new release, the usual vector for poisoned packages,
  waits before arriving.
- Nothing auto-merges, because merging deploys.

**Review checklist** (OWASP Top 10 2025 and CWE Top 25 2025, mapped to this stack):

- Every action checks login **and** ownership. Missing authorisation tops both lists.
- No raw SQL and no `dangerouslySetInnerHTML`.
- Storage keys are generated on the server, with size and type caps on uploads.
- No secrets in the browser bundle.
- Error messages don't leak internals.
- Security headers, with a Content-Security-Policy set in report-only mode first.
- A few of these become lint or Semgrep rules so a machine checks them.

**Data safety:**

- Check which Neon plan you're on. The free plan's restore window may be as short as six hours,
  which is thin for 500+ charts.
- Either a paid window of 7 days or more, or a nightly export to R2 kept for 30 days.
- A **restore drill** every quarter: restore a copy, count the rows, open the app.
- Expire abandoned R2 uploads.

**Skip as overkill for a single-user app:** CodeQL (paid for private repos), Socket.dev, paid visual
regression, mutation testing beyond the calculators, Lighthouse as a blocking check.

---

## 7. The proposed shape

1. **A small, true core.**
   - CLAUDE.md of 150 lines or fewer, in plain "rule, reason, scope" style.
   - Rules scoped with `paths:` so they load only when relevant.
   - **Each rule written once**, in one home. The sensitive-path list lives in one file that a hook
     actually reads.
2. **A start-of-session brief instead of reading logs.** A hook prints about 1 KB: branch, open PRs,
   CI state, the next queue row with its model and effort, and open decisions. Sessions then read
   only their own item's brief and search for anything else.
3. **Logs that stay small automatically.**
   - Work log capped by CI.
   - One line per item, with the story in the PR.
   - Finished history moves to monthly archive files.
   - Drift keeps open rows plus the last ten rulings.
   - The ledger keeps open rows only, each short.
   - Finished briefs move out of the build plan.
   - No "read it whole" instructions anywhere.
4. **Reviews that can't be skipped.**
   - Reviewer agents with pinned models: standards, spec and security reviewers, each getting the
     diff and brief only.
   - A merge guard refuses `gh pr merge` unless the PR records its review, and for sensitive paths
     a fresh-session `/review`.
   - A Stop hook won't let `/review` end without its verdict.
   - The guard reads the actual command, not its text, and is self-tested in CI.
5. **Hard rules backed by CI**: the test-removal check, secret scanning, the vulnerability scan, dead
   code, accessibility checks, and pinned actions.
6. **Model routing on every queue row:**
   - Opus 5.5 at medium to build.
   - Opus 5.5 at high for review helpers.
   - Fable 5.2 at high for `/review` of sensitive cores, `/plan-feature`, `/stage-review` and
     design.
   - Sonnet 5.5 for research helpers.
   - Haiku 5.5 for lookups.
7. **Your doors stay; they get thinner.** Same words to type. Each door does less reading and more
   checking.
8. **A monthly `/retro`** that must propose one removal, so the process doesn't regrow.

---

## 8. Decisions for you

Each has a recommendation. You can say "yes to all", or pick.

1. **The overall shape in §7.** _Recommend yes._ It keeps your custom doors and replaces "remember
   to" with "can't skip".
2. **Slim the logs and cap the work log in CI.** History moves to archive files and nothing is
   deleted. The cap is a gate change. _Recommend yes._ This is the biggest context saving.
3. **Make reviews unskippable.** Pinned reviewer agents plus a merge guard and a Stop-hook contract.
   _Recommend yes, starting with the local guard._ Add a GitHub-side review only if the guard turns
   out to leak; that one costs a little per PR.
4. **The model routing in §7.6.** _Recommend yes._
5. **Skills.** Install the three official Prisma skills, fold the borrowed ideas from §5 into our own
   doors and rules, and install nothing else whole. _Recommend yes._
6. **The security and quality checks in §6.** Added in stages, each with its own drift row.
   _Recommend yes._
7. **Data safety.** Check the Neon plan, add a nightly backup and a quarterly restore drill.
   _Recommend yes._ It's the one area where a mistake could lose your data.
8. **Tidy what loads in this project.** Switch off the unrelated connectors and skills here, remove
   the dormant ADHD plugin, and measure Impeccable's hooks before deciding on them. _Recommend yes._
9. **Order of work.** _Recommend the order below,_ with W-1 to W-3 before C-1a, because they make
   every later session cheaper and safer.

## 9. Suggested order of work

Each is one session and one PR, at about 50k tokens or less.

| Item | What                                                                                                                             | Effect                                   |
| ---- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| W-1  | Quick wins: `paths:` labels, Prettier padding, connector tidy, `.env` read block, remove the stale CLAUDE.md note                | ~15–20k tokens off every session at once |
| W-2  | Log restructure, CI size cap, start-of-session brief                                                                             | Ends the 50–100k reading cost            |
| W-3  | Review machinery: reviewer agents, merge guard, Stop contract, one sensitive-path list, guard rewrite with self-tests            | Reviews can't be skipped                 |
| W-4  | Rewrite CLAUDE.md, rules, protocol and doors in the guides' style; remove duplicates; fold in borrowed ideas; Prisma skills      | Fewer forgotten rules                    |
| W-5  | CI additions: test-removal check, docs-only path, gitleaks, osv-scanner, pinned actions, Dependabot cooldown and groups          | Security and test honesty by machine     |
| W-6  | Code-health and UI checks: knip, jscpd, complexity, dependency-cruiser, vitest-axe, Playwright smoke, Stryker on the calculators | Ready for the codebase review            |
| W-7  | Data safety: Neon window, nightly backup, restore drill                                                                          | Your data is recoverable                 |
| —    | **Codebase review**, run with the machinery above; then C-1a                                                                     |                                          |

_Sources: seven research passes on 2026-12-04, covering this repo's machinery, ffh-horse-database and
TopLineSim, the four model prompting guides, the Claude Code docs, and the listed skill repos and
security references. Star counts and prices change; anything marked "verify" was not confirmed
first-hand._
