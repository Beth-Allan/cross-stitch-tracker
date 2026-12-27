/**
 * The item-brief lookup, so a session reads only what it needs:
 *   npm run -s brief <id>        one item's brief, verbatim, from the plan or the finished briefs,
 *                                then the work log's slice for it: the queue, the item's lines
 *                                and their notes, what is due to leave by date (protocol §4)
 *   npm run -s brief:only <id>   the brief alone, for a door that reads the work log whole
 *   npm run -s protocol <n>      one numbered section of the session protocol, verbatim
 * The decisions live in `src/lib/utils/brief-lookup.ts` and `work-log.ts`, where they are tested;
 * this file is I/O. Exits 1 when nothing matches, having printed the nearest ids or the sections.
 */
import { readFileSync } from "node:fs";
import {
  briefStage,
  formatBriefLookup,
  formatSectionLookup,
  lookupBrief,
  lookupProtocolSection,
} from "../src/lib/utils/brief-lookup";
import { formatWorkLogSlice, workLogSlice } from "../src/lib/utils/work-log";

const PLAN_FILES = ["docs/process/build-plan.md", "docs/process/build-plan-finished.md"];
const PROTOCOL = "docs/process/session-protocol.md";
const WORK_LOG = "docs/process/work-log.md";

const [mode, arg] = process.argv.slice(2);

if (!arg || (mode !== "brief" && mode !== "brief-only" && mode !== "protocol")) {
  console.error(
    "Usage: npm run -s brief <item id>  ·  npm run -s brief:only <item id>  ·  npm run -s protocol <section number>",
  );
  process.exit(2);
}

if (mode === "brief" || mode === "brief-only") {
  const sources = PLAN_FILES.map((path) => ({ path, text: readFileSync(path, "utf8") }));
  const result = lookupBrief(arg, sources);
  process.stdout.write(formatBriefLookup(result, sources));
  if (result.found && mode === "brief") {
    const slice = workLogSlice(
      readFileSync(WORK_LOG, "utf8"),
      result.id,
      briefStage(arg, sources),
      new Date(),
    );
    process.stdout.write(`\n${formatWorkLogSlice(slice, result.id, WORK_LOG)}`);
  }
  process.exit(result.found ? 0 : 1);
}

const result = lookupProtocolSection(arg, readFileSync(PROTOCOL, "utf8"));
process.stdout.write(formatSectionLookup(result, PROTOCOL));
process.exit(result.found ? 0 : 1);
