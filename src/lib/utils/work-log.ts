/**
 * The decisions behind the work log's two machines: the start-of-session brief
 * (`scripts/session-brief.ts`, a SessionStart hook) and the size limit (`scripts/check-work-log.ts`,
 * a step of `npm run gate`). Pure functions over the log's text, so a change to the queue's shape
 * fails a test here instead of printing nonsense to every session. The two scripts are I/O.
 */

/** The front door is read whole by every session, so its size is paid every session. */
export const WORK_LOG_MAX_BYTES = 20 * 1024;

/** Protocol §4: a finished item's line stays on the front door this many days after its date. */
const ARCHIVE_AFTER_DAYS = 30;

const TITLE_MAX = 100;

export interface QueueRow {
  /** What Beth types, e.g. `/work-item W-2b`. */
  command: string;
  title: string;
  /** `Opus` unless the row marks another lane (protocol §1: the queue marks exceptions only). */
  lane: string;
}

function shorten(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

function plain(markdown: string): string {
  return markdown.replace(/\*\*|`/g, "").trim();
}

/** Lines of the `## ` section whose heading starts with `heading`, without the heading. */
function section(markdown: string, heading: string): string[] | null {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`## ${heading}`));
  if (start === -1) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  return end === -1 ? rest : rest.slice(0, end);
}

/**
 * Row 1 of the Up-next queue, in the shape W-2a left it: a numbered list under `## Up next`, each
 * row opening with the command in backticks. Null when the row is missing or not in that shape.
 */
export function parseQueueTop(workLog: string): QueueRow | null {
  const lines = section(workLog, "Up next");
  if (!lines) return null;
  const start = lines.findIndex((line) => line.startsWith("1. "));
  if (start === -1) return null;

  const continuation = lines.slice(start + 1);
  const end = continuation.findIndex((line) => !/^\s+\S/.test(line));
  const row = [lines[start], ...continuation.slice(0, end === -1 ? undefined : end)]
    .map((line) => line.trim())
    .join(" ");

  const match = /^1\.\s+`([^`]+)`\s*(.*)$/.exec(row);
  if (!match) return null;
  const [, command, after] = match;

  const rest = after.replace(/^—\s*/, "");
  const bold = /^\*\*(.+?)\*\*/.exec(rest);
  const title =
    bold && !bold[1].startsWith("Lane:") ? bold[1] : plain(rest.split(/\s+—\s+|\s+\(/)[0]);

  return {
    command,
    title: shorten(plain(title), TITLE_MAX),
    lane: /Lane: (\w+)/.exec(row)?.[1] ?? "Opus",
  };
}

/**
 * The brief warns when the session's model is not the row's lane. Claude Code does not always
 * send the model (it omits it after `/clear`, and sometimes at startup), and then there is
 * nothing to compare.
 */
export function checkLane(
  lane: string,
  model: string | undefined,
): { line: string; warning: boolean } {
  if (!model) {
    return {
      line: `not reported by Claude Code (it sometimes omits it, e.g. after /clear) — row 1's lane is ${lane}`,
      warning: false,
    };
  }
  if (model.toLowerCase().includes(lane.toLowerCase())) {
    return { line: `${model} — matches row 1's lane (${lane})`, warning: false };
  }
  const rowSays = lane === "Opus" ? "is an Opus row (no lane marked)" : `says Lane: ${lane}`;
  return {
    line: `⚠ ${model}, but row 1 ${rowSays} — switch with /model to ${lane} before starting, or tell Beth`,
    warning: true,
  };
}

/**
 * Whether the running Node is the one `.nvmrc` names. A bare major ("26") matches any 26.x, a
 * full version only itself: the rule `.husky/pre-push` applies before it refuses a push. A Claude
 * Code window keeps the `PATH` it was opened with, so one opened before a Node change runs the
 * old version inside the repo without a word.
 */
export function checkNode(
  nvmrc: string | null,
  version: string,
): { line: string; warning: boolean } {
  const wanted = nvmrc?.trim().replace(/^v/, "") ?? "";
  if (wanted === "") {
    return { line: `${version} — not checked (no version in .nvmrc)`, warning: false };
  }
  if (version === wanted || version.startsWith(`${wanted}.`)) {
    return { line: `${version} — matches .nvmrc (${wanted})`, warning: false };
  }
  return {
    line:
      `⚠ ${version}, but .nvmrc names ${wanted}, so pre-push refuses — this window's PATH is old, or that version is not installed (\`fnm install ${wanted}\`); ` +
      'then prefix commands with PATH="$(dirname "$(fnm exec --using=.nvmrc node -p process.execPath)"):$PATH"',
    warning: true,
  };
}

/** Rows awaiting Beth's ruling: the `### ` entries under drift.md's `## Open` section. */
export function countOpenDrift(drift: string): number {
  return (section(drift, "Open") ?? []).filter((line) => line.startsWith("### ")).length;
}

/** One entry of `gh pr list --json statusCheckRollup`: a check run or a commit status. */
export interface CheckState {
  conclusion?: string | null;
  state?: string | null;
  status?: string | null;
}

const FAILED = new Set([
  "FAILURE",
  "ERROR",
  "CANCELLED",
  "TIMED_OUT",
  "ACTION_REQUIRED",
  "STARTUP_FAILURE",
]);
const UNFINISHED = new Set([
  "",
  "PENDING",
  "QUEUED",
  "IN_PROGRESS",
  "EXPECTED",
  "WAITING",
  "REQUESTED",
]);

export function summarizeChecks(checks: CheckState[]): string {
  if (checks.length === 0) return "no checks";
  const states = checks.map((c) => (c.conclusion || c.state || c.status || "").toUpperCase());
  if (states.some((s) => FAILED.has(s))) return "CI failing";
  if (states.some((s) => UNFINISHED.has(s))) return "CI running";
  return "CI green";
}

export interface OpenPr {
  number: number;
  headRefName: string;
  author: { login: string } | null;
  statusCheckRollup: CheckState[] | null;
}

/**
 * Accounts whose branch names the brief prints. The repository is public, so anyone can open a
 * PR, and a branch name printed here lands in every session's opening context as trusted text.
 */
const KNOWN_AUTHORS = new Set(["adolwyn", "Beth-Allan", "app/dependabot"]);

export function formatPr(pr: OpenPr): string {
  const checks = summarizeChecks(pr.statusCheckRollup ?? []);
  if (!KNOWN_AUTHORS.has(pr.author?.login ?? "")) {
    return `#${pr.number} from an outside author (${checks})`;
  }
  const branch = pr.headRefName
    .replace(/^dependabot\/npm_and_yarn\//, "deps:")
    .replace(/^dependabot\/github_actions\//, "actions:");
  return `#${pr.number} ${shorten(branch, 40)} (${checks})`;
}

/** The alert APIs are asked for one page of this size, so a full page means at least this many. */
const ALERT_PAGE = 100;

/** Open alert counts as `gh api … --jq length` returns them; null when GitHub did not answer. */
export function formatAlerts(
  codeScanning: string | null,
  dependabot: string | null,
  secrets: string | null,
): string {
  const answers = [codeScanning, dependabot, secrets];
  const count = (answer: string | null) =>
    answer === null ? "?" : Number(answer) >= ALERT_PAGE ? `${answer}+` : answer;
  const total = answers.includes(null)
    ? "?"
    : `${answers.reduce((sum, answer) => sum + Number(answer), 0)}` +
      (answers.some((answer) => Number(answer) >= ALERT_PAGE) ? "+" : "");
  return (
    `${total} open — code scanning ${count(codeScanning)} · Dependabot ${count(dependabot)}` +
    ` · secret scanning ${count(secrets)}`
  );
}

export interface LogSize {
  label: string;
  bytes: number;
  /** Past this the brief marks the file: it is growing, and `/cleanup` decides what moves. */
  warnBytes: number;
}

function kb(bytes: number): string {
  return `${Math.round(bytes / 1024)} KB`;
}

export function formatLogSizes(logs: LogSize[]): string {
  return logs
    .map(({ label, bytes, warnBytes }) =>
      bytes > warnBytes
        ? `⚠ ${label} ${kb(bytes)}, past ${kb(warnBytes)}`
        : `${label} ${kb(bytes)}`,
    )
    .join(" · ");
}

/** `YYYY-MM-DD` on the local clock, which is the date a session writes in the log. */
function localDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `YYYY-MM` on the local clock: the name of the current journal file. */
export function journalMonth(date: Date): string {
  return localDate(date).slice(0, 7);
}

/**
 * The front door's finished item lines whose date is more than 30 days before `today`: the ones
 * protocol §4's archive-by-date rule moves out. A line awaiting review, in progress or blocked
 * never leaves by date, so only the four finished statuses match.
 */
export function archiveCandidates(workLog: string, today: Date): string[] {
  const cutoff = new Date(today);
  cutoff.setDate(cutoff.getDate() - ARCHIVE_AFTER_DAYS);
  const cutoffDay = localDate(cutoff);
  return workLog
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => {
      const match = /^- \*\*.+?· (?:built|reviewed|done|accepted) · (\d{4}-\d{2}-\d{2})/.exec(line);
      return match !== null && match[1] < cutoffDay;
    });
}

/**
 * Null when the work log is within its limit; otherwise the gate's failure message, which says
 * what to move and where, because the limit can turn a PR red for a reason unrelated to it.
 */
export function checkWorkLogSize(bytes: number, workLog: string, today: Date): string | null {
  if (bytes <= WORK_LOG_MAX_BYTES) return null;
  const n = (value: number) => value.toLocaleString("en-US");
  const journal = `docs/process/work-log/journal/${journalMonth(today)}.md`;
  const candidates = archiveCandidates(workLog, today);
  const listed =
    candidates.length > 0
      ? candidates.map((line) => `      ${line}`).join("\n")
      : "      (none is past 30 days yet — look at the notes below)";

  return [
    `docs/process/work-log.md is ${n(bytes)} bytes — ${n(bytes - WORK_LOG_MAX_BYTES)} over its ${n(WORK_LOG_MAX_BYTES)}-byte limit (D-55 ②).`,
    "It holds the rules, the Up-next queue and one line per live item. What moves out (protocol §4):",
    `  • Finished lines past ${ARCHIVE_AFTER_DAYS} days. Move each, verbatim, to the foot of ${journal},`,
    "    and its brief from docs/process/build-plan.md to docs/process/build-plan-finished.md,",
    "    leaving the heading behind as a one-line stub. Today that is:",
    listed,
    "  • A handoff or failure note stays beside its item's line until that item resumes, so one long",
    "    note can push the file over. Keep it to a few lines there; its detail goes in the PR",
    "    description or docs/process/work-log/notes.md, with a pointer.",
    `  • Any other history — a dated note, a story — goes to ${journal} or the PR description.`,
    "Raising the limit is a gate change: it needs Beth's ruling (hard rule 6).",
  ].join("\n");
}
