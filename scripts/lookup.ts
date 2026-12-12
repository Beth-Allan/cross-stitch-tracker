/**
 * The item-brief lookup (W-14, D-100), so a session reads only what it needs:
 *   npm run -s brief <id>        one item's brief, verbatim, from the plan or the finished briefs
 *   npm run -s protocol <n>      one numbered section of the session protocol, verbatim
 * The decisions live in `src/lib/utils/brief-lookup.ts`, where they are tested; this file is I/O.
 * Exits 1 when nothing matches, having printed the nearest ids or the list of sections.
 */
import { readFileSync } from "node:fs";
import {
  formatBriefLookup,
  formatSectionLookup,
  lookupBrief,
  lookupProtocolSection,
} from "../src/lib/utils/brief-lookup";

const PLAN_FILES = ["docs/process/build-plan.md", "docs/process/build-plan-finished.md"];
const PROTOCOL = "docs/process/session-protocol.md";

const [mode, arg] = process.argv.slice(2);

if (!arg || (mode !== "brief" && mode !== "protocol")) {
  console.error("Usage: npm run -s brief <item id>  ·  npm run -s protocol <section number>");
  process.exit(2);
}

if (mode === "brief") {
  const sources = PLAN_FILES.map((path) => ({ path, text: readFileSync(path, "utf8") }));
  const result = lookupBrief(arg, sources);
  process.stdout.write(formatBriefLookup(result, sources));
  process.exit(result.found ? 0 : 1);
}

const result = lookupProtocolSection(arg, readFileSync(PROTOCOL, "utf8"));
process.stdout.write(formatSectionLookup(result, PROTOCOL));
process.exit(result.found ? 0 : 1);
