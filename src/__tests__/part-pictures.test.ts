import type { DeleteObjectsCommandInput } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { revalidatePath, revalidateTag } from "next/cache";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startStatsDatabase, type StatsDatabase } from "@/__tests__/stats-database";
import { assertFailure, assertSuccess, DMC_LINE, unvalidatedPayload } from "@/__tests__/mocks";

/**
 * A part's picture, written by the real actions through the real shrinking, over a real database
 * and a bucket that keeps what it is given. Every test ends on the same question: does storage hold
 * the pictures the parts name, and nothing else?
 */

let database: StatsDatabase;

const bucket = vi.hoisted(() => ({
  objects: new Map<string, Uint8Array>(),
  uploadsRefused: false,
}));

vi.mock("@aws-sdk/client-s3", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@aws-sdk/client-s3")>();
  return {
    ...actual,
    S3Client: class {
      async send(command: unknown) {
        if (command instanceof actual.GetObjectCommand) {
          const body = bucket.objects.get(command.input.Key!);
          if (!body) throw Object.assign(new Error("gone"), { name: "NoSuchKey" });
          return { Body: [body] };
        }
        if (command instanceof actual.PutObjectCommand) {
          if (bucket.uploadsRefused) throw new Error("refused");
          bucket.objects.set(command.input.Key!, command.input.Body as Uint8Array);
          return {};
        }
        if (command instanceof actual.DeleteObjectsCommand) {
          const { Delete } = command.input as DeleteObjectsCommandInput;
          for (const { Key } of Delete!.Objects!) bucket.objects.delete(Key!);
          return {};
        }
        throw new Error("a command this bucket does not answer");
      }
    },
  };
});
vi.mock("@/lib/auth", () => ({
  auth: vi.fn().mockResolvedValue({ user: { id: "user-1", name: "Test", email: "test@test.com" } }),
}));
vi.mock("@/lib/db", () => ({
  get prisma() {
    return database.prisma;
  },
}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: (query: () => unknown) => query,
}));

const { auth } = await import("@/lib/auth");
const { changePartColours, changePartPicture, finishPart, givePartFiles, removePart, updatePart } =
  await import("@/lib/actions/part-actions");
const { createSession } = await import("@/lib/actions/session-actions");
const { getHeroStats } = await import("@/lib/queries/stats");
const { withPartPicture } = await import("@/lib/actions/storage/part-picture");
const { deleteChart, getChart } = await import("@/lib/actions/chart-actions");

const JANUARY = { name: "January", stitchCount: null, stitchesWide: null, stitchesHigh: null };
const NOT_ITS_PICTURE = "That picture doesn't belong to this part. Choose it again.";

let photo: Buffer;
/** Taken with the phone held upright: stored on its side, with a note saying which way is up. */
let uprightPhonePhoto: Buffer;

beforeAll(async () => {
  database = await startStatsDatabase();
  const wide = { create: { width: 1600, height: 800, channels: 3, background: "teal" } } as const;
  photo = await sharp(wide).jpeg().toBuffer();
  uprightPhonePhoto = await sharp(wide).withMetadata({ orientation: 6 }).jpeg().toBuffer();
}, 60_000);

beforeEach(async () => {
  vi.clearAllMocks();
  await database.reset();
  bucket.objects.clear();
  bucket.uploadsRefused = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("R2_ACCOUNT_ID", "account-1");
  vi.stubEnv("R2_ACCESS_KEY_ID", "key");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "secret");
  vi.stubEnv("R2_BUCKET_NAME", "real-bucket");
  vi.stubEnv("R2_SCRATCH_BUCKET_NAME", "");
});

afterAll(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await database?.close();
}, 60_000);

async function projectWith(names: string[], userId = "user-1") {
  const chart = await database.prisma.chart.create({
    data: {
      name: "Sampler",
      project: {
        create: {
          userId,
          parts: { create: names.map((name, sortOrder) => ({ name, sortOrder })) },
        },
      },
    },
    include: { project: { include: { parts: true } } },
  });
  const project = chart.project!;
  return {
    chartId: chart.id,
    projectId: project.id,
    part: Object.fromEntries(project.parts.map(({ name, id }) => [name, id])),
  };
}

/** What the browser does first: the picture as it came off her device, filed under the part. */
function upload(partId: string, name: string, picture: Uint8Array = photo) {
  const key = `parts/${partId}/${name}`;
  bucket.objects.set(key, picture);
  return key;
}

const partRow = (id: string) => database.prisma.projectPart.findUniqueOrThrow({ where: { id } });

/** Every key the parts name, which is every key storage should hold. */
async function namedKeys() {
  const parts = await database.prisma.projectPart.findMany();
  return parts
    .flatMap(({ pictureKey, thumbnailKey }) => [pictureKey, thumbnailKey])
    .filter((key) => key !== null)
    .sort();
}
const storedKeys = () => [...bucket.objects.keys()].sort();

/** A project whose January has a picture already. */
async function withPicture(names = ["January"]) {
  const project = await projectWith(names);
  const pictureKey = upload(project.part.January, "designer.jpg");
  assertSuccess(await changePartPicture(project.projectId, project.part.January, { pictureKey }));
  return { ...project, before: await partRow(project.part.January) };
}

/**
 * Black on the project, counted for each part given. On 11-count over 2, 6 strands and 9% waste a
 * skein covers 229.6 stitches, so 680 are 3 skeins and 260 are 2.
 */
async function blackOn(projectId: string, counts: Record<string, number>) {
  const { prisma } = database;
  const brand = await prisma.supplyBrand.create({ data: { name: "DMC", supplyType: "THREAD" } });
  const line = await prisma.threadLine.create({ data: { brandId: brand.id, ...DMC_LINE } });
  const thread = await prisma.thread.create({
    data: { brandId: brand.id, lineId: line.id, colorCode: "310", colorName: "Black" },
  });
  await prisma.project.update({
    where: { id: projectId },
    data: { plannedFabricCount: 11, overCount: 2, strandCount: 6, wastePercent: 9 },
  });
  const { id: colourId } = await prisma.projectThread.create({
    data: { projectId, threadId: thread.id },
  });
  await prisma.projectPartThread.createMany({
    data: Object.keys(counts).map((partId) => ({ projectId, partId, projectThreadId: colourId })),
  });
  for (const [partId, stitchCount] of Object.entries(counts)) {
    assertSuccess(
      await changePartColours(projectId, partId, { stitches: [{ colourId, stitchCount }] }),
    );
  }
  return colourId;
}

describe("a part's picture", () => {
  it("is added shrunk, with a small copy, and the upload itself goes", async () => {
    const { chartId, projectId, part } = await projectWith(["January", "February"]);

    const pictureKey = upload(part.January, "raw.jpg");
    assertSuccess(await changePartPicture(projectId, part.January, { pictureKey }));

    const shown = (await getChart(chartId))!.project!.parts.map((p) => p.pictureKey);
    expect(shown).toEqual([expect.stringMatching(`^parts/${part.January}/opt-.+webp$`), null]);
    expect(await sharp(bucket.objects.get(shown[0]!)).metadata()).toMatchObject({
      format: "webp",
      width: 1200,
      height: 600,
    });
    expect(await namedKeys()).toHaveLength(2);
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("reaches the chart's page with its small copy", async () => {
    const { chartId } = await withPicture(["January", "February"]);

    const parts = (await getChart(chartId))!.project!.parts;
    const [small, none] = parts.map((p) => p.thumbnailKey);
    expect(none).toBeNull();
    expect(await sharp(bucket.objects.get(small!)).metadata()).toMatchObject({
      format: "webp",
      width: 400,
      height: 400,
    });
  });

  it("stands the right way up when the phone was held upright", async () => {
    const { projectId, part } = await projectWith(["January"]);

    const pictureKey = upload(part.January, "phone.jpg", uprightPhonePhoto);
    assertSuccess(await changePartPicture(projectId, part.January, { pictureKey }));

    const saved = bucket.objects.get((await partRow(part.January)).pictureKey!);
    expect(await sharp(saved).metadata()).toMatchObject({ width: 800, height: 1600 });
  });

  it("is replaced, and the old one leaves storage", async () => {
    const { projectId, part, before } = await withPicture();

    const pictureKey = upload(part.January, "finished.jpg");
    assertSuccess(await changePartPicture(projectId, part.January, { pictureKey }));

    expect((await partRow(part.January)).pictureKey).not.toBe(before.pictureKey);
    expect(await namedKeys()).toHaveLength(2);
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("leaves one picture and nothing else when two are saved at the same moment", async () => {
    const { projectId, part } = await withPicture();

    const results = await Promise.all(
      ["one.jpg", "two.jpg"].map((name) =>
        changePartPicture(projectId, part.January, { pictureKey: upload(part.January, name) }),
      ),
    );

    results.forEach(assertSuccess);
    expect(await namedKeys()).toHaveLength(2);
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("is taken off by an edit, and leaves storage", async () => {
    const { projectId, part } = await withPicture();

    assertSuccess(await updatePart(projectId, part.January, { ...JANUARY, pictureKey: null }));

    expect(await partRow(part.January)).toMatchObject({ pictureKey: null, thumbnailKey: null });
    expect(storedKeys()).toEqual([]);
  });

  it("is replaced by an edit, and left alone by one that says nothing of it", async () => {
    const { projectId, part, before } = await withPicture();

    assertSuccess(await updatePart(projectId, part.January, JANUARY));
    expect((await partRow(part.January)).pictureKey).toBe(before.pictureKey);

    const pictureKey = upload(part.January, "new.jpg");
    assertSuccess(await updatePart(projectId, part.January, { ...JANUARY, pictureKey }));
    expect((await partRow(part.January)).pictureKey).not.toBe(before.pictureKey);
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("gives way to her finished photo when the part is finished with one", async () => {
    const { projectId, part, before } = await withPicture();

    const pictureKey = upload(part.January, "finished.jpg");
    assertSuccess(
      await finishPart(projectId, part.January, { finishDate: "2026-01-28", pictureKey }),
    );

    const after = await partRow(part.January);
    expect(after.finishedAt).not.toBeNull();
    expect(after.pictureKey).not.toBe(before.pictureKey);
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("stays when the part is finished without a photo", async () => {
    const { projectId, part, before } = await withPicture();

    assertSuccess(await finishPart(projectId, part.January, { finishDate: null }));

    expect((await partRow(part.January)).pictureKey).toBe(before.pictureKey);
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("goes with its part, and the other parts keep theirs", async () => {
    const { projectId, part } = await withPicture(["January", "February"]);
    const pictureKey = upload(part.February, "feb.jpg");
    assertSuccess(await changePartPicture(projectId, part.February, { pictureKey }));

    assertSuccess(await removePart(projectId, part.January));

    expect(await namedKeys()).toHaveLength(2);
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("goes with a finished part, whose stitches and file stay while its top-up and skeins go", async () => {
    const { prisma } = database;
    const { chartId, projectId, part } = await withPicture(["January", "February"]);
    const january = part.January;

    assertSuccess(await updatePart(projectId, january, { ...JANUARY, stitchCount: 1000 }));
    assertSuccess(
      await createSession({
        projectId,
        date: "2026-01-20",
        stitchCount: 850,
        parts: [{ partId: january, stitches: 850 }],
      }),
    );
    assertSuccess(await finishPart(projectId, january, { finishDate: "2026-01-28" }));

    const file = await prisma.chartFile.create({
      data: {
        chartId,
        url: "files/x/jan.pdf",
        filename: "jan.pdf",
        mimeType: "application/pdf",
        fileSize: 5000,
      },
    });
    assertSuccess(await givePartFiles(projectId, january, { fileIds: [file.id] }));

    const black = await blackOn(projectId, { [january]: 420, [part.February]: 260 });

    const figures = async () => {
      const { stitchesCompleted } = await prisma.project.findUniqueOrThrow({
        where: { id: projectId },
      });
      const { quantityRequired } = await prisma.projectThread.findUniqueOrThrow({
        where: { id: black },
      });
      const { untrackedStitches, partsFinished } = await getHeroStats("user-1");
      const files = (await getChart(chartId))!.files.map(({ filename, partId }) => [
        filename,
        partId,
      ]);
      return { stitchesCompleted, quantityRequired, untrackedStitches, partsFinished, files };
    };
    expect(await figures()).toEqual({
      stitchesCompleted: 1000,
      quantityRequired: 3,
      untrackedStitches: 150,
      partsFinished: 1,
      files: [["jan.pdf", january]],
    });
    expect(storedKeys()).toHaveLength(2);

    assertSuccess(await removePart(projectId, january));

    expect(await figures()).toEqual({
      stitchesCompleted: 850,
      quantityRequired: 2,
      untrackedStitches: 0,
      partsFinished: 0,
      files: [["jan.pdf", null]],
    });
    expect(storedKeys()).toEqual([]);
  });

  it("goes with its chart, and another chart's stays", async () => {
    const { chartId } = await withPicture();
    await withPicture();

    assertSuccess(await deleteChart(chartId));

    expect(await namedKeys()).toHaveLength(2);
    expect(storedKeys()).toEqual(await namedKeys());
  });
});

describe("cache invalidation", () => {
  it("changePartPicture calls revalidateTag('stats') and refreshes the page", async () => {
    const { chartId } = await withPicture();
    expect(revalidatePath).toHaveBeenCalledWith(`/charts/${chartId}`);
    expect(revalidateTag).toHaveBeenCalledWith("stats", { expire: 0 });
  });

  it("changePartPicture leaves both alone when it is refused", async () => {
    const { projectId, part } = await projectWith(["January"]);
    assertFailure(
      await changePartPicture(projectId, part.January, { pictureKey: "parts/other/a.jpg" }),
    );
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

describe("a picture that cannot be saved", () => {
  it("refuses another project's picture, a cover, and the part's own saved one", async () => {
    const mine = await withPicture();
    const other = await withPicture();
    const fresh = upload(other.part.January, "fresh.jpg");
    bucket.objects.set("covers/unsaved/cover.jpg", photo);
    const stored = storedKeys();

    const keys = [
      fresh,
      other.before.pictureKey!,
      mine.before.pictureKey!,
      mine.before.thumbnailKey!,
    ];
    for (const pictureKey of keys) {
      const result = await changePartPicture(mine.projectId, mine.part.January, { pictureKey });
      assertFailure(result);
      expect(result.error).toBe(NOT_ITS_PICTURE);
    }
    assertFailure(
      await changePartPicture(mine.projectId, mine.part.January, {
        pictureKey: "covers/unsaved/cover.jpg",
      }),
    );
    assertFailure(
      await updatePart(mine.projectId, mine.part.January, { ...JANUARY, pictureKey: fresh }),
    );
    assertFailure(
      await finishPart(mine.projectId, mine.part.January, { finishDate: null, pictureKey: fresh }),
    );

    expect(await partRow(mine.part.January)).toMatchObject({
      pictureKey: mine.before.pictureKey,
      finishedAt: null,
    });
    expect(storedKeys()).toEqual(stored);
  });

  it("refuses another project's part, and someone else's", async () => {
    const mine = await projectWith(["January"]);
    const other = await projectWith(["X"]);
    const theirs = await projectWith(["Y"], "user-2");

    const crossed = await changePartPicture(mine.projectId, other.part.X, {
      pictureKey: upload(other.part.X, "a.jpg"),
    });
    const stolen = await changePartPicture(theirs.projectId, theirs.part.Y, {
      pictureKey: upload(theirs.part.Y, "b.jpg"),
    });

    assertFailure(crossed);
    expect(crossed.error).toBe("Part not found");
    assertFailure(stolen);
    expect(stolen.error).toBe("Part not found");
    expect(await namedKeys()).toEqual([]);
    expect(storedKeys()).toHaveLength(2);
  });

  it("refuses when signed out", async () => {
    const { projectId, part } = await projectWith(["January"]);
    const pictureKey = upload(part.January, "a.jpg");
    vi.mocked(auth).mockResolvedValueOnce(unvalidatedPayload(null));

    await expect(changePartPicture(projectId, part.January, { pictureKey })).rejects.toThrow(
      "Unauthorized",
    );
    expect(await namedKeys()).toEqual([]);
  });

  it("refuses a request that names no picture", async () => {
    const { projectId, part } = await withPicture();
    assertFailure(await changePartPicture(projectId, part.January, unvalidatedPayload({})));
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("does not finish the part when its photo is no picture, and keeps the one it had", async () => {
    const { projectId, part, before } = await withPicture();

    const pictureKey = upload(part.January, "notes.jpg", Buffer.from("not a picture"));
    const result = await finishPart(projectId, part.January, { finishDate: null, pictureKey });

    assertFailure(result);
    expect(result.error).toBe("That file is not a PNG, JPEG or WebP image");
    expect(await partRow(part.January)).toMatchObject({
      pictureKey: before.pictureKey,
      finishedAt: null,
    });
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("keeps the old picture and leaves nothing behind when storage refuses the copies", async () => {
    const { projectId, part, before } = await withPicture();
    const pictureKey = upload(part.January, "new.jpg");
    bucket.uploadsRefused = true;

    const result = await changePartPicture(projectId, part.January, { pictureKey });

    assertFailure(result);
    expect(result.error).toBe("The picture couldn't be saved. Please try again.");
    expect((await partRow(part.January)).pictureKey).toBe(before.pictureKey);
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("keeps the new picture when the answer is lost after the database has saved it", async () => {
    const { part, before } = await withPicture();

    const write = withPartPicture(
      part.January,
      upload(part.January, "new.jpg"),
      async (setPicture) => {
        await database.prisma.$transaction(setPicture as never);
        throw new Error("connection dropped");
      },
    );

    await expect(write).rejects.toThrow("connection dropped");
    expect((await partRow(part.January)).pictureKey).not.toBe(before.pictureKey);
    expect(await namedKeys()).toHaveLength(2);
    expect(storedKeys()).toEqual(await namedKeys());
  });

  it("keeps the old picture and leaves nothing behind when the rest of the edit is refused", async () => {
    const { projectId, part, before } = await withPicture();

    assertFailure(
      await updatePart(projectId, part.January, {
        ...JANUARY,
        fileIds: ["gone"],
        pictureKey: upload(part.January, "new.jpg"),
      }),
    );

    expect((await partRow(part.January)).pictureKey).toBe(before.pictureKey);
    expect(storedKeys()).toEqual(await namedKeys());
  });
});
