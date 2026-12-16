/** The two files of a finished build, as text, or `undefined` where the build wrote none. */
export type ProxyBuildFiles = {
  /** `.next/server/functions-config-manifest.json`: where a Node-runtime proxy is recorded. */
  functionsConfig: string | undefined;
  /** `.next/server/middleware-manifest.json`: where an Edge-runtime proxy is recorded. */
  middlewareManifest: string | undefined;
};

const WHERE_IT_BELONGS =
  "Next reads the proxy only beside the app folder, so here src/proxy.ts; a file anywhere else is skipped without a word, and the outer sign-in fence with it";

/**
 * Whether a finished `next build` holds the proxy, the outer sign-in fence, returning `null` when it
 * does and the reason to fail when it does not. It reads what Next built rather than where the file
 * sits, so a Next release that moves the file's rule again fails here too (D-109, D-110).
 *
 * Next 16.4.6 records a Node-runtime proxy, the default, under `/_middleware` in the functions
 * config, and an Edge-runtime one under `middleware["/"]` in the middleware manifest, which stays
 * empty otherwise: reading either alone would pass a missing fence or fail a working one. A missing
 * or unreadable file fails, as "could not tell", rather than reading as a build with no proxy.
 */
export function checkProxyBuilt(files: ProxyBuildFiles): string | null {
  if (files.functionsConfig === undefined && files.middlewareManifest === undefined) {
    return "No build to read: run `next build` (or `npm run build`) first.";
  }

  const node = readSection(files.functionsConfig, "functions", "functions-config-manifest.json");
  if (typeof node === "string") return node;
  const edge = readSection(files.middlewareManifest, "middleware", "middleware-manifest.json");
  if (typeof edge === "string") return edge;

  const proxy = node["/_middleware"] ?? edge["/"];
  if (proxy === undefined) {
    return `The build has no proxy. ${WHERE_IT_BELONGS}.`;
  }

  const matchers = isRecord(proxy) ? proxy.matchers : undefined;
  if (!Array.isArray(matchers) || matchers.length === 0) {
    return "The build's proxy has no matchers, so it runs on no request. Check the `matcher` in src/proxy.ts.";
  }

  return null;
}

/** The named object inside one manifest, or the reason it could not be read. */
function readSection(
  text: string | undefined,
  key: string,
  file: string,
): Record<string, unknown> | string {
  if (text === undefined) {
    return `Could not tell: the build wrote no ${file}. Next may have moved where it records the proxy; read node_modules/next.`;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return `Could not tell: ${file} is not JSON.`;
  }
  const section = isRecord(parsed) ? parsed[key] : undefined;
  if (!isRecord(section)) {
    return `Could not tell: ${file} has no "${key}" object. Next may have changed its shape; read node_modules/next.`;
  }
  return section;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
