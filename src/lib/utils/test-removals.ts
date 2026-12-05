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

const APPROVAL_TRAILER = "Test-Removal-Approved";

const TEST_WORDS = new Set(["it", "test", "xit", "xtest"]);
const SUITE_WORDS = new Set(["describe", "suite", "xdescribe"]);
/** `.only` is here because it switches off every other test in its file. */
const SKIP_MODIFIERS = new Set(["skip", "todo", "skipIf", "runIf", "only", "fails"]);
const SKIP_OPTIONS = new Set(["skip", "todo", "only", "fails"]);
/** Stands in for a title the code builds at run time, as a loop's `it(c.name, …)` does. */
const COMPUTED_TITLE = "(a title worked out when the test runs)";

export interface TestFileContents {
  /** One entry per test, a `.each` table's title once per row it can count. */
  titles: string[];
  /** One entry per skip: the skipped test's title, or a group's with " (the whole group)". */
  skipped: string[];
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

/**
 * A file Vitest runs: the `include` of `vitest.config.ts`, which a test pins. A test file moved
 * anywhere else stops running, so its tests count as removed.
 */
export function isTestFile(path: string): boolean {
  return /^src\/.+\.test\.tsx?$/.test(path);
}

interface Chain {
  base: string;
  modifiers: string[];
  /** The argument of `.each(…)`, when the chain has one. */
  table?: ts.Expression;
}

/** The callee's root name and the property names after it: `it.skip.each(t)` → it, [skip, each]. */
function calleeChain(expr: ts.Expression): Chain | null {
  if (ts.isIdentifier(expr)) return { base: expr.text, modifiers: [] };
  if (ts.isPropertyAccessExpression(expr)) {
    const inner = calleeChain(expr.expression);
    return inner && { ...inner, modifiers: [...inner.modifiers, expr.name.text] };
  }
  if (ts.isCallExpression(expr)) {
    const inner = calleeChain(expr.expression);
    const isEach = inner?.modifiers.at(-1) === "each";
    return inner && (isEach ? { ...inner, table: expr.arguments[0] } : inner);
  }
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

function titleOf(arg: ts.Expression | undefined, file: ts.SourceFile): string {
  if (arg && (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg))) return arg.text;
  if (arg && ts.isTemplateExpression(arg)) return arg.getText(file).slice(1, -1);
  return COMPUTED_TITLE;
}

function unwrap(expr: ts.Expression): ts.Expression {
  let current = expr;
  while (
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current) ||
    ts.isParenthesizedExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

/** How many rows a `.each` table has, when the file says so: a literal, or a const holding one. */
function rowCount(table: ts.Expression | undefined, consts: Map<string, ts.Expression>): number {
  if (!table) return 1;
  let value = unwrap(table);
  if (ts.isIdentifier(value)) value = unwrap(consts.get(value.text) ?? value);
  return ts.isArrayLiteralExpression(value) ? value.elements.length : 1;
}

function propertyName(name: ts.PropertyName): string | null {
  return ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : null;
}

function hasSkipOption(args: ts.NodeArray<ts.Expression>): boolean {
  return args.some(
    (arg) =>
      ts.isObjectLiteralExpression(arg) &&
      arg.properties.some((prop) => {
        if (ts.isShorthandPropertyAssignment(prop)) return SKIP_OPTIONS.has(prop.name.text);
        if (!ts.isPropertyAssignment(prop)) return false;
        const name = propertyName(prop.name);
        return (
          name !== null &&
          SKIP_OPTIONS.has(name) &&
          prop.initializer.kind !== ts.SyntaxKind.FalseKeyword
        );
      }),
  );
}

/** Inside a test's callback: its title, and the names through which it can skip itself. */
interface TestScope {
  title: string;
  context?: string;
  skipNames: Set<string>;
}

function scopeOf(title: string, args: ts.NodeArray<ts.Expression>): TestScope {
  const scope: TestScope = { title, skipNames: new Set() };
  const callback = [...args]
    .reverse()
    .find((a) => ts.isArrowFunction(a) || ts.isFunctionExpression(a));
  const param = callback && (callback as ts.ArrowFunction).parameters[0]?.name;
  if (param && ts.isIdentifier(param)) scope.context = param.text;
  if (param && ts.isObjectBindingPattern(param)) {
    for (const element of param.elements) {
      const key = element.propertyName ?? element.name;
      if (ts.isIdentifier(key) && key.text === "skip" && ts.isIdentifier(element.name)) {
        scope.skipNames.add(element.name.text);
      }
    }
  }
  return scope;
}

function isOwnSkip(call: ts.CallExpression, scope: TestScope | null): boolean {
  if (!scope) return false;
  const callee = call.expression;
  if (ts.isIdentifier(callee)) return scope.skipNames.has(callee.text);
  return (
    ts.isPropertyAccessExpression(callee) &&
    callee.name.text === "skip" &&
    ts.isIdentifier(callee.expression) &&
    callee.expression.text === scope.context
  );
}

/** Every test title in a Vitest file, in source order, and every skip with what it skips. */
export function readTests(source: string, path = "file.test.ts"): TestFileContents {
  const kind = /x$/.test(path) ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, kind);
  const titles: string[] = [];
  const skipped: string[] = [];
  const consts = new Map<string, ts.Expression>();

  const collect = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
      if (!consts.has(node.name.text)) consts.set(node.name.text, node.initializer);
    }
    ts.forEachChild(node, collect);
  };
  collect(file);

  const visit = (node: ts.Node, scope: TestScope | null) => {
    let inner = scope;
    if (ts.isCallExpression(node) && !isPartOfCallee(node)) {
      const chain = calleeChain(node.expression);
      const isTest = chain !== null && TEST_WORDS.has(chain.base);
      const isSuite = chain !== null && SUITE_WORDS.has(chain.base);
      if (chain && (isTest || isSuite)) {
        const title = titleOf(node.arguments[0], file);
        const rows = rowCount(chain.table, consts);
        if (isTest) {
          for (let row = 0; row < rows; row += 1) titles.push(title);
          inner = scopeOf(title, node.arguments);
        }
        const isSkipped =
          chain.base.startsWith("x") ||
          chain.modifiers.some((m) => SKIP_MODIFIERS.has(m)) ||
          hasSkipOption(node.arguments);
        if (isSkipped) skipped.push(isTest ? title : `${title} (the whole group)`);
      } else if (isOwnSkip(node, scope)) {
        skipped.push(scope!.title);
      }
    }
    ts.forEachChild(node, (child) => visit(child, inner));
  };
  visit(file, null);
  return { titles, skipped };
}

function tally(
  counts: Map<string, number>,
  where: Map<string, Set<string>>,
  key: string,
  path: string,
) {
  counts.set(key, (counts.get(key) ?? 0) + 1);
  where.set(key, (where.get(key) ?? new Set()).add(path));
}

/** The keys whose count fell from `from` to `to`, each with the files it was counted in. */
function fewer(
  from: Map<string, number>,
  to: Map<string, number>,
  where: Map<string, Set<string>>,
) {
  return [...from]
    .filter(([key, count]) => count > (to.get(key) ?? 0))
    .map(([key]) => `${[...(where.get(key) ?? [])].sort().join(", ")}: ${key}`)
    .sort();
}

/**
 * What a change removed or skipped, across every test file it touches. Titles and skips are
 * matched by name, not place: a test moved to another file passes, a renamed one is a removal,
 * and a skip moved from one test to another is a new skip.
 */
export function findRemovals(files: ChangedFile[]): Removals {
  const titlesBefore = new Map<string, number>();
  const titlesAfter = new Map<string, number>();
  const skipsBefore = new Map<string, number>();
  const skipsAfter = new Map<string, number>();
  const wasIn = new Map<string, Set<string>>();
  const isIn = new Map<string, Set<string>>();

  for (const { path, before, after } of files) {
    const old = isTestFile(path) ? readTests(before, path) : { titles: [], skipped: [] };
    const next = isTestFile(path) ? readTests(after, path) : { titles: [], skipped: [] };
    for (const title of old.titles) tally(titlesBefore, wasIn, title, path);
    for (const title of next.titles) tally(titlesAfter, isIn, title, path);
    for (const key of old.skipped) tally(skipsBefore, new Map(), key, path);
    for (const key of next.skipped) tally(skipsAfter, isIn, key, path);
  }

  return {
    removed: fewer(titlesBefore, titlesAfter, wasIn),
    skipped: fewer(skipsAfter, skipsBefore, isIn),
  };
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

/**
 * A file's text at a revision; empty only when git says the path is not there. `--full-tree`
 * because the path is from the repository's root, as `git diff` gives it: without it `ls-tree`
 * looks from the folder the check is run in, finds nothing, and every file reads as empty.
 */
function fileAt(cwd: string, rev: string, path: string): string {
  const listed = git(cwd, ["ls-tree", "--full-tree", "-z", "--name-only", rev, "--", path]);
  return listed.split("\0").includes(path) ? git(cwd, ["show", `${rev}:${path}`]) : "";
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
  const changed = git(cwd, ["diff", "-z", "--no-renames", "--name-only", base, head])
    .split("\0")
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
