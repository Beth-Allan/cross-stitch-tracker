# Removing, renaming or skipping a test

> Always loaded, because it is a stop (hard rule 2) for any session, whatever it reads. The rest of
> how to write a test is `testing-requirements.md`, which loads with code and test files.

Hard rule 2 asks Beth first, and CI holds it: **a pull request that loses a test title or gains a
skip fails** unless a commit carries her approval as a trailer (D-71; mechanics in
`gate-test-removals.md`). A test that only moves keeps its title and needs nothing. Otherwise:

A reviewer of such a PR also reads `gate-test-removals.md`: what the check cannot see is the reviewer's.

1. Ask Beth (a test removal is a wanted stop, protocol §9), or find the ruling that changed the
   behaviour the test pinned.
2. Record her word in `docs/process/work-log/drift.md` (where test removals go), unless the ruling
   already says it.
3. Put the trailer in a commit's **last paragraph, beside `Co-Authored-By:`**, **on one line**
   (git reads trailers from nowhere else, and a quote wrapped onto a second line breaks the block,
   so the check refuses; an empty commit is fine for a late approval):

   ```
   Test-Removal-Approved: D-48 — Beth, 2026-11-20: "<her words, verbatim>"
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```
