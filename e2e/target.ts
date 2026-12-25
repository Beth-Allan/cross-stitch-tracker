/**
 * Where the click-through test may point, and what it signs in with.
 *
 * Nobody types an address. The run looks up the preview Vercel reported to GitHub for the commit it
 * was started on (`find-preview.ts`), and only one named `Preview` will do: that is the first lock.
 * The second is the shape below: the password goes to no host but a Vercel deployment's own
 * address. The shape alone cannot tell a preview from an older Production deployment (both are
 * `cross-stitch-tracker-<id>-adolwyn`), so the third lock is in the login itself: production
 * refuses the test login, so the run can never sign in and write there.
 */
const DEPLOYMENT_URL = /^https:\/\/cross-stitch-tracker-[a-z0-9]+-adolwyn\.vercel\.app$/;

// The same address as `PREVIEW_TEST_EMAIL` in src/lib/auth.ts, copied because importing that file
// would load the whole sign-in stack. If the two drift apart, the preview answers "Invalid
// credentials", which reads like a password mismatch: check here first.
export const PREVIEW_TEST_EMAIL = "click-test@preview.invalid";

/** Every chart the run adds starts with this, so a sweep can find what a failed run left behind. */
export const TEST_CHART_PREFIX = "Click-through test";

export function previewUrl(env: NodeJS.ProcessEnv = process.env): string {
  return ownAddress(env.PREVIEW_URL);
}

function ownAddress(address: string | null | undefined): string {
  const raw = address?.trim().replace(/\/+$/, "") ?? "";
  if (!DEPLOYMENT_URL.test(raw)) {
    throw new Error(
      `The test needs a preview deployment's own address (https://cross-stitch-tracker-<id>-adolwyn.vercel.app); got "${raw}". The live site and its aliases are refused.`,
    );
  }
  return raw;
}

/** One deployment of a commit, in the shape GitHub's deployments API gives it. */
export interface DeploymentReport {
  environment: string;
  creator: { login: string } | null;
  created_at: string;
  statuses: { state: string; environment_url?: string | null }[];
}

export type PreviewLookup =
  { state: "ready"; url: string } | { state: "waiting" } | { state: "refused"; reason: string };

/**
 * Picks the preview to test from every deployment GitHub lists for one commit.
 *
 * Vercel leaves `production_environment` false on both kinds, so the environment's name is what
 * tells them apart. GitHub documents no order for the list, so the newest is worked out here.
 */
export function findPreview(reports: DeploymentReport[]): PreviewLookup {
  const fromVercel = reports.filter((report) => report.creator?.login === "vercel[bot]");
  const [newest] = fromVercel
    .filter((report) => report.environment === "Preview")
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

  if (!newest) {
    return fromVercel.some((report) => report.environment === "Production")
      ? {
          state: "refused",
          reason:
            "This commit has a Production deployment and no preview. Start the run on the pull request's branch.",
        }
      : { state: "waiting" };
  }

  const finished = newest.statuses.find((status) => status.state === "success");
  if (finished) return { state: "ready", url: ownAddress(finished.environment_url) };

  return newest.statuses.some((status) => status.state === "failure" || status.state === "error")
    ? {
        state: "refused",
        reason:
          "This commit's preview did not build, so there is nothing to test. Read the Vercel check on the pull request.",
      }
    : { state: "waiting" };
}

export function previewPassword(env: NodeJS.ProcessEnv = process.env): string {
  const password = env.PREVIEW_TEST_PASSWORD ?? "";
  if (password.length === 0) {
    throw new Error("PREVIEW_TEST_PASSWORD is not set, so the test login cannot sign in.");
  }
  return password;
}
