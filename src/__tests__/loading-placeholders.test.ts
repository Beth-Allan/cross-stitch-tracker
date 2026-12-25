import { existsSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const DASHBOARD = join(process.cwd(), "src/app/(dashboard)");

const pages = readdirSync(DASHBOARD, { recursive: true, encoding: "utf8" }).filter(
  (file) => basename(file) === "page.tsx",
);

describe("loading placeholders", () => {
  it("finds the signed-in pages", () => {
    expect(pages).toContain("settings/page.tsx");
    expect(pages).toContain("charts/[id]/(detail)/page.tsx");
  });

  // Next shows the nearest loading.tsx above a page that has none, which is another page's
  // layout: a chart's own page used to load as the Pattern Dive list.
  it("gives every signed-in page a loading.tsx of its own", () => {
    const borrowing = pages.filter(
      (page) => !existsSync(join(DASHBOARD, dirname(page), "loading.tsx")),
    );

    expect(borrowing).toEqual([]);
  });

  // A loading.tsx also covers every page in the folders beneath it, and Next can show it there
  // for a moment first. A page with others beneath it sits in a route group, such as `(list)`.
  it("puts no loading.tsx above another page", () => {
    const covered = pages.filter((page) => {
      const folders = dirname(page).split("/");
      return folders.some((_, depth) =>
        existsSync(join(DASHBOARD, ...folders.slice(0, depth), "loading.tsx")),
      );
    });

    expect(covered).toEqual([]);
  });
});
