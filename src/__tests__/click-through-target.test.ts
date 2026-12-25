import { describe, expect, it } from "vitest";
import { type DeploymentReport, findPreview, previewUrl } from "../../e2e/target";

const PREVIEW = "https://cross-stitch-tracker-8khmu42og-adolwyn.vercel.app";
const REDEPLOYED = "https://cross-stitch-tracker-4utrm8s6w-adolwyn.vercel.app";

function report(overrides: Partial<DeploymentReport> = {}): DeploymentReport {
  return {
    environment: "Preview",
    creator: { login: "vercel[bot]" },
    created_at: "2026-12-24T23:50:14Z",
    statuses: [{ state: "success", environment_url: PREVIEW }],
    ...overrides,
  };
}

function envWith(url?: string): NodeJS.ProcessEnv {
  return { NODE_ENV: "test", PREVIEW_URL: url };
}

describe("previewUrl", () => {
  it("accepts a deployment's own address, with or without a trailing slash", () => {
    expect(previewUrl(envWith(PREVIEW))).toBe(PREVIEW);
    expect(previewUrl(envWith(`${PREVIEW}/`))).toBe(PREVIEW);
  });

  it.each([
    ["the live site", "https://cross-stitch-tracker-adolwyn.vercel.app"],
    ["another project", "https://horse-db-8khmu42og-adolwyn.vercel.app"],
    ["another owner", "https://cross-stitch-tracker-8khmu42og-someone.vercel.app"],
    ["a host that only starts like one", `${PREVIEW}.example.com`],
    ["a login hidden before another host", `${PREVIEW}@example.com`],
    ["another host that carries the address after it", `https://example.com/?next=${PREVIEW}`],
    ["an unencrypted address", PREVIEW.replace("https", "http")],
    ["a second line after the address", `${PREVIEW}\nurl=https://example.com`],
    ["an empty address", ""],
    ["no address at all", undefined],
  ])("refuses %s", (_name, url) => {
    expect(() => previewUrl(envWith(url))).toThrow(/preview deployment's own address/);
  });
});

describe("findPreview", () => {
  it("gives the address of the commit's finished preview", () => {
    expect(findPreview([report()])).toEqual({ state: "ready", url: PREVIEW });
  });

  it("waits while Vercel has reported nothing for the commit", () => {
    expect(findPreview([])).toEqual({ state: "waiting" });
  });

  it("waits while the preview is still building", () => {
    const building = report({ statuses: [{ state: "in_progress", environment_url: PREVIEW }] });
    expect(findPreview([building])).toEqual({ state: "waiting" });
    expect(findPreview([report({ statuses: [] })])).toEqual({ state: "waiting" });
  });

  it.each(["failure", "error"])("refuses a preview whose build ended in %s", (state) => {
    const failed = report({ statuses: [{ state, environment_url: PREVIEW }] });
    expect(findPreview([failed])).toEqual({
      state: "refused",
      reason: expect.stringMatching(/did not build/),
    });
  });

  it("refuses a commit that only has a Production deployment", () => {
    expect(findPreview([report({ environment: "Production" })])).toEqual({
      state: "refused",
      reason: expect.stringMatching(/Production/),
    });
  });

  it("takes the preview when the same commit also has a newer Production deployment", () => {
    const production = report({
      environment: "Production",
      created_at: "2026-12-25T08:00:00Z",
      statuses: [{ state: "success", environment_url: REDEPLOYED }],
    });
    expect(findPreview([production, report()])).toEqual({ state: "ready", url: PREVIEW });
  });

  it("takes the newest preview of the commit, whatever order GitHub lists them in", () => {
    const newer = report({
      created_at: "2026-12-25T08:00:00Z",
      statuses: [{ state: "success", environment_url: REDEPLOYED }],
    });
    expect(findPreview([report(), newer])).toEqual({ state: "ready", url: REDEPLOYED });
    expect(findPreview([newer, report()])).toEqual({ state: "ready", url: REDEPLOYED });
  });

  it("ignores a deployment that Vercel did not report", () => {
    expect(findPreview([report({ creator: { login: "someone" } })])).toEqual({ state: "waiting" });
    expect(findPreview([report({ creator: null })])).toEqual({ state: "waiting" });
  });

  it("throws on a finished preview whose address is not this project's", () => {
    const elsewhere = report({
      statuses: [{ state: "success", environment_url: "https://example.com" }],
    });
    expect(() => findPreview([elsewhere])).toThrow(/preview deployment's own address/);
  });
});
