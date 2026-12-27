# Git Workflow

> Policy lives in `docs/process/session-protocol.md` §1 (session mechanics) and §5 (the review
> layers that gate a merge). This file is the mechanical detail — the commands and the traps —
> for hard rules 1, 3 and 6 in CLAUDE.md. Where the two disagree, the protocol wins.

## Branches

```bash
git fetch origin main && git checkout -b <branch> origin/main
```

| Branch prefix    | For                       |
| ---------------- | ------------------------- |
| `item/<id>-<slug>` | a `build-plan.md` item  |
| `fix/<slug>`     | a bug                     |
| `chore/<slug>`   | process / maintenance     |
| `docs/<slug>`    | doc-only                  |
| `design/<slug>`  | the design track          |

**One concern per branch.** Anything else you notice goes to the ledger, the backlog or drift
(hard rules 5 and 7), not into the diff.

## GitHub identity — every `gh` command is prefixed

Two `gh` accounts coexist on this machine, and the other one belongs to another project.
**Never run `gh auth switch`.**

```bash
GH_TOKEN=$(gh auth token --user adolwyn) gh <command>
```

Git push and pull need no prefix — they go through **`origin`**. `github-bethallan` is the SSH
*host alias* inside origin's URL, not a remote name, so pushing to it by name fails.

## Commits

A branch commit's message is `type(scope): imperative summary` — `feat`, `fix`, `docs`, `chore`,
`test`, `refactor`. The scope is the build-plan item id when there is one (`feat(F-1): …`); omit
it otherwise (`docs: …`). A PR's title has a shape of its own ("Merging", below). What runs on
commit and on push is in `quality-gates.md`.

## Merging

```bash
GH_TOKEN=$(gh auth token --user adolwyn) gh pr merge <n> --squash --delete-branch
```

A review-gated PR's merge adds `--match-head-commit <the hash its layer-3 record names>` (D-98),
so GitHub refuses it if the head has moved. The PR title becomes the squash commit on main: the
item id, a colon and a plain summary (`F-18: kitting counts each supply line once`), or the type
in the id's place when there is no item (`fix: …`, `docs: …`).

**Before any merge, in order** (protocol §5 — this list is its one always-loaded home):

1. **Every PR** — the delegated auto-review has passed, on the record in the PR. On code it is
   two passes, neither of them the builder re-reading its own diff: `/code-review high`, and the
   `checklist-reviewer` agent (`.claude/agents/checklist-reviewer.md`) reading the diff against
   the brief's done-when, `docs/process/security-checklist.md` and the quality bar. **A notes-only
   PR takes the checklist pass alone** (D-91 ③), notes meaning what `quality-gates.md`'s fast path
   means by it (D-69); each case has its own record line (protocol §5).
2. **UI-touching PRs** — Beth has seen the Vercel preview and given her word.
3. **Review-gated cores** — hard rule 3: a fresh `/review` session merges, never the builder.
4. **Every PR with a preview, Dependabot's included** — the merging session, a `/review` one just
   before its layer-3 record, starts the click-through run on the branch once the last commit is
   pushed, and reads it: never merge past red unread, and a push after it needs a new one (D-128).
   Nothing starts it for you. How: `quality-gates.md`, "The click-through test". **A notes-only PR
   skips this step** (D-137), notes meaning what they mean in step 1.

A stage's end adds the fourth review layer, `/stage-review`.

## The guard hook and the review fence

`.claude/hooks/guard-git.sh` runs as a `PreToolUse` fence and refuses, with a deny message:
bypassing hooks with `--no-verify`, or switching them off with `HUSKY=0` (set for a command or
exported) or by moving `core.hooksPath` off Husky's `.husky/_` (another value, an unset); force-pushes, any push targeting or from main, and
`gh pr merge --admin` or `--auto`. It also carries **the review fence** (protocol §5): `gh pr merge` on a
sensitive PR is refused for the session that opened it and without its layer-3 record naming the
PR's head commit or with a merge that does not name that commit, and on any other change without the
layer-1 record its kind needs: none for the records alone (D-61), the checklist record or the full
one for notes only, the full one for code. **A record counts only from
an account with access to the repository**, which is public: Claude's `adolwyn` comments and PRs do. **Name the PR in every merge** (`gh pr merge <n>`);
one with `-R` or through `gh api` is refused. **Open a PR with `gh pr create` in its own call**:
the hook notes which session opened which branch's PR, and refuses a call that also switches
branch or folder.
**A guard firing is the process working** — work with it, not around it.

The guard reads the commands a call actually runs (`shell_commands.py`, since W-3), so a commit
message, a heredoc or a grep that merely names a forbidden flag passes. The old text-matching
false alarm (maintenance ledger, 2026-08-16) is gone. Code run some other way, a Python script
calling `subprocess` say, is out of its reach by design: the threat it guards against is a session
drifting, not one working against Beth.
