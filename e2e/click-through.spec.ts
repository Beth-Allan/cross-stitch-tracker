import { expect, test, type Page } from "@playwright/test";
import { PREVIEW_TEST_EMAIL, TEST_CHART_PREFIX, previewPassword, previewUrl } from "./target";

// A 1×1 PNG: the smallest file the working-copy picker accepts as itself (CHF-001).
const WORKING_COPY = {
  name: "click-through.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};

// Each sweep deletes at most this many leftovers, so a gallery that never drops a deleted chart
// fails the run instead of looping until the timeout.
const SWEEP_LIMIT = 10;

const chartName = `${TEST_CHART_PREFIX} ${new Date().toISOString()}`;

// Vercel's toolbar sits over the bottom of every preview, where the chart form's save bar is.
// Its documented switch for automated tests is this header ("presence of the header itself"
// turns it off). Sent to the preview alone: added to every request it would also reach the
// storage buckets, where an unexpected header can fail a browser upload's CORS check.
test.beforeEach(async ({ page }) => {
  const origin = previewUrl();
  await page.route(
    (url) => url.origin === origin,
    (route) =>
      route.continue({ headers: { ...route.request().headers(), "x-vercel-skip-toolbar": "1" } }),
  );
});

test("a signed-in visit to the preview, in WebKit", async ({ page }) => {
  await test.step("Sign in with the preview-only test login", () => signIn(page));

  await test.step("Clear any test chart an earlier run left behind", () => sweep(page));

  await test.step("Open the gallery and an existing chart", async () => {
    await openGallery(page, "");
    const existing = page
      .getByRole("main")
      .locator('a[href^="/charts/"]:not([href="/charts/new"]):not([aria-hidden="true"])');
    if ((await existing.count()) === 0) {
      throw new Error("The gallery shows no charts, so the preview's copy of the data is empty.");
    }
    await existing.first().click();
    await expect(page).toHaveURL(/\/charts\/[^/]+$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Working Copies", { exact: true })).toBeVisible();
    await expectNoErrorScreen(page);
  });

  await test.step("Open the stats page", async () => {
    await open(page, "/stats");
    await expect(page.getByRole("tablist")).toBeVisible();
    await expectNoErrorScreen(page);
  });

  await test.step("Add a chart with a working-copy file", async () => {
    await open(page, "/charts/new");
    // The form is drawn before its script runs. A name typed in that gap stays on screen, but
    // the script takes it as already seen, so typing the same name again changes nothing and
    // Create stays disabled (a known app wart, in the maintenance ledger). Clearing the box first is a change
    // it does see, so: clear, type, until Create comes alive.
    const create = page.getByRole("button", { name: "Create", exact: true });
    const nameBox = page.locator("#chart-name");
    try {
      await expect(async () => {
        await nameBox.fill("");
        await nameBox.fill(chartName);
        await expect(create).toBeEnabled({ timeout: 2_000 });
      }).toPass({ timeout: 30_000 });
    } catch {
      const held = (await nameBox.inputValue()).length;
      const hint = await page
        .getByRole("toolbar", { name: "Form actions" })
        .locator("p")
        .textContent();
      throw new Error(
        `Create stayed disabled after typing the name: the name box holds ${held} of ${chartName.length} characters, and the save bar says ${appWords(hint ?? "")}.`,
      );
    }
    // The form needs a size before it saves; any whole number will do for a test chart.
    await page.locator("#stitch-count").fill("1000");
    await page.getByLabel("Upload working copy files").setInputFiles(WORKING_COPY);
    await expect(page.getByText(WORKING_COPY.name, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Uploading..." })).toHaveCount(0);
    if (await page.getByText("Upload failed. Please try again.").isVisible()) {
      throw new Error("The file did not reach the scratch bucket (the upload was refused).");
    }
    await create.click();
    try {
      await expect(page).toHaveURL(/\/charts$/, { timeout: 60_000 });
    } catch {
      // The form's own words for a refusal: an alert under the form, or a toast.
      const said = await page.locator('form [role="alert"], [data-sonner-toast]').allTextContents();
      throw new Error(
        `Create did not return to the gallery within a minute; the form said: ${said.length > 0 ? said.map(appWords).join(", ") : "nothing"}.`,
      );
    }
  });

  await test.step("Find the new chart and see its file on its page", async () => {
    await openGallery(page, chartName);
    await page.getByRole("link", { name: chartName, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: chartName })).toBeVisible();
    await expect(page.getByText(WORKING_COPY.name, { exact: true })).toBeVisible();
  });

  await test.step("Delete the new chart through the app", async () => {
    await deleteOpenChart(page);
    await openGallery(page, chartName);
    await expect(page.getByRole("link", { name: chartName, exact: true })).toHaveCount(0);
  });
});

// Runs after a failure too, so a chart the run added never stays in the preview copy. A failure
// here fails the run, which is the point: a leftover should be seen, not discovered.
test.afterEach(async ({ page }) => {
  await test.step("Clean up: no test chart left behind", () => sweep(page));
});

async function signIn(page: Page): Promise<void> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    await open(page, "/login");
    await page.getByLabel("Email").fill(PREVIEW_TEST_EMAIL);
    await page.getByLabel("Password").fill(previewPassword());
    await page.getByRole("button", { name: "Sign in" }).click();

    // The form's own alert, not Next's route announcer, which also carries role="alert".
    const alert = page.locator('form [role="alert"]');
    const outcome = await Promise.race([
      page
        .waitForURL((url) => url.pathname !== "/login", { timeout: 60_000 })
        .then(() => "signed-in" as const),
      alert.waitFor({ timeout: 60_000 }).then(() => "refused" as const),
    ]).catch(() => "no-answer" as const);

    if (outcome === "signed-in") return;
    if (outcome === "no-answer") {
      throw new Error(
        "The sign-in form gave no answer within a minute: the preview is not responding.",
      );
    }

    const message = (await alert.textContent()) ?? "";
    const wait = message.match(/Too many attempts\. Try again in (\d+) seconds/);
    if (wait && attempt === 1) {
      const seconds = Number(wait[1]) + 2;
      test.info().annotations.push({
        type: "throttled",
        description: `The first sign-in was held off by the rate limit (it counts sign-ins to the test address from this runner's network address). Waited ${seconds} seconds and tried once more.`,
      });
      await page.waitForTimeout(seconds * 1000);
      continue;
    }
    if (wait) {
      throw new Error(
        "Sign-in was held off by the rate limit twice. This is not a broken preview: something sharing this runner's network address is spending the test address's attempts. Re-run the check.",
      );
    }
    // The form checks the limit before signing in and the login enforces it after, so another
    // sign-in from the same network address, spending the last attempt in between, turns a
    // throttled sign-in into this same message.
    if (message.includes("Invalid credentials")) {
      throw new Error(
        "The preview refused the test login: most likely the GitHub secret PREVIEW_TEST_PASSWORD and the hash in Vercel's Preview variables do not match, or the hash is missing; rarely, another sign-in from this runner's network address spent the last attempt at the same moment. Re-run once before changing anything.",
      );
    }
    if (message.includes("a server setting is wrong")) {
      throw new Error("The preview's sign-in is broken: it reports a server setting is wrong.");
    }
    throw new Error(
      "The sign-in form refused the test login with a message the test does not know.",
    );
  }
}

/**
 * A form message as the log may carry it. The form's own messages are the app's fixed words
 * ("Enter a stitch count…"), but one could quote a record, and the log is public: anything in
 * quotation marks is dropped, and the rest is cut short.
 */
function appWords(text: string): string {
  const unquoted = text.replace(/["“'‘][^"”'’]*["”'’]/g, "[…]").trim();
  return `"${unquoted.length > 120 ? `${unquoted.slice(0, 120)}…` : unquoted}"`;
}

async function open(page: Page, path: string): Promise<void> {
  const response = await page.goto(path);
  const status = response?.status() ?? 0;
  if (status >= 400) {
    throw new Error(`The preview answered ${status} for ${path}.`);
  }
}

async function expectNoErrorScreen(page: Page): Promise<void> {
  await expect(page.getByText("Something went wrong", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/temporarily unavailable/)).toHaveCount(0);
}

// The gallery keeps its search in the address and lists every chart with no paging, so a fresh
// load of the filtered address is the whole answer, once its count line ("12 projects", "0 of 12
// projects") shows the cards are drawn: they arrive after the page itself has loaded.
async function openGallery(page: Page, query: string): Promise<void> {
  await open(page, query ? `/charts?search=${encodeURIComponent(query)}` : "/charts");
  await expect(page.getByText(/^\d+ (of \d+ )?projects$/)).toBeVisible();
  await expect(page.getByLabel("Search projects")).toHaveValue(query);
}

async function deleteOpenChart(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Project actions" }).click();
  await page.getByRole("menuitem", { name: "Delete Project" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete Project" }).click();
  await expect(page).toHaveURL(/\/charts$/);
}

async function sweep(page: Page): Promise<void> {
  // A run that failed before signing in has nothing to clean and no session to clean it with.
  if (new URL(page.url()).pathname === "/login" || page.url() === "about:blank") return;

  for (let deleted = 0; ; deleted++) {
    await openGallery(page, TEST_CHART_PREFIX);
    const leftover = page.getByRole("link", { name: new RegExp(`^${TEST_CHART_PREFIX}`) });
    if ((await leftover.count()) === 0) {
      if (deleted > 0) {
        test.info().annotations.push({
          type: "swept",
          description: `Deleted ${deleted} test chart${deleted === 1 ? "" : "s"} left behind.`,
        });
      }
      return;
    }
    if (deleted === SWEEP_LIMIT) {
      throw new Error(`Test charts are still listed after ${SWEEP_LIMIT} deletes.`);
    }
    await leftover.first().click();
    await expect(page).toHaveURL(/\/charts\/[^/]+$/);
    await deleteOpenChart(page);
  }
}
