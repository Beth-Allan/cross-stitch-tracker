---
paths:
  - "scripts/change-scope.sh"
  - "scripts/test-change-scope.sh"
  - "vitest.config.ts"
---

# Gate detail — `check:scope`

> Loads when a session opens `change-scope.sh`, its self-test or `vitest.config.ts`. The gate's line, the fast path and the rest of the gate
> are in `quality-gates.md`, always loaded.

## What `check:scope` enforces

**The notes-only decision behaves as `quality-gates.md`'s fast path says** (item W-5b). `scripts/test-change-scope.sh`
classifies this repo's own files (the work log and the build plan are notes; `.claude/`, the
workflow and the lockfile are code), builds a throwaway repo for the cases that need commits (a doc
a test reads, code moved into `docs/`, an uncommitted edit on a notes-only branch, an unknown
commit), checks that `gate:notes` runs exactly the tests the script trusts, and holds the script's
test-file patterns to Vitest's `include`: a file pattern Vitest runs that the script does not
search fails it.
