# Quality Gates

> Policy lives in `docs/process/session-protocol.md` §5 (the four review layers) and §9. This
> file is the mechanical detail — what runs, in what order, and what it does not catch — and
> the one always-loaded home for the gate (hard rules 1 and 6 in CLAUDE.md are the rules).

## `npm run gate` — exactly what CI runs

```
prisma generate → check:work-log → check:guards → check:scope → check:migrations → format:check → lint → tsc --noEmit → test → build → check:proxy
```

~2.5 min end to end; the test suite itself is ~16s. **`prisma generate` runs first, always**
— without it `tsc` validates against a stale client after any schema change.

Green locally before you push. **One CI step is outside it:** the test-removal check (below), which
`npm run check:removals` runs locally. CI runs the same invocation as a required check on main, enforced
for admins too, which is what holds "nothing merges red".

## The notes-only fast path — `npm run gate:notes`

```
check:work-log → format:check → vitest run src/lib/utils/work-log.test.ts
```

**A change whose every file is notes runs this instead of the gate, in pre-push and in CI alike**
(item W-5b; Beth's rulings D-58 and D-69). About six seconds. Notes are Markdown under `docs/` or
at the top level, unless a test may read the file: only the full gate runs that test. A test may
read it when, outside a comment, it names the file (the name alone, so a path built from parts
counts) or, for a doc under `docs/`, the `docs` folder itself as a quoted or relative path. The
fast path's own test is the exception. The three steps are what a notes-only change can still
break: the work log's 20 KB limit, Prettier's formatting of Markdown, and the parse of the real
work log. Anything else, `.claude/` included, runs the whole gate.

`scripts/change-scope.sh` decides, from the branch's files against `origin/main` plus anything
uncommitted (pre-push) or from the PR's merge commit (CI). Its answer fails safe: a list it cannot
work out runs everything, and it reads a rename as a delete and an add, so code moved into `docs/`
is still code. It judges the checked-out branch, so pre-push runs the whole gate for a push of
anything else. It and its self-test are review-gated (D-70), because a wrong answer switches the
gate off for code, and, since the merge fence asks it too, cuts layer 1 to one pass (D-91 ③): what a
notes-only PR's review is lives in `git-workflow.md`'s before-merge list and protocol §5.

## Git hooks are live

- **pre-commit** — `lint-staged`
- **pre-push** — `npm run gate`, or `npm run gate:notes` for a notes-only branch (above). **It
  refuses first when Node is not the version `.nvmrc` names** (D-97 ④): a window keeps the `PATH`
  it opened with, so one opened before a Node change would test one version here and another in
  CI. The start-of-session brief marks the same mismatch on its `node` line.

The guard that refuses bypass flags and force-pushes is in `git-workflow.md`.

## What `check:work-log` enforces

**`docs/process/work-log.md` stays at 20 KB or less** (item W-2b, Beth's ruling D-55 ②). Every
session reads it whole, so its size is paid every session. The step fails past 20,480 bytes, and
its message names the finished lines past 30 days to move to the journal, and the one other usual
cause: a long handoff note. Raising the limit is a gate change. Only the work log blocks; the
start-of-session brief prints the sizes of the other logs it watches (`scripts/README.md` lists
them), with a mark past a threshold.

The parse the brief relies on is tested in `src/lib/utils/work-log.test.ts`, including against the
real work log, so a change to the Up-next queue's shape fails the `test` step.

## What `check:guards` enforces

**The guard hook and the review fence behave as `git-workflow.md` and protocol §1 and §5 say** (item W-3, Beth's rulings
D-55 ③ and D-57). `.claude/hooks/test-guards.sh` feeds `guard-git.sh` the payloads a real Bash call
carries, with GitHub's answers stubbed, and asserts every refusal and every pass: the bypass and
force-push forms, prose that merely names them, each class of PR the merge guard sorts, the note of
who opened a PR, and the hook's wiring in `.claude/settings.json`. Anything that changes a guard
changes this file in the same PR. It needs `bash`, `git` and `/usr/bin/python3`, all present on
CI's image.

## What `check:scope` enforces

**The notes-only decision behaves as the fast path above says** (item W-5b). `scripts/test-change-scope.sh`
classifies this repo's own files (the work log and the build plan are notes; `.claude/`, the
workflow and the lockfile are code), builds a throwaway repo for the cases that need commits (a doc
a test reads, code moved into `docs/`, an uncommitted edit on a notes-only branch, an unknown
commit), checks that `gate:notes` runs exactly the tests the script trusts, and holds the script's
test-file patterns to Vitest's `include`: a file pattern Vitest runs that the script does not
search fails it.

## CI's own steps

CI (`.github/workflows/ci.yml`) works out the change's scope first, then runs `npm run gate:notes`
for a notes-only PR and, for anything else, the two self-tests as steps of their own, the
test-removal check on a pull request (below), `npm run gate`, and then the proxy build check again
over the build the gate left (below). The self-tests run twice in that case on purpose: their own steps are in the
review-gated workflow file, so dropping one from the ungated `gate` line of `package.json` cannot
stop CI running it (D-62, D-70). It is one job, so `build`, the required check, reports on every PR.
Each Action is pinned to a full commit SHA with its version as a comment, which Dependabot updates
together, and the job's token reads the repository and nothing else.

## The test-removal check — CI only

**A pull request that deletes, renames or skips a test fails unless one of its commits carries a
`Test-Removal-Approved:` trailer** (item W-5c; Beth's rulings D-58 ① and D-71). It is hard rule 2
by machine; how to record an approval is in `testing-requirements.md`. CI runs it on every pull
request in the code path, before the gate, over the PR's merge commit; the checkout fetches the
whole history for the PR's own commits. **The step calls the script itself, not through
`package.json`**, which is not review-gated (the same reason as D-62). It is not a step of `npm
run gate`, whose CI run has no `origin/main`, so pre-push does not run it: `npm run
check:removals` runs it locally against `origin/main`, after a `git fetch`, since a stale
`origin/main` lets main's own commits into the range.

It reads every test file the change touches with the TypeScript compiler
(`src/lib/utils/test-removals.ts`, tested beside it). **A test is matched by its title, not its
place**: one moved to another file keeps its title and passes, and a renamed one is a removal
(D-71). An `it.each` or `test.each` table counts once per row when the file holds it as an array
literal, there or in a `const`; a title built at run time (a loop's `it(c.name, …)`) counts once. A test file counts only
where Vitest runs it, `src/**/*.test.ts(x)`, which a test pins against `vitest.config.ts`, so a
file moved elsewhere loses its tests. A skip is any `.skip`, `.todo`, `.skipIf`, `.runIf`,
`.only`, `.fails`, `x`-prefixed call, truthy option of those names, or a `skip()` the test takes
from its own context, each counted against the test or group it skips. A file git cannot read
stops the check ("could not tell") rather than reading as empty.

**What it cannot see:** a loosened assertion; a row taken from a table it cannot count (one built
by a function or kept in another file, a tagged-template table, a `describe.each` table, a `.for`
table) or a case taken from a loop; a test moved into a group that is already skipped (the skip
is counted against the group); a common title such as
"renders" that vanishes from one touched file and appears in another; and whether the quoted words
are Beth's. **One trailer approves every removal in its PR**, so the reviewer reads the list the
check prints against the quote. Those are the reviewer's. The dry run over the 100 changes merged before it
(2026-12-05) would have refused 17, none since #155. The script, its logic and the logic's test are
review-gated (D-71).

## What `check:migrations` enforces

**Replaying `prisma/migrations/` from empty must build what `schema.prisma` describes** (item R-3,
Beth's ruling D-39). Deploys apply migrations, so a schema edit with no migration would otherwise
pass every step, merge, and leave production's code asking for a column the database does not have.
It fails on any difference Prisma's schema can express, in either direction, and on a migration that
cannot run on an empty database.

**A green check does not say the migrations are right.** It cannot see what `schema.prisma` has no
words for (a check constraint, a view, a partial index), what a migration does to data, or an edit to
a migration that has already run, because a replay from empty cannot tell that from a new one. That
last one is the same failure from another door: production never reruns the file, so the column never
arrives. `prisma/migrations/` being review-gated is what covers it.

`prisma migrate diff` needs a real Postgres to replay into, and neither machine has one to spare, so
`prisma/check-migrations.ts` starts `@prisma/dev`'s embedded Postgres in-process. That is what keeps
the check inside the one invocation, with no Docker and no service container, and CI and pre-push
identical. It has its own config, `prisma/check-migrations.config.ts`, which names only that
throwaway database: Prisma wipes what it replays into, so `prisma.config.ts` must never take part.
The time limit lives on its own thread for the same in-process reason: the database shares the main
one, so a statement that never returns would stop a timer there too.
A real migration file is still written against a throwaway Postgres (`docs/INTEGRATIONS.md`).

## What `check:proxy` enforces

**The finished build holds the proxy, the outer sign-in fence** (item W-16; Beth's rulings D-109
and D-110). Next reads `proxy.ts` only beside the `app` folder, here `src/`, and skips a file
anywhere else without a word: at the repo root it never ran, from the day it was written until
2026-12-15. `src/__tests__/proxy-location.test.ts` holds the file to the place Next's docs name;
this step reads what Next actually built, so a Next release that moves the rule again fails too.
It runs after `build` because it reads `.next/`.

`scripts/check-proxy-build.ts` hands two of the build's files to `src/lib/utils/proxy-build-check.ts`,
tested beside it. In Next 16.4.6 a Node-runtime proxy, the default, is recorded under `/_middleware`
in `.next/server/functions-config-manifest.json`; an Edge-runtime one is recorded under
`middleware["/"]` in `middleware-manifest.json`, which is empty otherwise. **Either passes; reading
the second alone would pass a missing fence.** A proxy recorded with no matchers fails, since it
runs on no request, and so does a missing or unreadable file ("could not tell"): a Next release
that renames either file fails the gate rather than passing it, and the fix is to read
`node_modules/next` on the day. **What it cannot see:** what the proxy does. A matcher that skips
a page, or an `authorized` callback that lets every request through, builds exactly like a working
fence; those stay the review layers' (the security checklist, §2).

It is also a CI step of its own, after the gate, called directly so dropping it from the ungated
`gate` line cannot stop CI running it (D-62's reasoning). Vercel's `build:deploy` does not run it
(D-110): CI builds and checks the same commit before any merge. The script, its logic and the
logic's test, and the place test, are review-gated (D-110).

## What lint mechanically enforces

- the `LinkButton` convention: `Button render={<Link>}` is a lint error (`no-restricted-syntax`)
- importing `@/lib/auth` inside action files is banned — use `@/lib/auth-guard`
  (`no-restricted-imports`)
- **a warning fails the step.** `npm run lint` is `eslint --max-warnings 0` since P14
  (2026-08-20), so there is no longer a tier of findings that passes. The count reached zero
  before the flip, and **a new warning is now a red gate.** Note where that bites: **pre-push and
  CI**, which run `npm run lint`. `lint-staged` still runs a bare `eslint --fix`, so **`git
  commit` itself does not stop a warning** — deliberate, so a WIP handoff commit (protocol §9)
  is never blocked.

Two rule configurations carry their reasoning in `eslint.config.mjs` and are not re-litigated
per session: an **`_` prefix means deliberately unused** (`_userId`, `{ photoKey: _, ...rest }`),
and **`@next/next/no-img-element` is off**, because images here are either a presigned R2 URL
that expires in an hour or a local `blob:` preview — `next/image`'s optimizer can transform
neither, and the shrinking happens at upload (`processAndStoreImage`), not at render. Both are
Beth's rulings, 2026-08-20.

## The click-through test — a report, never a gate

**Once per change that is not notes-only (D-137), just before merging, the merging session starts it**
(item W-17; Beth's ruling D-128). Nothing starts it by itself, neither a push nor a finished preview,
because each run spends the free plan's Active CPU (`docs/INTEGRATIONS.md`, CI/CD & Deployment). When
it comes in the merge is `git-workflow.md`'s before-merge list. With the last commit pushed:

```bash
GH_TOKEN=$(gh auth token --user adolwyn) gh workflow run click-through.yml --ref <the PR's branch>
GH_TOKEN=$(gh auth token --user adolwyn) gh run watch <run id> --exit-status
```

The first prints the run's address, which ends in its id.
`.github/workflows/click-through.yml` then finds the preview Vercel built for that branch's newest
commit, waiting up to ten minutes for it to finish, signs in with the preview-only test login and
clicks through the app in WebKit (item W-6b; Beth's rulings D-58 and D-72): opens a chart and the
stats page, adds a chart with a working-copy file, deletes it through the app, and deletes any test
chart a failed run left. It takes about two minutes once the preview is up. **It is not a
required check** (D-58: blocking is a later gate change for Beth), and it is not in `npm run gate`: it
needs a deployed preview and the GitHub secret, so it never runs locally by default (`e2e/`,
`playwright.config.ts`).

**It vouches for one commit, the one it was started on.** GitHub leaves a run started by hand out of
a PR's checks, so the run's second job posts the result to the commit when it ends: `gh pr checks
<n>` then lists **click-through**, linked to the run. No such line means no run has finished on the
PR's newest commit, because none was started or a push came after it: start it. Nothing else notices a forgotten run; the merge fence does not ask.
**A branch cut before W-17 merged still carries the old file**: every push to it runs the test by
itself, and starting one by hand is refused for want of a `workflow_dispatch` trigger. Bring main into
it first (a Dependabot PR: comment `@dependabot rebase`).

**A merging session reads it before merging, and never merges past red unread.** Its log prints
each step's title and a one-line reason, and no page text beyond the form's own messages, with
anything in quotation marks dropped (the repository and its logs are public). Red at "Find this
commit's preview" is no test at all: the preview did not build, or was not ready in time, or the run
was started on main, and its one line says which. Red with "held off by the rate limit" is five
sign-ins to the test address from the run's own network address within the cooldown, not a broken
preview: re-run it. Any other red step is a preview broken in a way the gate
missed, the thing it exists to catch: fix it in the PR if the PR caused it, or route it (`/broken`,
the ledger) if main already fails the same way. A clean-up step that fails means a test chart is
left in the `preview` copy; the next run deletes it, and says so if it cannot. One runs at a time, so
a run that sits **pending** is waiting its turn behind another PR's.

## What the gate does not check

Design fidelity, seam-level coherence, test *honesty*, and security posture. Those belong to the
review layers (protocol §5), whose before-merge list is in `git-workflow.md`.

## Changing the gate

Hard rule 6 covers it. What counts as a gate-config change: adding, removing, or loosening a gate
step. One addition is already planned — a grep banning
raw Tailwind colour scales outside an allowlist, which joins the gate when the design track's
token swap (item D-1) lands.
