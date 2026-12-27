---
paths:
  - ".claude/hooks/**/*"
  - ".claude/settings.json"
---

# Gate detail — `check:guards`

> Loads when a session opens a guard hook or `.claude/settings.json`. The gate's line, the fast path and the rest of the gate
> are in `quality-gates.md`, always loaded.

## What `check:guards` enforces

**The guard hook and the review fence behave as `git-workflow.md` and protocol §1 and §5 say** (item W-3, Beth's rulings
D-55 ③ and D-57). `.claude/hooks/test-guards.sh` feeds `guard-git.sh` the payloads a real Bash call
carries, with GitHub's answers stubbed, and asserts every refusal and every pass: the bypass and
force-push forms, prose that merely names them, each class of PR the merge guard sorts, the note of
who opened a PR, and the hook's wiring in `.claude/settings.json`. Anything that changes a guard
changes `test-guards.sh` in the same PR. It needs `bash`, `git` and `/usr/bin/python3`, all present on
CI's image.
