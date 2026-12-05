/**
 * A step of `npm run gate` (W-2b, D-55 ②), so CI and the pre-push hook run it identically: fails
 * when `docs/process/work-log.md` passes 20 KB, and says what to move and where. The decision and
 * its message live in `src/lib/utils/work-log.ts`, where they are tested; this file is I/O.
 */
import { readFileSync } from "node:fs";
import { checkWorkLogSize, parseQueueTop, WORK_LOG_MAX_BYTES } from "../src/lib/utils/work-log";

const WORK_LOG = "docs/process/work-log.md";

const text = readFileSync(WORK_LOG, "utf8");
const bytes = Buffer.byteLength(text, "utf8");
const failure = checkWorkLogSize(bytes, text, new Date());

if (failure) {
  console.error(`[work-log] ✗ ${failure}`);
  process.exit(1);
}

const top = parseQueueTop(text);
console.log(
  `[work-log] ✓ ${bytes.toLocaleString("en-US")} of ${WORK_LOG_MAX_BYTES.toLocaleString("en-US")} bytes` +
    (top ? ` · queue row 1: ${top.command}` : ""),
);
