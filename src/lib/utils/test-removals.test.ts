import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";
import { findRemovals, isTestFile, judge, readChange, readTests } from "./test-removals";

const BASE = `describe("thread maths", () => {
  it("needs two skeins for 5000 stitches", () => {
    expect(1).toBe(1);
  });
  it('reads a blank count as unknown', () => {});
  test(\`rounds up a part skein\`, () => {});
});
`;

const APPROVAL =
  'Test-Removal-Approved: D-48 — Beth, 2026-11-20: "the bead box goes, and its tests with it"';

describe("isTestFile", () => {
  it("knows a file Vitest runs: a .test.ts or .test.tsx under src/", () => {
    expect(isTestFile("src/lib/utils/skein.test.ts")).toBe(true);
    expect(isTestFile("src/components/a/b.test.tsx")).toBe(true);
  });

  it("does not count a test file Vitest would not run, so moving one there is a removal", () => {
    expect(isTestFile("src/x.spec.ts")).toBe(false);
    expect(isTestFile("src/x.test.mts")).toBe(false);
    expect(isTestFile("tests/x.test.ts")).toBe(false);
    expect(isTestFile("a.test.ts")).toBe(false);
  });

  it("agrees with the files vitest.config.ts runs", () => {
    const path = resolve(__dirname, "../../../vitest.config.ts");
    const config = ts.createSourceFile(
      path,
      readFileSync(path, "utf8"),
      ts.ScriptTarget.Latest,
      true,
    );
    const keys = new Map<string, string>();
    const visit = (node: ts.Node) => {
      if (
        ts.isPropertyAssignment(node) &&
        ts.isObjectLiteralExpression(node.parent) &&
        ts.isPropertyAssignment(node.parent.parent) &&
        node.parent.parent.name.getText(config) === "test"
      ) {
        keys.set(node.name.getText(config), node.initializer.getText(config));
      }
      ts.forEachChild(node, visit);
    };
    visit(config);
    expect(keys.get("include")).toBe('["src/**/*.test.ts", "src/**/*.test.tsx"]');
    expect(keys.has("exclude")).toBe(false);
    expect(keys.has("dir")).toBe(false);
  });

  it("does not count a helper, a mock or a doc", () => {
    expect(isTestFile("src/__tests__/mocks/factories.ts")).toBe(false);
    expect(isTestFile("src/__tests__/test-utils.tsx")).toBe(false);
    expect(isTestFile("notes/howto.md")).toBe(false);
    expect(isTestFile("src/lib/utils/latest.ts")).toBe(false);
  });
});

describe("readTests", () => {
  it("reads every it() and test() title, whatever its quotes", () => {
    expect(readTests(BASE).titles).toEqual([
      "needs two skeins for 5000 stitches",
      "reads a blank count as unknown",
      "rounds up a part skein",
    ]);
    expect(readTests(BASE).skipped).toEqual([]);
  });

  it("does not count a describe block as a test", () => {
    expect(readTests(BASE).titles).not.toContain("thread maths");
  });

  it("does not see a commented-out test", () => {
    const source = `// it("line comment", () => {});\n/* test("block comment", () => {}); */\nit("live", () => {});\n`;
    expect(readTests(source).titles).toEqual(["live"]);
  });

  it("reads a parameterised test by its title template", () => {
    const source = `it.each([1, 2])("pins %i", (n) => {});\ntest.each\`a\${1}\`("table $a", () => {});\ndescribe.each([1])("group %i", () => { it("inner", () => {}); });\n`;
    expect(readTests(source).titles).toEqual(["pins %i", "pins %i", "table $a", "inner"]);
  });

  it("reads a concurrent test and a template title with a placeholder", () => {
    const source = 'it.concurrent("fast", () => {});\nit(`${label} saves`, () => {});\n';
    expect(readTests(source).titles).toEqual(["fast", "${label} saves"]);
  });

  it("ignores a method called it or test", () => {
    const source = `foo.it("not a test", () => {});\nexpect(x).test("nor this");\n`;
    expect(readTests(source).titles).toEqual([]);
  });

  it("reads a title worked out at run time as one test, so deleting the loop is a removal", () => {
    const source = `for (const c of cases) {\n  it(c.name, () => {});\n}\n`;
    expect(readTests(source).titles).toEqual(["(a title worked out when the test runs)"]);
  });

  it("reads each row of a literal .each table as its own test", () => {
    const source = `it.each([[1, 2], [3, 4], [5, 6]])("adds %i", () => {});\n`;
    expect(readTests(source).titles).toEqual(["adds %i", "adds %i", "adds %i"]);
  });

  it("reads the rows of a table kept in a const in the same file", () => {
    const source = `const cases: Array<[string]> = [["a"], ["b"]];\nit.each(cases)("is %s", () => {});\nconst more = [1, 2, 3] as const;\ntest.each(more)("n %i", () => {});\n`;
    expect(readTests(source).titles).toEqual(["is %s", "is %s", "n %i", "n %i", "n %i"]);
  });

  it("reads a table it cannot count as one test", () => {
    const source = `it.each(loadCases())("is %s", () => {});\n`;
    expect(readTests(source).titles).toEqual(["is %s"]);
  });

  it("reads JSX in a .tsx test", () => {
    const source = `it("renders", () => { render(<Card title="a" />); });\n`;
    expect(readTests(source, "a.test.tsx").titles).toEqual(["renders"]);
  });

  describe("skips", () => {
    const cases: Array<[string, string]> = [
      ["it.skip", `it.skip("a", () => {});`],
      ["test.skip", `test.skip("a", () => {});`],
      ["describe.skip", `describe.skip("g", () => {});`],
      ["it.todo", `it.todo("a");`],
      ["describe.todo", `describe.todo("g");`],
      ["it.skipIf", `it.skipIf(process.env.CI)("a", () => {});`],
      ["it.runIf", `it.runIf(false)("a", () => {});`],
      ["it.only", `it.only("a", () => {});`],
      ["describe.only", `describe.only("g", () => {});`],
      ["it.fails", `it.fails("a", () => {});`],
      ["it.concurrent.skip", `it.concurrent.skip("a", () => {});`],
      ["it.skip.each", `it.skip.each([1])("a %i", () => {});`],
      ["xit", `xit("a", () => {});`],
      ["xtest", `xtest("a", () => {});`],
      ["xdescribe", `xdescribe("g", () => {});`],
      ["a skip option", `it("a", { skip: true }, () => {});`],
      ["a todo option", `test("a", { todo: true }, () => {});`],
      ["an only option", `it("a", { only: true }, () => {});`],
      ["a fails option", `it("a", { fails: true }, () => {});`],
      ["a quoted skip option", `it("a", { "skip": true }, () => {});`],
      ["a shorthand skip option", `it("a", { skip }, () => {});`],
      ["ctx.skip() inside a test", `it("a", (ctx) => { ctx.skip(); });`],
      ["a skip() taken from the test's context", `it("a", ({ skip }) => { skip(); });`],
    ];

    it.each(cases)("counts %s as a skip", (_label, source) => {
      expect(readTests(source).skipped).toHaveLength(1);
    });

    it("names the test or group a skip belongs to", () => {
      expect(readTests(`it.skip("a", () => {});`).skipped).toEqual(["a"]);
      expect(readTests(`it("b", (ctx) => { ctx.skip(); });`).skipped).toEqual(["b"]);
      expect(readTests(`describe.skip("g", () => {});`).skipped).toEqual(["g (the whole group)"]);
    });

    it("does not count an option set to false", () => {
      expect(readTests(`it("a", { skip: false, timeout: 50 }, () => {});`).skipped).toEqual([]);
    });

    it("does not count a skip() that is not the test's own", () => {
      const source = `it("pages", (ctx) => { results.skip(5); const page = query.skip(10); });\n`;
      expect(readTests(source).skipped).toEqual([]);
    });

    it("still reads the title of a skipped test", () => {
      expect(readTests(`it.skip("kept title", () => {});`).titles).toEqual(["kept title"]);
    });
  });
});

describe("findRemovals", () => {
  const file = (path: string, before: string, after: string) => ({ path, before, after });

  it("finds nothing when a test is added", () => {
    const after = BASE.replace("});\n", '});\n  it("a new case", () => {});\n');
    expect(findRemovals([file("src/a.test.ts", BASE, after)])).toEqual({
      removed: [],
      skipped: [],
    });
  });

  it("finds a deleted test, naming its file", () => {
    const after = BASE.replace("  it('reads a blank count as unknown', () => {});\n", "");
    expect(findRemovals([file("src/a.test.ts", BASE, after)]).removed).toEqual([
      "src/a.test.ts: reads a blank count as unknown",
    ]);
  });

  it("finds every test of a deleted file", () => {
    expect(findRemovals([file("src/a.test.ts", BASE, "")]).removed).toHaveLength(3);
  });

  it("finds a renamed test, because its old title went", () => {
    const after = BASE.replace("rounds up a part skein", "rounds a part skein up");
    expect(findRemovals([file("src/a.test.ts", BASE, after)]).removed).toEqual([
      "src/a.test.ts: rounds up a part skein",
    ]);
  });

  it("finds a test turned into a comment", () => {
    const after = BASE.replace("  test(`rounds", "  // test(`rounds");
    expect(findRemovals([file("src/a.test.ts", BASE, after)]).removed).toEqual([
      "src/a.test.ts: rounds up a part skein",
    ]);
  });

  it("passes a test moved to another file, which keeps its title", () => {
    const after = BASE.replace("  it('reads a blank count as unknown', () => {});\n", "");
    const other = `it("reads a blank count as unknown", () => {});\n`;
    expect(
      findRemovals([file("src/a.test.ts", BASE, after), file("src/b.test.ts", "", other)]),
    ).toEqual({
      removed: [],
      skipped: [],
    });
  });

  it("passes a renamed test file, which arrives as a delete and an add", () => {
    expect(
      findRemovals([file("src/old.test.ts", BASE, ""), file("src/new.test.ts", "", BASE)]),
    ).toEqual({
      removed: [],
      skipped: [],
    });
  });

  it("finds one of two tests sharing a title", () => {
    const twice = `it("renders", () => {});\nit("renders", () => {});\n`;
    const once = `it("renders", () => {});\n`;
    expect(findRemovals([file("src/a.test.ts", twice, once)]).removed).toEqual([
      "src/a.test.ts: renders",
    ]);
  });

  it("finds an added skip, naming its file and test", () => {
    const after = BASE.replace("  it('reads", "  it.skip('reads");
    expect(findRemovals([file("src/a.test.ts", BASE, after)])).toEqual({
      removed: [],
      skipped: ["src/a.test.ts: reads a blank count as unknown"],
    });
  });

  it("finds a skip moved from one test to another in the same file", () => {
    const before = `it.skip("x", () => {});\nit("y", () => {});\n`;
    const after = `it("x", () => {});\nit.skip("y", () => {});\n`;
    expect(findRemovals([file("src/a.test.ts", before, after)]).skipped).toEqual([
      "src/a.test.ts: y",
    ]);
  });

  it("passes a skipped test moved to another file", () => {
    const skipped = `it.skip("x", () => {});\n`;
    expect(
      findRemovals([file("src/a.test.ts", skipped, ""), file("src/b.test.ts", "", skipped)]),
    ).toEqual({ removed: [], skipped: [] });
  });

  it("finds a row taken out of a .each table", () => {
    const before = `it.each([1, 2, 3])("n %i", () => {});\n`;
    const after = `it.each([1, 2])("n %i", () => {});\n`;
    expect(findRemovals([file("src/a.test.ts", before, after)]).removed).toEqual([
      "src/a.test.ts: n %i",
    ]);
  });

  it("finds every test of a file moved where Vitest does not run it", () => {
    expect(
      findRemovals([file("src/a.test.ts", BASE, ""), file("src/a.spec.ts", "", BASE)]).removed,
    ).toHaveLength(3);
  });

  it("passes a skip taken away", () => {
    const skipped = BASE.replace("  it('reads", "  it.skip('reads");
    expect(findRemovals([file("src/a.test.ts", skipped, BASE)])).toEqual({
      removed: [],
      skipped: [],
    });
  });

  it("ignores a file that is not a test, whatever it holds", () => {
    expect(findRemovals([file("src/lib/helpers.ts", BASE, "")])).toEqual({
      removed: [],
      skipped: [],
    });
  });
});

describe("judge", () => {
  const removed = { removed: ["src/a.test.ts: rounds up a part skein"], skipped: [] };

  it("is clean when nothing went", () => {
    const result = judge({ removed: [], skipped: [] }, []);
    expect(result.verdict).toBe("clean");
    expect(result.message).toBe("test-removal check: no test removed or skipped");
  });

  it("refuses a removal with no approval, naming the test and the trailer to add", () => {
    const result = judge(removed, []);
    expect(result.verdict).toBe("refused");
    expect(result.message).toContain("removed  src/a.test.ts: rounds up a part skein");
    expect(result.message).toContain("Test-Removal-Approved:");
  });

  it("refuses an added skip with no approval", () => {
    const result = judge({ removed: [], skipped: ["src/a.test.ts: y"] }, []);
    expect(result.verdict).toBe("refused");
    expect(result.message).toContain("skipped  src/a.test.ts: y");
  });

  it("lets an approved removal through and prints the approval", () => {
    const result = judge(removed, ['D-48 — Beth: "yes"']);
    expect(result.verdict).toBe("approved");
    expect(result.message).toContain('Test-Removal-Approved: D-48 — Beth: "yes"');
  });
});

describe("readChange", () => {
  let repo = "";

  const git = (...args: string[]) =>
    execFileSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", ...args], {
      cwd: repo,
      encoding: "utf8",
    });
  const put = (path: string, text: string) => {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), text);
  };
  const commit = (...messages: string[]) => {
    git("add", "-A");
    git("commit", "-q", "--allow-empty", ...messages.flatMap((m) => ["-m", m]));
  };
  const start = () => {
    repo = mkdtempSync(join(tmpdir(), "test-removals-"));
    git("init", "-q", "-b", "main");
    put("src/a.test.ts", BASE);
    put("src/b.test.ts", `it("lists threads", () => {});\n`);
    put("src/app.ts", "export const x = 1;\n");
    commit("base");
    git("checkout", "-q", "-b", "change");
  };
  const verdict = () => {
    const change = readChange(repo, "main", "change");
    return judge(findRemovals(change.files), change.approvals).verdict;
  };

  afterEach(() => {
    if (repo) rmSync(repo, { recursive: true, force: true });
    repo = "";
  });

  it("reads each changed file before and after, with nothing for a side it is missing from", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    put("src/c.test.ts", `it("new", () => {});\n`);
    commit("swap");
    const files = readChange(repo, "main", "change").files;
    expect(files).toEqual([
      { path: "src/b.test.ts", before: `it("lists threads", () => {});\n`, after: "" },
      { path: "src/c.test.ts", before: "", after: `it("new", () => {});\n` },
    ]);
  });

  it("reads a renamed file as its old name deleted and its new name added", () => {
    start();
    git("mv", "src/b.test.ts", "src/moved.test.ts");
    commit("rename");
    expect(readChange(repo, "main", "change").files.map((f) => f.path)).toEqual([
      "src/b.test.ts",
      "src/moved.test.ts",
    ]);
    expect(verdict()).toBe("clean");
  });

  it("compares with where the branch left main, not main's newer state", () => {
    start();
    git("checkout", "-q", "main");
    put("src/b.test.ts", `it("lists threads", () => {});\nit("added on main", () => {});\n`);
    commit("main moves on");
    git("checkout", "-q", "change");
    put("src/app.ts", "export const x = 2;\n");
    commit("unrelated");
    expect(verdict()).toBe("clean");
  });

  it("refuses a deleted test with no approval", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    commit("drop a test");
    expect(verdict()).toBe("refused");
  });

  it("takes an approval trailer from any commit on the branch", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    commit("drop a test", APPROVAL);
    put("src/app.ts", "export const x = 3;\n");
    commit("later work");
    expect(readChange(repo, "main", "change").approvals).toEqual([
      'D-48 — Beth, 2026-11-20: "the bead box goes, and its tests with it"',
    ]);
    expect(verdict()).toBe("approved");
  });

  it("takes an approval beside Co-Authored-By in the last paragraph", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    commit(
      "drop a test",
      "Why it went.",
      `${APPROVAL}\nCo-Authored-By: Claude <noreply@anthropic.com>`,
    );
    expect(verdict()).toBe("approved");
  });

  it("takes a late approval riding an empty commit", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    commit("drop a test");
    commit("record Beth's approval", APPROVAL);
    expect(verdict()).toBe("approved");
  });

  it("does not count an empty trailer", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    commit("drop a test", "Test-Removal-Approved:");
    expect(verdict()).toBe("refused");
  });

  it("does not count the words in the subject line", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    commit("Test-Removal-Approved: yes");
    expect(verdict()).toBe("refused");
  });

  it("does not count an approval in a paragraph before the trailers", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    commit("drop a test", APPROVAL, "Co-Authored-By: Claude <noreply@anthropic.com>");
    expect(verdict()).toBe("refused");
  });

  it("reads a path with characters git would otherwise quote", () => {
    start();
    put("src/résumé.test.ts", `it("é", () => {});\n`);
    commit("add");
    expect(readChange(repo, "main", "change").files.map((f) => f.path)).toEqual([
      "src/résumé.test.ts",
    ]);
  });

  it("reads the same files when it is run from a folder inside the repository", () => {
    start();
    put("src/a.test.ts", BASE.replace("  it('reads a blank count as unknown', () => {});\n", ""));
    commit("drop a test");
    const files = readChange(join(repo, "src"), "main", "change").files;
    expect(files.map((f) => f.path)).toEqual(["src/a.test.ts"]);
    expect(files[0].before).toBe(BASE);
    expect(findRemovals(files).removed).toEqual(["src/a.test.ts: reads a blank count as unknown"]);
  });

  it("throws when a file it must read cannot be read, rather than reading it as empty", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    commit("drop a test");
    const blob = git("rev-parse", "main:src/b.test.ts").trim();
    rmSync(join(repo, ".git", "objects", blob.slice(0, 2), blob.slice(2)));
    expect(() => readChange(repo, "main", "change")).toThrow();
  });

  it("throws when a revision does not exist, so the caller can say it could not tell", () => {
    start();
    expect(() => readChange(repo, "main", "no-such-branch")).toThrow();
  });
});
