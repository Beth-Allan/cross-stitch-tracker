/**
 * Where the click-through test may point, and what it signs in with.
 *
 * The workflow runs only on a Preview deployment's status, which is the real lock. This is the
 * second: the password goes to no host but a Vercel deployment's own address. That shape cannot
 * tell a preview from an older Production deployment (both are `cross-stitch-tracker-<id>-adolwyn`),
 * so the third lock is in the login itself: production refuses the test login, so the run can
 * never sign in and write there.
 */
const DEPLOYMENT_URL = /^https:\/\/cross-stitch-tracker-[a-z0-9]+-adolwyn\.vercel\.app$/;

// The same address as `PREVIEW_TEST_EMAIL` in src/lib/auth.ts, copied because importing that file
// would load the whole sign-in stack. If the two drift apart, the preview answers "Invalid
// credentials", which reads like a password mismatch: check here first.
export const PREVIEW_TEST_EMAIL = "click-test@preview.invalid";

/** Every chart the run adds starts with this, so a sweep can find what a failed run left behind. */
export const TEST_CHART_PREFIX = "Click-through test";

export function previewUrl(env: NodeJS.ProcessEnv = process.env): string {
  const raw = env.PREVIEW_URL?.trim().replace(/\/+$/, "") ?? "";
  if (!DEPLOYMENT_URL.test(raw)) {
    throw new Error(
      `PREVIEW_URL must be a preview deployment's own address (https://cross-stitch-tracker-<id>-adolwyn.vercel.app); got "${raw}". The live site and its aliases are refused.`,
    );
  }
  return raw;
}

export function previewPassword(env: NodeJS.ProcessEnv = process.env): string {
  const password = env.PREVIEW_TEST_PASSWORD ?? "";
  if (password.length === 0) {
    throw new Error("PREVIEW_TEST_PASSWORD is not set, so the test login cannot sign in.");
  }
  return password;
}
