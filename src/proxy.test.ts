import { AsyncLocalStorage } from "node:async_hooks";
import { describe, it, expect, vi } from "vitest";

vi.mock("next-auth", () => ({
  default: () => ({ auth: vi.fn(), handlers: {}, signIn: vi.fn(), signOut: vi.fn() }),
}));

// Next sets this global itself when it runs; its matcher refuses to load without it.
vi.stubGlobal("AsyncLocalStorage", AsyncLocalStorage);

const { unstable_doesMiddlewareMatch } = await import("next/experimental/testing/server");
const { config } = await import("./proxy");

/** Asks Next itself, which compiles the matcher with path-to-regexp rather than `RegExp`. */
function reachesFence(path: string): boolean {
  return unstable_doesMiddlewareMatch({ config, nextConfig: {}, url: path });
}

describe("the proxy matcher", () => {
  it.each([
    "/",
    "/charts",
    "/charts/abc123",
    "/charts/abc123/edit",
    "/stats",
    "/settings",
    "/supplies/brands",
    // Not a route today; the point is that a new one arrives gated by default.
    "/api/uploads",
    // Reaches the fence, where the authorized callback lets it through.
    "/login",
    // Near misses: an excluded name deeper in the path, or one that only starts like an icon.
    "/charts/api/auth",
    "/charts/icon-1.png",
    "/icon-list",
    // Near misses: a path that starts with an excluded name and carries on past its end.
    "/api/authors",
    "/api/authX",
    "/_next/imageX",
    "/favicon.icox",
    "/icon-a.pngs",
    "/manifest.webmanifesto",
    // A name is one segment, and its dot is a dot.
    "/icon-set/secret.png",
    "/faviconXico",
  ])("sends %s through the fence", (path) => {
    expect(reachesFence(path)).toBe(true);
  });

  it.each([
    // Auth.js's own endpoints must stay reachable or sign-in cannot happen.
    "/api/auth",
    "/api/auth/session",
    "/api/auth/callback/credentials",
    "/_next/static/chunks/main.js",
    "/_next/image",
    "/favicon.ico",
    "/icon-192x192.png",
    "/icon-512x512.png",
    "/manifest.webmanifest",
  ])("leaves %s outside it", (path) => {
    expect(reachesFence(path)).toBe(false);
  });
});
