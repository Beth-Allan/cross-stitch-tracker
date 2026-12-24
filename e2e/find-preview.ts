/**
 * Finds the finished preview of the commit the click-through run was started on, and hands its
 * address to the workflow's next step. Which deployment counts is decided in `target.ts`, where it
 * is tested; this file is I/O. It runs without the test password.
 */
import { appendFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { type DeploymentReport, findPreview } from "./target";

// Vercel tells GitHub about a preview only once its build ends, and the run may be started straight
// after a push, so it waits. A preview takes a few minutes; the rest is room for Vercel's queue.
const WAIT_LIMIT_MS = 10 * 60_000;
const POLL_EVERY_MS = 15_000;

function setting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set: this script runs inside the workflow.`);
  return value;
}

async function github<T>(path: string): Promise<T> {
  const response = await fetch(
    `${setting("GITHUB_API_URL")}/repos/${setting("GITHUB_REPOSITORY")}${path}`,
    {
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${setting("GITHUB_TOKEN")}`,
      },
    },
  );
  if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}.`);
  return (await response.json()) as T;
}

async function deploymentsOf(commit: string): Promise<DeploymentReport[]> {
  const deployments = await github<(Omit<DeploymentReport, "statuses"> & { id: number })[]>(
    `/deployments?sha=${commit}&per_page=100`,
  );
  return Promise.all(
    deployments.map(async (deployment) => ({
      ...deployment,
      statuses: await github<DeploymentReport["statuses"]>(
        `/deployments/${deployment.id}/statuses?per_page=100`,
      ),
    })),
  );
}

async function main(): Promise<void> {
  const commit = setting("GITHUB_SHA");
  const output = setting("GITHUB_OUTPUT");
  const deadline = Date.now() + WAIT_LIMIT_MS;

  for (;;) {
    const lookup = findPreview(await deploymentsOf(commit));
    if (lookup.state === "refused") throw new Error(lookup.reason);
    if (lookup.state === "ready") {
      console.log(`[click-through] ✓ testing ${lookup.url}, the preview of ${commit}`);
      appendFileSync(output, `url=${lookup.url}\n`);
      return;
    }
    if (Date.now() >= deadline) {
      throw new Error(
        `Vercel reported no finished preview of ${commit} within ${WAIT_LIMIT_MS / 60_000} minutes. Read the Vercel check on the pull request, then start the run again.`,
      );
    }
    await sleep(POLL_EVERY_MS);
  }
}

main().catch((error: unknown) => {
  console.error(`[click-through] ✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
