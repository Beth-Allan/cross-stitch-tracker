# scripts/

Helpers outside the app. Nothing here is imported by the app or runs in the build or a deploy.
Two run as process machinery (W-2b): `check-work-log.ts` is a step of `npm run gate`, and
`session-brief.ts` is the start-of-session brief, run by `.claude/hooks/session-brief.sh`. Their
decisions live in `src/lib/utils/work-log.ts`, which is tested.

| File                         | What it is                                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check-work-log.ts`          | Gate step `check:work-log` — fails when `docs/process/work-log.md` passes 20 KB, and says what to move.                                                                   |
| `session-brief.ts`           | The start-of-session brief: branch, open PRs, queue row 1 and its lane, drift, security alerts, log sizes. `SESSION_BRIEF_OFFLINE=1` skips GitHub.                        |
| `generate-icons.mjs`         | Build helper — regenerates the PWA icon set. Re-run when the source icon changes.                                                                                         |
| `migrate-working-copies.sql` | **History, already run.** Moved `Chart.digitalWorkingCopyUrl` into `ChartFile` rows before that column was dropped. Idempotent; kept for the record, not to be run again. |

Schema migrations do **not** live here — they are Prisma's, in `prisma/migrations/`.
