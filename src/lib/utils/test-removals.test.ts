import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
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
  it("knows a Vitest file by its .test or .spec name", () => {
    expect(isTestFile("src/lib/utils/skein.test.ts")).toBe(true);
    expect(isTestFile("src/components/a/b.test.tsx")).toBe(true);
    expect(isTestFile("src/x.spec.js")).toBe(true);
  });

  it("does not count a helper, a mock or a doc", () => {
    expect(isTestFile("src/__tests__/mocks/factories.ts")).toBe(false);
    expect(isTestFile("src/__tests__/test-utils.tsx")).toBe(false);
    expect(isTestFile("docs/TESTING.md")).toBe(false);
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
    expect(readTests(BASE).skips).toBe(0);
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
    expect(readTests(source).titles).toEqual(["pins %i", "table $a", "inner"]);
  });

  it("reads a concurrent test and a template title with a placeholder", () => {
    const source = 'it.concurrent("fast", () => {});\nit(`${label} saves`, () => {});\n';
    expect(readTests(source).titles).toEqual(["fast", "${label} saves"]);
  });

  it("ignores a call to it or test with no title, and a method called it", () => {
    const source = `it(name, () => {});\nfoo.it("not a test", () => {});\nexpect(x).test("nor this");\n`;
    expect(readTests(source).titles).toEqual([]);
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
      ["ctx.skip() inside a test", `it("a", (ctx) => { ctx.skip(); });`],
    ];

    it.each(cases)("counts %s as a skip", (_label, source) => {
      expect(readTests(source).skips).toBe(1);
    });

    it("does not count an option set to false", () => {
      expect(readTests(`it("a", { skip: false, timeout: 50 }, () => {});`).skips).toBe(0);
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
    expect(findRemovals([file("a.test.ts", BASE, after)])).toEqual({ removed: [], skipped: [] });
  });

  it("finds a deleted test, naming its file", () => {
    const after = BASE.replace("  it('reads a blank count as unknown', () => {});\n", "");
    expect(findRemovals([file("a.test.ts", BASE, after)]).removed).toEqual([
      "a.test.ts: reads a blank count as unknown",
    ]);
  });

  it("finds every test of a deleted file", () => {
    expect(findRemovals([file("a.test.ts", BASE, "")]).removed).toHaveLength(3);
  });

  it("finds a renamed test, because its old title went", () => {
    const after = BASE.replace("rounds up a part skein", "rounds a part skein up");
    expect(findRemovals([file("a.test.ts", BASE, after)]).removed).toEqual([
      "a.test.ts: rounds up a part skein",
    ]);
  });

  it("finds a test turned into a comment", () => {
    const after = BASE.replace("  test(`rounds", "  // test(`rounds");
    expect(findRemovals([file("a.test.ts", BASE, after)]).removed).toEqual([
      "a.test.ts: rounds up a part skein",
    ]);
  });

  it("passes a test moved to another file, which keeps its title", () => {
    const after = BASE.replace("  it('reads a blank count as unknown', () => {});\n", "");
    const other = `it("reads a blank count as unknown", () => {});\n`;
    expect(findRemovals([file("a.test.ts", BASE, after), file("b.test.ts", "", other)])).toEqual({
      removed: [],
      skipped: [],
    });
  });

  it("passes a renamed test file, which arrives as a delete and an add", () => {
    expect(findRemovals([file("old.test.ts", BASE, ""), file("new.test.ts", "", BASE)])).toEqual({
      removed: [],
      skipped: [],
    });
  });

  it("finds one of two tests sharing a title", () => {
    const twice = `it("renders", () => {});\nit("renders", () => {});\n`;
    const once = `it("renders", () => {});\n`;
    expect(findRemovals([file("a.test.ts", twice, once)]).removed).toEqual(["a.test.ts: renders"]);
  });

  it("finds an added skip, naming its file", () => {
    const after = BASE.replace("  it('reads", "  it.skip('reads");
    expect(findRemovals([file("a.test.ts", BASE, after)])).toEqual({
      removed: [],
      skipped: ["a.test.ts: 1 skip added"],
    });
  });

  it("passes a skip taken away", () => {
    const skipped = BASE.replace("  it('reads", "  it.skip('reads");
    expect(findRemovals([file("a.test.ts", skipped, BASE)])).toEqual({ removed: [], skipped: [] });
  });

  it("ignores a file that is not a test, whatever it holds", () => {
    expect(findRemovals([file("src/lib/helpers.ts", BASE, "")])).toEqual({
      removed: [],
      skipped: [],
    });
  });
});

describe("judge", () => {
  const removed = { removed: ["a.test.ts: rounds up a part skein"], skipped: [] };

  it("is clean when nothing went", () => {
    const result = judge({ removed: [], skipped: [] }, []);
    expect(result.verdict).toBe("clean");
    expect(result.message).toBe("test-removal check: no test removed or skipped");
  });

  it("refuses a removal with no approval, naming the test and the trailer to add", () => {
    const result = judge(removed, []);
    expect(result.verdict).toBe("refused");
    expect(result.message).toContain("removed  a.test.ts: rounds up a part skein");
    expect(result.message).toContain("Test-Removal-Approved:");
  });

  it("refuses an added skip with no approval", () => {
    const result = judge({ removed: [], skipped: ["a.test.ts: 1 skip added"] }, []);
    expect(result.verdict).toBe("refused");
    expect(result.message).toContain("skipped  a.test.ts: 1 skip added");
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
    commit("drop a test, Test-Removal-Approved: yes");
    expect(verdict()).toBe("refused");
  });

  it("does not count an approval in a paragraph before the trailers", () => {
    start();
    git("rm", "-q", "src/b.test.ts");
    commit("drop a test", APPROVAL, "Co-Authored-By: Claude <noreply@anthropic.com>");
    expect(verdict()).toBe("refused");
  });

  it("throws when a revision does not exist, so the caller can say it could not tell", () => {
    start();
    expect(() => readChange(repo, "main", "no-such-branch")).toThrow();
  });
});
