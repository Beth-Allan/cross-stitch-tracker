/**
 * The test-removal check (W-5c, D-58 ①, D-71): refuses a change that deletes, renames or skips a
 * test unless a commit's `Test-Removal-Approved:` trailer quotes Beth's ruling. The decisions
 * live in `src/lib/utils/test-removals.ts`, where they are tested; this file is I/O.
 *
 * Usage:
 *   npm run check:removals                         the branch against origin/main
 *   npm run check:removals -- --range BASE HEAD    BASE's merge-base with HEAD, up to HEAD (CI)
 * Exit 0: nothing removed or skipped, or approved · 1: refused · 2: could not tell.
 */
import { findRemovals, judge, readChange } from "../src/lib/utils/test-removals";

const args = process.argv.slice(2);
let baseRef = "origin/main";
let headRef = "HEAD";

if (args.length === 3 && args[0] === "--range") {
  [, baseRef, headRef] = args;
} else if (args.length > 0) {
  console.error("usage: check-test-removals.ts [--range BASE HEAD]");
  process.exit(2);
}

let change: ReturnType<typeof readChange>;
try {
  change = readChange(process.cwd(), baseRef, headRef);
} catch (error) {
  const reason = error instanceof Error ? error.message.trim() : String(error);
  console.error(`test-removal check: could not read the change — ${reason}`);
  process.exit(2);
}

const { verdict, message } = judge(findRemovals(change.files), change.approvals);
if (verdict === "refused") {
  console.error(message);
  process.exit(1);
}
console.log(message);
