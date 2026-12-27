---
paths:
  - "docs/process/work-log.md"
  - "scripts/check-work-log.ts"
  - "src/lib/utils/work-log.ts"
  - "src/lib/utils/work-log.test.ts"
---

# Gate detail — `check:work-log`

> Loads when a session opens the work log or its check. The gate's line, the fast path and the rest of the gate
> are in `quality-gates.md`, always loaded.

## What `check:work-log` enforces

**`docs/process/work-log.md` stays at 20 KB or less** (item W-2b, Beth's ruling D-55 ②). Every
door but `/work-item` reads it whole and every session's close edits it (protocol §4), so its size
is paid nearly every session. The step fails past 20,480 bytes, and
its message names the finished lines past 30 days to move to the journal, and the one other usual
cause: a long handoff note. Raising the limit is a gate change. Only the work log blocks; the
start-of-session brief prints the sizes of the other logs it watches (`scripts/README.md` lists
them), with a mark past a threshold.

The parses the brief and the build session's slice (protocol §4) rely on are tested in
`src/lib/utils/work-log.test.ts`, including against the real work log, so a change to the shape of
the Up-next queue or the item lines fails the `test` step.
