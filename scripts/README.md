# scripts/

Helpers outside the app. Nothing here is imported by the app or runs in the build or a deploy.
Seven run as process machinery. `check-work-log.ts` is a step of `npm run gate`, and
`session-brief.ts` is the start-of-session brief, run by `.claude/hooks/session-brief.sh` (W-2b);
their decisions live in `src/lib/utils/work-log.ts`, which is tested. `change-scope.sh` decides
whether a change is notes only and may take the fast path, an answer the merge fence also uses to
decide whether layer 1 is the checklist pass alone (D-91 ③), and `test-change-scope.sh` is its
self-test (W-5b); both are review-gated (D-70). `check-test-removals.ts` is the test-removal check
CI runs on a pull request (W-5c); its decisions live in `src/lib/utils/test-removals.ts`, tested
beside it, and all three files are review-gated (D-71). `lookup.ts` is the item-brief lookup a
session reads its brief with (W-14, D-100; protocol §2), and the work log's slice a build session
reads with it (W-19, D-143; protocol §4); its decisions live in `src/lib/utils/brief-lookup.ts`,
tested beside it on fixture text, never the real plan, and in `work-log.ts`, whose test also slices
the real work log.
`check-proxy-build.ts` is the gate's last step, which reads the finished build for the sign-in
fence (W-16, D-110); its decisions live in `src/lib/utils/proxy-build-check.ts`, tested beside it,
and all three files are review-gated.

| File                               | What it is                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check-work-log.ts`                | Gate step `check:work-log` — fails when `docs/process/work-log.md` passes 20 KB, and says what to move.                                                                                                                                                                                                                                      |
| `change-scope.sh`                  | Prints `code=false` when every changed file is notes, so pre-push and CI run `npm run gate:notes` instead of the gate, and the merge fence takes the checklist pass alone; anything it cannot work out is `code=true`.                                                                                                                       |
| `test-change-scope.sh`             | Gate step `check:scope`, and a CI step of its own — the self-test of `change-scope.sh`.                                                                                                                                                                                                                                                      |
| `check-test-removals.ts`           | A CI step on pull requests, and `npm run check:removals` locally — refuses a deleted, renamed or skipped test unless a commit's `Test-Removal-Approved:` trailer quotes Beth.                                                                                                                                                                |
| `check-proxy-build.ts`             | Gate step `check:proxy`, the last, and a CI step of its own — fails when the finished build in `.next/` holds no proxy, the outer sign-in fence, or when it cannot tell.                                                                                                                                                                     |
| `session-brief.ts`                 | The start-of-session brief: branch, open PRs, queue row 1 and its lane, Node against `.nvmrc`, drift, security alerts, and the sizes of the work log, drift, notes, backlog and ledger (not the journal, which nothing reads whole: D-91). `SESSION_BRIEF_OFFLINE=1` skips GitHub.                                                           |
| `lookup.ts`                        | `npm run -s brief <id>` prints one item's brief verbatim from the build plan or the finished briefs, then the work log's slice for it (protocol §4); `npm run -s brief:only <id>` prints the brief alone; `npm run -s protocol <n>` prints one numbered section of the session protocol. A miss names the nearest ids or lists the sections. |
| `build-kreinik-fixture.py`         | Data helper — builds `prisma/fixtures/kreinik-threads.json` from Kreinik's colour chart and two archived copies (C-1b). Python with `pdfplumber`; how to run it, and its rules, are in `prisma/fixtures/README.md`.                                                                                                                          |
| `build-mill-hill-fixture.py`       | Data helper — builds `prisma/fixtures/mill-hill-beads.json` from Wichelt's 2026 Mill Hill bead sheet and its 2010 one (C-2). Python with `pdfplumber`; how to run it, and its rules, are in `prisma/fixtures/README.md`.                                                                                                                     |
| `build-weeks-dye-works-fixture.py` | Data helper — builds `prisma/fixtures/weeks-dye-works-threads.json` from the saved pages of the maker's six-strand floss list (C-4a). Any Python 3; how to run it, and its rules, are in `prisma/fixtures/README.md`.                                                                                                                        |
| `generate-icons.mjs`               | Build helper — regenerates the PWA icon set. Re-run when the source icon changes.                                                                                                                                                                                                                                                            |
| `migrate-working-copies.sql`       | **History, already run.** Moved `Chart.digitalWorkingCopyUrl` into `ChartFile` rows before that column was dropped. Idempotent; kept for the record, not to be run again.                                                                                                                                                                    |

Schema migrations do **not** live here — they are Prisma's, in `prisma/migrations/`.
