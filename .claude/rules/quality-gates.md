# Quality Gates

> Policy lives in `docs/process/session-protocol.md` §5 (the four review layers) and §9. This
> file is the mechanical detail — what runs, in what order, and what it does not catch — and
> the one always-loaded home for the gate (hard rules 1 and 6 in CLAUDE.md are the rules). What
> each check enforces is in a file of its own that loads with that check's files (below).

## `npm run gate` — exactly what CI runs

```
prisma generate → check:work-log → check:guards → check:scope → check:migrations → format:check → lint → tsc --noEmit → test → build → check:proxy
```

~2.5 min end to end; the test suite itself is ~16s. **`prisma generate` runs first, always**
— without it `tsc` validates against a stale client after any schema change.

Green locally before you push. **One CI step is outside it:** the test-removal check (`gate-test-removals.md`), which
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

## Where each check's detail lives

Each loads by itself when a session opens one of the check's own files (CLAUDE.md, "Conventions",
says what opening counts). Open it directly when you need it without them.

| Detail | File in `.claude/rules/` | Loads with |
| ------ | ------------------------ | ---------- |
| What `check:work-log` enforces | `gate-work-log.md` | the work log, `check-work-log.ts`, `work-log.ts` |
| What `check:guards` enforces | `gate-guards.md` | `.claude/hooks/`, `.claude/settings.json` |
| What `check:scope` enforces | `gate-scope.md` | `change-scope.sh`, its self-test, `vitest.config.ts` |
| CI's own steps | `gate-ci.md` | `.github/workflows/ci.yml`, `package.json` |
| The test-removal check — CI only | `gate-test-removals.md` | `check-test-removals.ts`, `test-removals.ts`, `vitest.config.ts` |
| What `check:migrations` enforces | `gate-migrations.md` | `schema.prisma`, `prisma/migrations/`, the check's files |
| What `check:proxy` enforces | `gate-proxy.md` | `src/proxy.ts`, the check's files |
| What lint mechanically enforces | `gate-lint.md` | any `.ts` or `.tsx` under `src/`, `scripts/`, `prisma/`, `e2e/` |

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
