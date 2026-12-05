/**
 * The test-removal check: hard rule 2, by machine.
 * A change is refused when the test files it touches lose a test title or gain a skip, unless one
 * of its commits carries a `Test-Removal-Approved:` trailer quoting Beth's ruling or her words.
 * A loosened assertion is invisible here and stays a reviewer's catch, as does whether the quote
 * is real. `scripts/check-test-removals.ts` is the I/O; the decisions live here, where they are
 * tested.
 *
 * Tests are read with the TypeScript compiler rather than a pattern, so a commented-out test is
 * gone, and `it.each(table)("title", …)` or an options object are calls, not text.
 */
import { execFileSync } from "node:child_process";
import ts from "typescript";

export const APPROVAL_TRAILER = "Test-Removal-Approved";

const TEST_WORDS = new Set(["it", "test", "xit", "xtest"]);
const SUITE_WORDS = new Set(["describe", "suite", "xdescribe"]);
/** `.only` is here because it switches off every other test in its file. */
const SKIP_MODIFIERS = new Set(["skip", "todo", "skipIf", "runIf", "only", "fails"]);
const SKIP_OPTIONS = new Set(["skip", "todo", "only", "fails"]);

export interface TestFileContents {
  titles: string[];
  skips: number;
}

export interface ChangedFile {
  path: string;
  /** The file's text where the branch left main; empty when it did not exist there. */
  before: string;
  /** The file's text at the change's head; empty when the change deletes it. */
  after: string;
}

export interface Removals {
  removed: string[];
  skipped: string[];
}

export interface Judgement {
  verdict: "clean" | "approved" | "refused";
  message: string;
}

export function isTestFile(path: string): boolean {
  return /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(path);
}

/** The callee's root name and the property names after it: `it.skip.each(t)` → it, [skip, each]. */
function calleeChain(expr: ts.Expression): { base: string; modifiers: string[] } | null {
  if (ts.isIdentifier(expr)) return { base: expr.text, modifiers: [] };
  if (ts.isPropertyAccessExpression(expr)) {
    const inner = calleeChain(expr.expression);
    return inner && { base: inner.base, modifiers: [...inner.modifiers, expr.name.text] };
  }
  if (ts.isCallExpression(expr)) return calleeChain(expr.expression);
  if (ts.isTaggedTemplateExpression(expr)) return calleeChain(expr.tag);
  return null;
}

/** True for `it.each(table)` inside `it.each(table)("title", …)`: the outer call is the test. */
function isPartOfCallee(call: ts.CallExpression): boolean {
  const parent = call.parent;
  return (
    (ts.isCallExpression(parent) && parent.expression === call) ||
    (ts.isTaggedTemplateExpression(parent) && parent.tag === call) ||
    (ts.isPropertyAccessExpression(parent) && parent.expression === call)
  );
}

function titleOf(arg: ts.Expression | undefined, file: ts.SourceFile): string | null {
  if (!arg) return null;
  if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) return arg.text;
  if (ts.isTemplateExpression(arg)) return arg.getText(file).slice(1, -1);
  return null;
}

function hasSkipOption(args: ts.NodeArray<ts.Expression>): boolean {
  return args.some(
    (arg) =>
      ts.isObjectLiteralExpression(arg) &&
      arg.properties.some(
        (prop) =>
          ts.isPropertyAssignment(prop) &&
          SKIP_OPTIONS.has(prop.name.getText()) &&
          prop.initializer.kind !== ts.SyntaxKind.FalseKeyword,
      ),
  );
}

/** Every test title in a Vitest file, in source order, and how many skips it holds. */
export function readTests(source: string, path = "file.test.ts"): TestFileContents {
  const kind = /x$/.test(path) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, kind);
  const titles: string[] = [];
  let skips = 0;

  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && !isPartOfCallee(node)) {
      const chain = calleeChain(node.expression);
      if (chain && (TEST_WORDS.has(chain.base) || SUITE_WORDS.has(chain.base))) {
        const skipped =
          chain.base.startsWith("x") ||
          chain.modifiers.some((m) => SKIP_MODIFIERS.has(m)) ||
          hasSkipOption(node.arguments);
        if (skipped) skips += 1;
        const title = TEST_WORDS.has(chain.base) ? titleOf(node.arguments[0], file) : null;
        if (title !== null) titles.push(title);
      } else if (ts.isPropertyAccessExpression(node.expression)) {
        if (node.expression.name.text === "skip") skips += 1;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return { titles, skips };
}

/**
 * What a change removed or skipped, across every test file it touches. Titles are matched by
 * name, not place: a test moved to another file passes, a renamed one is a removal.
 */
export function findRemovals(files: ChangedFile[]): Removals {
  const before = new Map<string, number>();
  const after = new Map<string, number>();
  const where = new Map<string, Set<string>>();
  const skipped: string[] = [];
  const add = (counts: Map<string, number>, title: string) =>
    counts.set(title, (counts.get(title) ?? 0) + 1);

  for (const { path, before: was, after: now } of files) {
    if (!isTestFile(path)) continue;
    const old = readTests(was, path);
    const next = readTests(now, path);
    for (const title of old.titles) {
      add(before, title);
      where.set(title, (where.get(title) ?? new Set()).add(path));
    }
    for (const title of next.titles) add(after, title);
    const gained = next.skips - old.skips;
    if (gained > 0) skipped.push(`${path}: ${gained} skip${gained === 1 ? "" : "s"} added`);
  }

  const removed = [...before]
    .filter(([title, count]) => count > (after.get(title) ?? 0))
    .map(([title]) => `${[...(where.get(title) ?? [])].sort().join(", ")}: ${title}`)
    .sort();
  return { removed, skipped };
}

export function judge({ removed, skipped }: Removals, approvals: string[]): Judgement {
  if (removed.length === 0 && skipped.length === 0) {
    return { verdict: "clean", message: "test-removal check: no test removed or skipped" };
  }
  const found = [
    ...removed.map((line) => `  removed  ${line}`),
    ...skipped.map((line) => `  skipped  ${line}`),
  ].join("\n");

  if (approvals.length > 0) {
    const quoted = approvals.map((words) => `  ${APPROVAL_TRAILER}: ${words}`).join("\n");
    return {
      verdict: "approved",
      message: `test-removal check: tests removed or skipped, with Beth's approval on record:\n${found}\n${quoted}`,
    };
  }
  return {
    verdict: "refused",
    message: [
      "test-removal check: REFUSED — tests removed or skipped without Beth's approval:",
      found,
      "",
      "Hard rule 2: a test is removed, renamed or skipped only on Beth's word, on the record",
      "(D-71). If a test only moved, keep its title. If it went because she ruled the behaviour",
      "should change, quote that ruling; otherwise ask her, and record her answer in drift.md.",
      "Then add a trailer to a commit's last paragraph, beside Co-Authored-By (an empty commit",
      "is fine):",
      `  ${APPROVAL_TRAILER}: D-NN — Beth, <date>: "<her words>"`,
    ].join("\n"),
  };
}

function git(cwd: string, args: string[]): string {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function fileAt(cwd: string, rev: string, path: string): string {
  try {
    return git(cwd, ["show", `${rev}:${path}`]);
  } catch {
    return "";
  }
}

/**
 * The test files a change touches, read where the branch left `baseRef` and at `headRef`, and
 * every approval trailer on its commits. A rename reads as a delete and an add, so a moved
 * test keeps its title. Throws when git cannot answer, which the caller reports as "could
 * not tell".
 */
export function readChange(
  cwd: string,
  baseRef: string,
  headRef: string,
): { files: ChangedFile[]; approvals: string[] } {
  const base = git(cwd, ["merge-base", baseRef, headRef]).trim();
  const head = git(cwd, ["rev-parse", "--verify", `${headRef}^{commit}`]).trim();
  const changed = git(cwd, ["diff", "--no-renames", "--name-only", base, head])
    .split("\n")
    .filter((path) => path && isTestFile(path));
  const files = changed.map((path) => ({
    path,
    before: fileAt(cwd, base, path),
    after: fileAt(cwd, head, path),
  }));
  const raw = git(cwd, [
    "log",
    `--format=%(trailers:key=${APPROVAL_TRAILER},valueonly,separator=%x00)%x00`,
    `${base}..${head}`,
  ]);
  const approvals = raw
    .split("\0")
    .map((words) => words.trim())
    .filter(Boolean);
  return { files, approvals };
}
