---
paths:
  - "scripts/check-test-removals.ts"
  - "src/lib/utils/test-removals.ts"
  - "src/lib/utils/test-removals.test.ts"
  - "vitest.config.ts"
---

# Gate detail — the test-removal check

> Loads when a session opens the check's own files or `vitest.config.ts`. The gate's line, the fast path and the rest of the gate
> are in `quality-gates.md`, always loaded.

## The test-removal check — CI only

**A pull request that deletes, renames or skips a test fails unless one of its commits carries a
`Test-Removal-Approved:` trailer** (item W-5c; Beth's rulings D-58 ① and D-71). It is hard rule 2
by machine; how to record an approval is in `test-removal.md`. CI runs it on every pull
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
