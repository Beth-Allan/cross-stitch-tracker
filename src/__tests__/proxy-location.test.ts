import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";

const repo = resolve(import.meta.dirname, "../..");

// Next 16 reads the proxy only from beside the `app` folder: "in the project root, or inside
// `src` if applicable, so that it is located at the same level as `pages` or `app`"
// (node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md). A file
// anywhere else is skipped without a warning, and the outer sign-in fence goes with it. The
// proxy's own tests import it by path, so they pass wherever it sits; this test does not.
describe("the proxy's place in the repo", () => {
  it("sits beside the app folder, in src/", () => {
    expect(existsSync(resolve(repo, "src/app"))).toBe(true);
    expect(existsSync(resolve(repo, "src/proxy.ts"))).toBe(true);
  });

  it.each(["proxy.ts", "middleware.ts", "src/middleware.ts"])(
    "has no %s, which Next would skip or take instead",
    (path) => {
      expect(existsSync(resolve(repo, path))).toBe(false);
    },
  );
});
