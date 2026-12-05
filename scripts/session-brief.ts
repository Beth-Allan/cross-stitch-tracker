/**
 * The start-of-session brief (W-2b, D-55 ②, D-59), run by `.claude/hooks/session-brief.sh` as a
 * SessionStart hook: about 1 KB of where things stand, which Claude Code adds to the session's
 * context. It must never slow or stop a session, so every network call has a short limit, a
 * failure costs one line, and nothing here throws past `main`.
 *
 * SESSION_BRIEF_OFFLINE=1 skips GitHub. The decisions live in `src/lib/utils/work-log.ts`,
 * where they are tested; this file is I/O.
 */
import { execFile } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import {
  checkLane,
  countOpenDrift,
  formatLogSizes,
  formatPr,
  parseQueueTop,
  WORK_LOG_MAX_BYTES,
  type OpenPr,
} from "../src/lib/utils/work-log";

const WORK_LOG = "docs/process/work-log.md";
const DRIFT = "docs/process/work-log/drift.md";

/** Each GitHub call runs in parallel under this limit, so a hung network costs four seconds. */
const NETWORK_LIMIT_MS = 4000;
const STDIN_LIMIT_MS = 300;
const PRS_SHOWN = 6;

/**
 * The other log files, with the size past which the brief marks each: about half again past its
 * size when W-2b set them (2026-12-04), so a mark means the file is growing. They never block
 * (W-2b trap ⑤): only the work log has a limit, and another limit needs Beth's word.
 */
function watchedLogs(today: Date) {
  const KB = 1024;
  return [
    { label: "drift", path: DRIFT, warnBytes: 200 * KB },
    { label: "notes", path: "docs/process/work-log/notes.md", warnBytes: 40 * KB },
    { label: "backlog", path: "docs/process/work-log/backlog.md", warnBytes: 40 * KB },
    { label: "ledger", path: "docs/process/maintenance-ledger.md", warnBytes: 140 * KB },
    {
      label: `journal ${today.toISOString().slice(0, 7)}`,
      path: `docs/process/work-log/journal/${today.toISOString().slice(0, 7)}.md`,
      warnBytes: 40 * KB,
    },
  ];
}

function run(
  command: string,
  args: string[],
  env?: Record<string, string>,
): Promise<string | null> {
  return new Promise((resolve) => {
    execFile(
      command,
      args,
      { timeout: NETWORK_LIMIT_MS, killSignal: "SIGKILL", env: { ...process.env, ...env } },
      (error, stdout) => resolve(error ? null : stdout.trim()),
    );
  });
}

/** The hook's JSON on stdin; Claude Code sends `model` only sometimes. */
function readModel(): Promise<string | undefined> {
  if (process.stdin.isTTY) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    let input = "";
    const done = () => {
      try {
        const model = JSON.parse(input).model;
        resolve(typeof model === "string" && model !== "" ? model : undefined);
      } catch {
        resolve(undefined);
      }
    };
    setTimeout(done, STDIN_LIMIT_MS).unref();
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => (input += chunk));
    process.stdin.on("end", done);
    process.stdin.on("error", done);
  });
}

function parsePrs(answer: string | null): OpenPr[] | null {
  try {
    return answer === null ? null : (JSON.parse(answer) as OpenPr[]);
  } catch {
    return null;
  }
}

async function github(): Promise<string[]> {
  if (process.env.SESSION_BRIEF_OFFLINE) return ["github    not checked (offline)"];

  const token = await run("gh", ["auth", "token", "--user", "adolwyn"]);
  if (!token) return ["github    not checked — gh has no adolwyn login here"];
  const env = { GH_TOKEN: token };
  const alerts = (kind: string) =>
    run(
      "gh",
      ["api", `repos/{owner}/{repo}/${kind}/alerts?state=open&per_page=100`, "--jq", "length"],
      env,
    );

  const [prs, codeScanning, dependabot, secrets] = await Promise.all([
    run(
      "gh",
      [
        "pr",
        "list",
        "--state",
        "open",
        "--limit",
        "20",
        "--json",
        "number,headRefName,statusCheckRollup",
      ],
      env,
    ),
    alerts("code-scanning"),
    alerts("dependabot"),
    alerts("secret-scanning"),
  ]);

  if ([prs, codeScanning, dependabot, secrets].every((answer) => answer === null)) {
    return ["github    did not answer — PRs and security alerts not checked"];
  }

  let prLine = "unknown (GitHub did not answer)";
  const list = parsePrs(prs);
  if (list !== null) {
    const shown = list.slice(0, PRS_SHOWN).map(formatPr).join(" · ");
    const more = list.length > PRS_SHOWN ? ` · +${list.length - PRS_SHOWN} more` : "";
    prLine = list.length === 0 ? "none open" : `${list.length} open: ${shown}${more}`;
  }

  const count = (answer: string | null) =>
    answer === null ? "?" : answer === "100" ? "100+" : answer;
  const total = [codeScanning, dependabot, secrets].reduce(
    (sum, answer) => sum + (answer === null ? 0 : Number(answer)),
    0,
  );
  const alertLine =
    `${total} open — code scanning ${count(codeScanning)} · Dependabot ${count(dependabot)}` +
    ` · secret scanning ${count(secrets)}`;

  return [`PRs       ${prLine}`, `security  ${alertLine}`];
}

function branchLine(): Promise<string> {
  return Promise.all([
    run("git", ["branch", "--show-current"]),
    run("git", ["status", "--porcelain"]),
  ]).then(([branch, status]) => {
    const dirty = status ? status.split("\n").length : 0;
    const state = dirty === 0 ? "clean" : `${dirty} uncommitted change${dirty === 1 ? "" : "s"}`;
    return `branch    ${branch || "(detached)"} — ${state}`;
  });
}

function sizeOf(path: string): number | null {
  return existsSync(path) ? statSync(path).size : null;
}

async function main(): Promise<string> {
  const today = new Date();
  const [model, branch, githubLines] = await Promise.all([readModel(), branchLine(), github()]);
  const lines = [
    "── Cross-Stitch Tracker · start-of-session brief (W-2b) ──",
    branch,
    ...githubLines,
  ];

  const workLog = existsSync(WORK_LOG) ? readFileSync(WORK_LOG, "utf8") : null;
  const top = workLog ? parseQueueTop(workLog) : null;
  if (top) {
    lines.push(`queue     1. ${top.command} — ${top.title} · Lane: ${top.lane}`);
    lines.push(`model     ${checkLane(top.lane, model).line}`);
  } else {
    lines.push(
      `queue     could not read row 1 of the Up-next queue in ${WORK_LOG} — read it there`,
    );
  }

  if (existsSync(DRIFT)) {
    lines.push(
      `drift     ${countOpenDrift(readFileSync(DRIFT, "utf8"))} open, awaiting Beth (${DRIFT}, top)`,
    );
  }

  const workLogBytes = sizeOf(WORK_LOG) ?? 0;
  const others = watchedLogs(today).flatMap(({ label, path, warnBytes }) => {
    const bytes = sizeOf(path);
    return bytes === null ? [] : [{ label, bytes, warnBytes }];
  });
  lines.push(
    `logs      work-log ${(workLogBytes / 1024).toFixed(1)} of ${WORK_LOG_MAX_BYTES / 1024} KB (the gate's limit)` +
      (others.length > 0 ? ` · ${formatLogSizes(others)}` : ""),
  );

  return lines.join("\n");
}

/** Exits only once stdout has drained: on macOS a pipe is written asynchronously. */
main()
  .catch(
    () => "── start-of-session brief failed; read the Up-next queue in docs/process/work-log.md ──",
  )
  .then((brief) => process.stdout.write(`${brief}\n`, () => process.exit(0)));
