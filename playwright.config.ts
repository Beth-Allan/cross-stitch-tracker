import { defineConfig, devices } from "@playwright/test";
import { previewUrl } from "./e2e/target";

/**
 * The click-through test (item W-6b): one run in WebKit, Safari's engine, against a deployed
 * preview. `.github/workflows/click-through.yml` runs it after each preview deploys.
 *
 * Nothing is kept: no trace, screenshot or video, since any of them could hold the password or
 * Beth's data and this repository's artifacts are public. The reporter prints step titles only.
 */
export default defineConfig({
  testDir: "./e2e",
  outputDir: "./e2e/.results",
  forbidOnly: true,
  // Never retried: a retry would re-run the writes, and a flaky pass hides what the run is for.
  // The one retry it allows is inside sign-in, for the rate limit only.
  retries: 0,
  workers: 1,
  // A cold preview wakes its function and the Neon copy on the first page, which takes a while.
  timeout: 4 * 60_000,
  expect: { timeout: 20_000 },
  reporter: [["./e2e/plain-reporter.ts"]],
  use: {
    ...devices["Desktop Safari"],
    baseURL: previewUrl(),
    trace: "off",
    screenshot: "off",
    video: "off",
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
  },
  projects: [{ name: "webkit", use: { browserName: "webkit" } }],
});
