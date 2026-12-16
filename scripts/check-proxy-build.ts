/**
 * The last step of `npm run gate`, after `build`, and a CI step of its own (D-110): fails when the
 * finished build holds no proxy, the outer sign-in fence. The decision and its messages live in
 * `src/lib/utils/proxy-build-check.ts`, where they are tested; this file is I/O.
 */
import { existsSync, readFileSync } from "node:fs";
import { checkProxyBuilt } from "../src/lib/utils/proxy-build-check";

function read(path: string): string | undefined {
  return existsSync(path) ? readFileSync(path, "utf8") : undefined;
}

const failure = checkProxyBuilt({
  functionsConfig: read(".next/server/functions-config-manifest.json"),
  middlewareManifest: read(".next/server/middleware-manifest.json"),
});

if (failure) {
  console.error(`[proxy] ✗ ${failure}`);
  process.exit(1);
}

console.log("[proxy] ✓ the build holds the proxy, the outer sign-in fence");
