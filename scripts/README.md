# scripts/

Helpers outside the app. Nothing here is imported by the app or runs in the build or a deploy.
Five run as process machinery. `check-work-log.ts` is a step of `npm run gate`, and
`session-brief.ts` is the start-of-session brief, run by `.claude/hooks/session-brief.sh` (W-2b);
their decisions live in `src/lib/utils/work-log.ts`, which is tested. `change-scope.sh` decides
whether a change is notes only and may take the fast path, an answer the merge fence also uses to
decide whether layer 1 is the checklist pass alone (D-91 ③), and `test-change-scope.sh` is its
self-test (W-5b); both are review-gated (D-70). `check-test-removals.ts` is the test-removal check
CI runs on a pull request (W-5c); its decisions live in `src/lib/utils/test-removals.ts`, tested
beside it, and all three files are review-gated (D-71).

| File                         | What it is                                                                                                                                                                                                                                                                         |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check-work-log.ts`          | Gate step `check:work-log` — fails when `docs/process/work-log.md` passes 20 KB, and says what to move.                                                                                                                                                                            |
| `change-scope.sh`            | Prints `code=false` when every changed file is notes, so pre-push and CI run `npm run gate:notes` instead of the gate, and the merge fence takes the checklist pass alone; anything it cannot work out is `code=true`.                                                             |
| `test-change-scope.sh`       | Gate step `check:scope`, and a CI step of its own — the self-test of `change-scope.sh`.                                                                                                                                                                                            |
| `check-test-removals.ts`     | A CI step on pull requests, and `npm run check:removals` locally — refuses a deleted, renamed or skipped test unless a commit's `Test-Removal-Approved:` trailer quotes Beth.                                                                                                      |
| `session-brief.ts`           | The start-of-session brief: branch, open PRs, queue row 1 and its lane, Node against `.nvmrc`, drift, security alerts, and the sizes of the work log, drift, notes, backlog and ledger (not the journal, which nothing reads whole: D-91). `SESSION_BRIEF_OFFLINE=1` skips GitHub. |
| `generate-icons.mjs`         | Build helper — regenerates the PWA icon set. Re-run when the source icon changes.                                                                                                                                                                                                  |
| `migrate-working-copies.sql` | **History, already run.** Moved `Chart.digitalWorkingCopyUrl` into `ChartFile` rows before that column was dropped. Idempotent; kept for the record, not to be run again.                                                                                                          |

Schema migrations do **not** live here — they are Prisma's, in `prisma/migrations/`.
