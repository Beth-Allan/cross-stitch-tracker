import { describe, it, expect } from "vitest";
import { checkProxyBuilt } from "./proxy-build-check";

// What `next build` wrote on main (Next 16.4.6, 2026-12-15) with `src/proxy.ts` in place: a
// Node-runtime proxy is recorded in functions-config-manifest.json, and middleware-manifest.json is
// empty whether the proxy exists or not.
const MAIN_FUNCTIONS_CONFIG = JSON.stringify({
  version: 1,
  functions: {
    "/_middleware": {
      runtime: "nodejs",
      matchers: [
        {
          regexp:
            "^(?:\\/(_next\\/data\\/[^/]{1,}))?(?:\\/((?!api\\/auth|_next\\/static|_next\\/image|favicon.ico|icon-.*\\.png|manifest\\.webmanifest).*))(\\.json|\\.rsc|\\.segments\\/.+\\.segment\\.rsc)?[\\/#\\?]?$",
          originalSource:
            "/((?!api/auth|_next/static|_next/image|favicon.ico|icon-.*\\.png|manifest\\.webmanifest).*)",
        },
      ],
    },
  },
});

const EMPTY_MIDDLEWARE_MANIFEST = JSON.stringify({
  version: 3,
  middleware: {},
  sortedMiddleware: [],
  functions: {},
});

// The same build with the file moved back to the repo root, where Next 16 skips it.
const NO_PROXY_FUNCTIONS_CONFIG = JSON.stringify({ version: 1, functions: {} });

// An Edge-runtime proxy, as Next's middleware plugin records it: under `middleware["/"]` in
// middleware-manifest.json, and nothing under `/_middleware` in functions-config-manifest.json.
const EDGE_MIDDLEWARE_MANIFEST = JSON.stringify({
  version: 3,
  middleware: {
    "/": {
      files: ["server/edge/chunks/middleware.js"],
      name: "middleware",
      page: "/",
      matchers: [{ regexp: "^.*$", originalSource: "/:path*" }],
      wasm: [],
      assets: [],
      env: {},
    },
  },
  sortedMiddleware: ["/"],
  functions: {},
});

describe("checkProxyBuilt", () => {
  it("passes main's build, whose Node-runtime proxy is in the functions config", () => {
    expect(
      checkProxyBuilt({
        functionsConfig: MAIN_FUNCTIONS_CONFIG,
        middlewareManifest: EMPTY_MIDDLEWARE_MANIFEST,
      }),
    ).toBeNull();
  });

  it("passes an Edge-runtime proxy, which is in the middleware manifest instead", () => {
    expect(
      checkProxyBuilt({
        functionsConfig: NO_PROXY_FUNCTIONS_CONFIG,
        middlewareManifest: EDGE_MIDDLEWARE_MANIFEST,
      }),
    ).toBeNull();
  });

  it("fails a build with no proxy in either file, and names where the file belongs", () => {
    const failure = checkProxyBuilt({
      functionsConfig: NO_PROXY_FUNCTIONS_CONFIG,
      middlewareManifest: EMPTY_MIDDLEWARE_MANIFEST,
    });
    expect(failure).toMatch(/no proxy/i);
    expect(failure).toContain("src/proxy.ts");
  });

  it("fails when the functions config records other functions but no proxy", () => {
    const failure = checkProxyBuilt({
      functionsConfig: JSON.stringify({
        version: 1,
        functions: { "/api/upload": { maxDuration: 60 } },
      }),
      middlewareManifest: EMPTY_MIDDLEWARE_MANIFEST,
    });
    expect(failure).toMatch(/no proxy/i);
  });

  it("fails a proxy recorded with no matchers, which runs on no request", () => {
    const failure = checkProxyBuilt({
      functionsConfig: JSON.stringify({
        version: 1,
        functions: { "/_middleware": { runtime: "nodejs", matchers: [] } },
      }),
      middlewareManifest: EMPTY_MIDDLEWARE_MANIFEST,
    });
    expect(failure).toMatch(/no request/i);
  });

  it("fails when there is no build to read", () => {
    const failure = checkProxyBuilt({ functionsConfig: undefined, middlewareManifest: undefined });
    expect(failure).toMatch(/next build/);
  });

  it.each([
    ["the functions config", { functionsConfig: undefined }],
    ["the middleware manifest", { middlewareManifest: undefined }],
  ])("fails, rather than reading it as empty, when %s is missing", (_name, missing) => {
    const failure = checkProxyBuilt({
      functionsConfig: MAIN_FUNCTIONS_CONFIG,
      middlewareManifest: EMPTY_MIDDLEWARE_MANIFEST,
      ...missing,
    });
    expect(failure).toMatch(/could not tell/i);
  });

  it.each([
    ["is not JSON", "{ version: 1,"],
    ["has no functions object", JSON.stringify({ version: 1 })],
    ["is not an object", JSON.stringify(["/_middleware"])],
  ])("fails, rather than passing, when the functions config %s", (_name, text) => {
    const failure = checkProxyBuilt({
      functionsConfig: text,
      middlewareManifest: EMPTY_MIDDLEWARE_MANIFEST,
    });
    expect(failure).toMatch(/could not tell/i);
  });

  it("fails, rather than passing, when the middleware manifest has no middleware object", () => {
    const failure = checkProxyBuilt({
      functionsConfig: NO_PROXY_FUNCTIONS_CONFIG,
      middlewareManifest: JSON.stringify({ version: 3 }),
    });
    expect(failure).toMatch(/could not tell/i);
  });
});
