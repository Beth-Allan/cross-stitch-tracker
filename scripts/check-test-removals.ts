/**
 * The test-removal check: refuses a change that deletes, renames or skips a test unless a
 * commit's `Test-Removal-Approved:` trailer quotes Beth's ruling. The decisions live in
 * `src/lib/utils/test-removals.ts`, where they are tested; this file is I/O. CI calls it
 * directly, not through package.json, which is not review-gated.
 *
 * Usage:
 *   npm run check:removals                         the branch against origin/main (fetch first:
 *                                                  a stale origin/main lets main's commits in)
 *   npx tsx scripts/check-test-removals.ts --range BASE HEAD
 *                                                  BASE's merge-base with HEAD, up to HEAD (CI)
 * Exit 0: nothing removed or skipped, or approved · 1: refused · 2: could not tell.
 */
import { findRemovals, judge, readChange } from "../src/lib/utils/test-removals";

function couldNotTell(why: string): never {
  console.error(`test-removal check: could not tell — ${why}`);
  process.exit(2);
}

const args = process.argv.slice(2);
let baseRef = "origin/main";
let headRef = "HEAD";

if (args.length === 3 && args[0] === "--range") {
  [, baseRef, headRef] = args;
} else if (args.length > 0) {
  couldNotTell("usage: check-test-removals.ts [--range BASE HEAD]");
}

try {
  const change = readChange(process.cwd(), baseRef, headRef);
  const { verdict, message } = judge(findRemovals(change.files), change.approvals);
  if (verdict === "refused") {
    console.error(message);
    process.exit(1);
  }
  console.log(message);
} catch (error) {
  couldNotTell(error instanceof Error ? error.message.trim() : String(error));
}
