import { describe, it, expect } from "vitest";
import {
  briefStage,
  formatBriefLookup,
  formatSectionLookup,
  lookupBrief,
  lookupProtocolSection,
} from "./brief-lookup";

// Fixture text only: a test that names the real plan or protocol turns them into code for the
// fast path (scripts/change-scope.sh), so these paths are invented.
const CURRENT = `# Build plan

## Stage W

### W-1 Quick wins — **ungated**

Finished — the brief moved verbatim to the finished file, under this heading.

### W-10 Fence slivers — **split into W-10a and W-10b**

- **Objective:** the slivers.
  - **W-10a — the list.** Rows: six.
  - **W-10b — the fence.** Records.

### W-13 One gate step

- **Objective:** thirteen.

### W-14 The item-brief lookup — **ungated**

- **Objective:** a session reads its brief.
- **Done-when:** one command prints it.

---

## Stage C

### C-1 The catalogue

- **Objective:** the parent.

#### Traps in detail

Inside C-1.

### C-1a The suffixed codes

- **Objective:** suffixes.

### A-1 Whole-codebase quality + security audit

- **Objective:** no dash in the heading.

### P9 Query scale — **split**

The size check fired.

#### P9a The invisible half — **built**

Finished — the brief moved verbatim to the finished file, under this heading.

#### P9a-2 The other half

- **Objective:** the hyphen suffix.

#### P9b The visible half

- **Objective:** a four-hash brief.

### P10 Dependency bump
`;

const FINISHED = `# Build plan — finished briefs

### W-1 Quick wins — **ungated**

- **Objective:** the quick wins.
- **Done-when:** they landed.

#### P9a The invisible half — **built**

- **Objective:** the dashboard side.
`;

const SOURCES = [
  { path: "plans/current.md", text: CURRENT },
  { path: "plans/finished.md", text: FINISHED },
];

describe("lookupBrief", () => {
  it("returns a ### brief verbatim, from its heading to the next heading, trailing rule dropped", () => {
    expect(lookupBrief("W-14", SOURCES)).toEqual({
      found: true,
      id: "W-14",
      path: "plans/current.md",
      line: 19,
      text:
        "### W-14 The item-brief lookup — **ungated**\n\n" +
        "- **Objective:** a session reads its brief.\n" +
        "- **Done-when:** one command prints it.",
    });
  });

  it("returns a #### brief, which ends at the next #### heading", () => {
    const result = lookupBrief("P9b", SOURCES);
    expect(result).toMatchObject({ found: true, line: 56 });
    expect(result.found && result.text).toBe(
      "#### P9b The visible half\n\n- **Objective:** a four-hash brief.",
    );
  });

  it("keeps a sub-heading that opens no item inside the brief", () => {
    const result = lookupBrief("C-1", SOURCES);
    expect(result.found && result.text).toBe(
      "### C-1 The catalogue\n\n- **Objective:** the parent.\n\n" +
        "#### Traps in detail\n\nInside C-1.",
    );
  });

  it("ends a ### brief at the next item's #### heading", () => {
    const result = lookupBrief("P9", SOURCES);
    expect(result.found && result.text).toBe(
      "### P9 Query scale — **split**\n\nThe size check fired.",
    );
  });

  it("finds a heading that carries no dash", () => {
    const result = lookupBrief("A-1", SOURCES);
    expect(result.found && result.text).toBe(
      "### A-1 Whole-codebase quality + security audit\n\n- **Objective:** no dash in the heading.",
    );
  });

  it.each([
    ["C-1a", "### C-1a The suffixed codes"],
    ["W-1", "### W-1 Quick wins — **ungated**"],
    ["P9a", "#### P9a The invisible half — **built**"],
    ["P9a-2", "#### P9a-2 The other half"],
    ["W-13", "### W-13 One gate step"],
  ])("matches the whole id %s, never one that begins with it", (id, heading) => {
    const result = lookupBrief(id, SOURCES);
    expect(result.found && result.text.split("\n")[0]).toBe(heading);
  });

  it("finds the brief in the finished file, never stopping at the stub left behind", () => {
    expect(lookupBrief("W-1", SOURCES)).toMatchObject({
      found: true,
      path: "plans/finished.md",
      line: 3,
      text: "### W-1 Quick wins — **ungated**\n\n- **Objective:** the quick wins.\n- **Done-when:** they landed.",
    });
    expect(lookupBrief("P9a", SOURCES)).toMatchObject({ found: true, path: "plans/finished.md" });
  });

  it("ignores case in the id asked for and returns the heading's own spelling", () => {
    expect(lookupBrief("w-14", SOURCES)).toMatchObject({ found: true, id: "W-14", line: 19 });
  });

  it("returns the parent brief for an id that lives inside it, naming the parent", () => {
    const result = lookupBrief("W-10a", SOURCES);
    expect(result).toMatchObject({ found: true, id: "W-10a", parentId: "W-10", line: 9 });
    expect(result.found && result.text).toContain("  - **W-10a — the list.** Rows: six.");
  });

  it("takes the parent's full brief from the finished file, never its stub", () => {
    const sources = [
      {
        path: "c.md",
        text: "### W-10 Fence — **split into W-10a and W-10b**\n\nFinished — moved.\n",
      },
      {
        path: "f.md",
        text: "### W-10 Fence — **split into W-10a and W-10b**\n\n- **Objective:** slivers.\n",
      },
    ];
    expect(lookupBrief("W-10a", sources)).toMatchObject({ found: true, path: "f.md" });
  });

  it("takes a parent only for a letter or hyphen suffix, never a further digit", () => {
    const sources = [{ path: "p.md", text: "### W-1 One\n\nLater W-15 will do this.\n" }];
    expect(lookupBrief("W-15", sources)).toMatchObject({ found: false });
  });

  it("returns the parent's own spelling of an id asked for in another case", () => {
    expect(lookupBrief("w-10a", SOURCES)).toMatchObject({ found: true, id: "W-10a" });
  });

  it("keeps a numbered or dated sub-heading inside the brief", () => {
    const text =
      "### F-8 Batch\n\n#### 1. The first fix\n\nOne.\n\n#### 2026-12-12 amendment\n\nTwo.\n";
    const sources = [{ path: "p.md", text }];
    expect(lookupBrief("F-8", sources)).toMatchObject({ found: true, text: text.trimEnd() });
    expect(lookupBrief("1.", sources)).toMatchObject({ found: false, nearest: ["F-8"] });
  });

  it("closes a fence only on a marker of the same kind and at least its length", () => {
    const text = "### X-1 One\n\n````md\n```\n### X-2 inside\n```\n````\n\nStill X-1\n";
    const sources = [{ path: "p.md", text }];
    expect(lookupBrief("X-1", sources)).toMatchObject({ found: true, text: text.trimEnd() });
    expect(lookupBrief("X-2", sources)).toMatchObject({ found: false });

    const otherKind = "### X-1 One\n\n```md\n~~~~\n### X-2 inside\n~~~~\n```\n\nStill X-1\n";
    const otherSources = [{ path: "p.md", text: otherKind }];
    expect(lookupBrief("X-1", otherSources)).toMatchObject({
      found: true,
      text: otherKind.trimEnd(),
    });
    expect(lookupBrief("X-2", otherSources)).toMatchObject({ found: false });
  });

  it("does not take a parent that never names the id", () => {
    expect(lookupBrief("W-10c", SOURCES)).toMatchObject({ found: false });
  });

  it("names the nearest ids when there is no brief", () => {
    expect(lookupBrief("W-15", SOURCES)).toEqual({
      found: false,
      id: "W-15",
      nearest: ["W-1", "W-10", "W-13", "W-14", "C-1", "C-1a"],
    });
  });

  it("ignores a heading inside a fenced code block", () => {
    const text = "### X-1 Real\n\n```\n### X-2 Example only\n```\n\nStill X-1.\n";
    const sources = [{ path: "p.md", text }];
    expect(lookupBrief("X-2", sources)).toMatchObject({ found: false });
    expect(lookupBrief("X-1", sources)).toMatchObject({ found: true, text: text.trimEnd() });
  });
});

describe("briefStage", () => {
  it("names the ## heading a brief sits under", () => {
    expect(briefStage("W-14", SOURCES)).toBe("Stage W");
    expect(briefStage("c-1a", SOURCES)).toBe("Stage C");
  });

  it("takes a finished brief's stage from the stub its heading left in the plan", () => {
    expect(briefStage("W-1", SOURCES)).toBe("Stage W");
    expect(briefStage("P9a", SOURCES)).toBe("Stage C");
  });

  it("takes the parent's stage for an id with no heading of its own", () => {
    expect(briefStage("W-10a", SOURCES)).toBe("Stage W");
  });

  it("is null for an id with no brief, or a brief under no ## heading", () => {
    expect(briefStage("W-15", SOURCES)).toBeNull();
    expect(
      briefStage("X-1", [{ path: "x.md", text: "# Plan\n\n### X-1 Alone\n\nBody.\n" }]),
    ).toBeNull();
  });

  it("ignores a ## heading inside a fenced code block", () => {
    const text = "## Stage Q\n\n```\n## Stage Z\n```\n\n### Q-1 Fenced\n\nBody.\n";
    expect(briefStage("Q-1", [{ path: "q.md", text }])).toBe("Stage Q");
  });
});

describe("formatBriefLookup", () => {
  it("heads a found brief with its id and place, then prints it verbatim", () => {
    const result = lookupBrief("W-14", SOURCES);
    expect(formatBriefLookup(result, SOURCES)).toBe(
      "── W-14 · plans/current.md:19 ──\n" +
        "### W-14 The item-brief lookup — **ungated**\n\n" +
        "- **Objective:** a session reads its brief.\n" +
        "- **Done-when:** one command prints it.\n",
    );
  });

  it("says when the brief printed is the parent's", () => {
    const result = lookupBrief("W-10a", SOURCES);
    expect(formatBriefLookup(result, SOURCES).split("\n")[0]).toBe(
      "── W-10a has no heading of its own: this is W-10's brief, which holds it · plans/current.md:9 ──",
    );
  });

  it("says what was searched and names the nearest ids when nothing is found", () => {
    expect(formatBriefLookup(lookupBrief("W-15", SOURCES), SOURCES)).toBe(
      'No brief for "W-15" in plans/current.md or plans/finished.md. ' +
        "Nearest ids: W-1, W-10, W-13, W-14, C-1, C-1a\n",
    );
  });
});

const PROTOCOL = `# Session Protocol

Intro.

---

## 1. Session mechanics (every session)

One.

## 2. Work-item session flow (\`/work-item <id>\`)

1. **Start.** Branch.
2. **Read.**

### A sub-heading

Still two.

---

## 3. TDD + test policy

Three.
`;

describe("lookupProtocolSection", () => {
  it("returns one numbered section verbatim, its own sub-headings kept, trailing rule dropped", () => {
    expect(lookupProtocolSection("2", PROTOCOL)).toEqual({
      found: true,
      number: "2",
      line: 11,
      text:
        "## 2. Work-item session flow (`/work-item <id>`)\n\n" +
        "1. **Start.** Branch.\n2. **Read.**\n\n### A sub-heading\n\nStill two.",
    });
  });

  it.each(["§2", "2.", " 2 "])("accepts %j for section 2", (arg) => {
    expect(lookupProtocolSection(arg, PROTOCOL)).toMatchObject({ found: true, line: 11 });
  });

  it("does not take section 1 for 12 or 21", () => {
    expect(lookupProtocolSection("12", PROTOCOL)).toMatchObject({ found: false });
    expect(lookupProtocolSection("21", PROTOCOL)).toMatchObject({ found: false });
  });

  it("returns the last section through the end of the file", () => {
    expect(lookupProtocolSection("3", PROTOCOL)).toMatchObject({
      text: "## 3. TDD + test policy\n\nThree.",
    });
  });

  it("lists the sections there are when the number is missing", () => {
    expect(lookupProtocolSection("9", PROTOCOL)).toEqual({
      found: false,
      number: "9",
      sections: [
        { number: "1", title: "Session mechanics (every session)" },
        { number: "2", title: "Work-item session flow (`/work-item <id>`)" },
        { number: "3", title: "TDD + test policy" },
      ],
    });
  });
});

describe("formatSectionLookup", () => {
  it("heads a found section with its number and place", () => {
    const out = formatSectionLookup(lookupProtocolSection("3", PROTOCOL), "proto/p.md");
    expect(out).toBe("── protocol §3 · proto/p.md:22 ──\n## 3. TDD + test policy\n\nThree.\n");
  });

  it("lists the sections when the number is missing", () => {
    expect(formatSectionLookup(lookupProtocolSection("9", PROTOCOL), "proto/p.md")).toBe(
      'No section "9" in proto/p.md. Sections: 1 Session mechanics (every session) · ' +
        "2 Work-item session flow (`/work-item <id>`) · 3 TDD + test policy\n",
    );
  });
});
