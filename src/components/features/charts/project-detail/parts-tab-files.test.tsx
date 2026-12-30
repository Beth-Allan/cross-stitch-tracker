import { startTransition, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { createMockChartFile, createMockPart } from "@/__tests__/mocks";
import { addPart, giveFilesToParts, givePartFiles, updatePart } from "@/lib/actions/part-actions";
import { addChartFile, getChartFileDownloadUrl } from "@/lib/actions/storage/chart-file-actions";
import { getPresignedUploadUrl } from "@/lib/actions/storage/upload-actions";
import { toast } from "sonner";
import type { ChartFileData } from "@/types/chart";
import { PartsTab } from "./parts-tab";

vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({
  addPart: vi.fn(),
  changePartColours: vi.fn(),
  giveFilesToParts: vi.fn(),
  givePartFiles: vi.fn(),
  removePart: vi.fn(),
  updatePart: vi.fn(),
}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({
  addChartFile: vi.fn(),
  getChartFileDownloadUrl: vi.fn(),
}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({ getPresignedUploadUrl: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const JANUARY = createMockPart({ id: "p1", name: "January" });
const FEBRUARY = createMockPart({ id: "p2", name: "February" });
const JAN_PDF = createMockChartFile({
  id: "f1",
  filename: "jan.pdf",
  partId: "p1",
  createdAt: new Date("2026-12-01T10:00:00Z"),
});
const JAN_SAGA = createMockChartFile({
  id: "f2",
  filename: "jan.saga",
  mimeType: "application/octet-stream",
  partId: "p1",
  createdAt: new Date("2026-12-02T10:00:00Z"),
});
const KEY = createMockChartFile({ id: "f3", filename: "key.pdf", partId: null });

const mockFetch = vi.fn();
const NO_SIZE = { stitchCount: null, stitchesWide: null, stitchesHigh: null };

function renderTab(files: ChartFileData[]) {
  const tab = (now: ChartFileData[]) => (
    <PartsTab
      projectId="proj-1"
      chartId="chart-1"
      parts={[JANUARY, FEBRUARY]}
      files={now}
      colours={[]}
      imageUrls={{}}
      disagreement={null}
      partsExpected={null}
      justAdded={0}
      chart={{ stitchCount: 10000, stitchesWide: 200, stitchesHigh: 150, isFormalKit: false }}
      threads={[]}
      onAddParts={vi.fn()}
      onFinished={vi.fn()}
    />
  );
  const { rerender, unmount } = render(tab(files));
  return { unmount, refresh: (now: ChartFileData[]) => rerender(tab(now)) };
}

/** A fetch that answers only when told to, so a test can look at what happens meanwhile. */
function heldUpload() {
  let answer!: (response: { ok: boolean }) => void;
  mockFetch.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  return { answer: (ok: boolean) => act(async () => answer({ ok })) };
}

const row = (name: string) => screen.getByRole("button", { name: new RegExp(`^\\d+\\s*${name}`) });
const panelOf = (name: string) =>
  within(document.getElementById(row(name).getAttribute("aria-controls")!)!);
const pdf = (name: string) => new File(["%PDF"], name, { type: "application/pdf" });
const pick = (label: string, ...files: File[]) =>
  fireEvent.change(screen.getByLabelText(label), { target: { files } });

async function edit(name: string) {
  await userEvent.click(row(name));
  await userEvent.click(panelOf(name).getByRole("button", { name: "Edit" }));
}
/** After a refusal the message shows a moment before the button stops reading "Saving...". */
const save = async () => userEvent.click(await screen.findByRole("button", { name: "Save" }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", mockFetch);
  mockFetch.mockResolvedValue({ ok: true });
  vi.mocked(getPresignedUploadUrl).mockResolvedValue({
    success: true,
    url: "https://r2.example.com/presigned",
    key: "files/chart-1/abc.pdf",
  });
  vi.mocked(addChartFile).mockImplementation(async ({ filename }) => ({
    success: true,
    file: {
      ...createMockChartFile({ id: `new-${filename}`, filename }),
      chartId: "chart-1",
    },
  }));
  vi.mocked(getChartFileDownloadUrl).mockResolvedValue({
    success: true,
    url: "https://r2.example.com/jan.pdf",
    filename: "jan.pdf",
    mimeType: "application/pdf",
  });
  vi.mocked(giveFilesToParts).mockResolvedValue({ success: true });
  vi.mocked(givePartFiles).mockResolvedValue({ success: true });
  vi.mocked(updatePart).mockResolvedValue({ success: true });
  vi.mocked(addPart).mockResolvedValue({ success: true });
});

describe("a part's file on its row", () => {
  it("opens the first one she added with one tap, and leaves the row folded", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    renderTab([JAN_SAGA, JAN_PDF, KEY]);

    await userEvent.click(screen.getByRole("button", { name: "Open January's pattern" }));

    expect(getChartFileDownloadUrl).toHaveBeenCalledWith("f1");
    await waitFor(() =>
      expect(open).toHaveBeenCalledWith("https://r2.example.com/jan.pdf", "_blank"),
    );
    expect(row("January")).toHaveAttribute("aria-expanded", "false");
    open.mockRestore();
  });

  it("offers to add one where there is none, and gives what she picks to that part", async () => {
    renderTab([JAN_PDF]);
    expect(screen.queryByRole("button", { name: "Open February's pattern" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add file to January" })).toBeNull();
    expect(screen.getByRole("button", { name: "Add file to February" })).toBeInTheDocument();

    pick("Upload files for February", pdf("feb.pdf"), pdf("feb-key.pdf"));

    await waitFor(() =>
      expect(givePartFiles).toHaveBeenCalledWith("proj-1", "p2", {
        fileIds: ["new-feb.pdf", "new-feb-key.pdf"],
      }),
    );
  });

  it("uploads none when she picks more than one save can take", async () => {
    renderTab([]);
    pick("Upload files for February", ...Array.from({ length: 101 }, (_, i) => pdf(`${i}.pdf`)));

    expect(toast.error).toHaveBeenCalledWith("You can add up to 100 files at a time");
    expect(getPresignedUploadUrl).not.toHaveBeenCalled();
  });

  it("is put away while she is picking parts to finish", async () => {
    renderTab([JAN_PDF]);
    await userEvent.click(screen.getByRole("button", { name: "Select" }));

    expect(screen.queryByRole("button", { name: "Open January's pattern" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add file to February" })).toBeNull();
  });

  it.each([
    [
      "refused",
      () => vi.mocked(givePartFiles).mockResolvedValue({ success: false, error: "Part not found" }),
      "Part not found. feb.pdf is saved in Working Copies on the Overview, but it isn't February's yet.",
    ],
    [
      "lost",
      () => vi.mocked(givePartFiles).mockRejectedValue(new Error("offline")),
      "Something went wrong. feb.pdf is saved in Working Copies on the Overview, but it isn't February's yet.",
    ],
  ])("says where the file is when it lands but giving it is %s", async (_, arrange, message) => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    arrange();
    renderTab([]);
    pick("Upload files for February", pdf("feb.pdf"));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
    expect(toast.success).not.toHaveBeenCalled();
    quiet.mockRestore();
  });

  it("gives the ones that landed, and names the one that did not", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });
    renderTab([]);
    pick("Upload files for February", pdf("bad.pdf"), pdf("good.pdf"));

    await waitFor(() =>
      expect(givePartFiles).toHaveBeenCalledWith("proj-1", "p2", { fileIds: ["new-good.pdf"] }),
    );
    expect(toast.error).toHaveBeenCalledWith("bad.pdf: Upload failed. Please try again.");
  });
});

// A page change waits for every running transition, so an upload inside one would freeze the app
describe("while files upload", () => {
  function Transition() {
    const [page, setPage] = useState("Parts");
    return (
      <button type="button" onClick={() => startTransition(() => setPage("Browse"))}>
        now on {page}
      </button>
    );
  }
  const goElsewhere = async () => {
    await userEvent.click(screen.getByRole("button", { name: "now on Parts" }));
    expect(await screen.findByRole("button", { name: "now on Browse" })).toBeInTheDocument();
  };

  it("she can go to another page after + File", async () => {
    const upload = heldUpload();
    renderTab([]);
    render(<Transition />);
    pick("Upload files for February", pdf("feb.pdf"));

    await goElsewhere();
    await upload.answer(true);
    expect(givePartFiles).toHaveBeenCalled();
  });

  it("she can go to another page after Save, which stays busy", async () => {
    const upload = heldUpload();
    renderTab([]);
    render(<Transition />);
    await edit("February");
    pick("Upload a file for February", pdf("feb.pdf"));
    await save();

    expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
    await goElsewhere();
    await upload.answer(true);
    expect(updatePart).toHaveBeenCalled();
  });
});

describe("the Pattern line of an open part", () => {
  it("lists every file it has, first added first, and each opens by itself", async () => {
    vi.spyOn(window, "open").mockReturnValue(null);
    renderTab([KEY, JAN_SAGA, JAN_PDF]);
    await userEvent.click(row("January"));

    const names = panelOf("January")
      .getAllByRole("button", { name: /^Open jan/ })
      .map((button) => button.textContent);
    expect(names).toEqual(["jan.pdf", "jan.saga"]);
    expect(panelOf("January").queryByText("key.pdf")).not.toBeInTheDocument();

    await userEvent.click(panelOf("January").getByRole("button", { name: "Open jan.saga" }));
    expect(getChartFileDownloadUrl).toHaveBeenCalledWith("f2");
  });

  it("keeps to the order files were attached in when they were saved at one moment", async () => {
    const together = { partId: "p1", createdAt: new Date("2026-12-01T10:00:00Z") };
    const first = createMockChartFile({ ...together, id: "c1", filename: "first.pdf" });
    const second = createMockChartFile({ ...together, id: "c2", filename: "second.saga" });
    renderTab([second, first]);

    await userEvent.click(screen.getByRole("button", { name: "Open January's pattern" }));
    expect(getChartFileDownloadUrl).toHaveBeenCalledWith("c1");
  });

  it("offers to add a file whether or not it has one", async () => {
    renderTab([JAN_PDF]);
    await userEvent.click(row("January"));
    await userEvent.click(row("February"));

    expect(panelOf("January").getByRole("button", { name: "Add file" })).toBeInTheDocument();
    expect(panelOf("February").getByRole("button", { name: "Add file" })).toBeInTheDocument();
  });
});

describe("editing a part's files", () => {
  it("saves nothing until Save, then gives, moves and takes away in one go", async () => {
    renderTab([JAN_PDF, JAN_SAGA, KEY]);
    await edit("February");

    await userEvent.click(screen.getByRole("button", { name: "Pick from this chart's files" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /jan\.pdf.*January's/ }));
    pick("Upload a file for February", pdf("feb.pdf"));
    expect(screen.getByText("feb.pdf")).toBeInTheDocument();
    expect(getPresignedUploadUrl).not.toHaveBeenCalled();
    expect(updatePart).not.toHaveBeenCalled();

    await save();
    expect(updatePart).toHaveBeenCalledWith("proj-1", "p2", {
      name: "February",
      ...NO_SIZE,
      fileIds: ["f1", "new-feb.pdf"],
    });
  });

  it("takes a file off the part, and offers it again", async () => {
    renderTab([JAN_PDF]);
    await edit("January");
    await userEvent.click(screen.getByRole("button", { name: "Take jan.pdf off this part" }));
    await userEvent.click(screen.getByRole("button", { name: "Pick from this chart's files" }));
    expect(await screen.findByRole("menuitem", { name: "jan.pdf" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");

    await save();
    expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", {
      name: "January",
      ...NO_SIZE,
      takenFileIds: ["f1"],
    });
  });

  it("puts a file back that she took off by mistake", async () => {
    renderTab([JAN_PDF]);
    await edit("January");
    await userEvent.click(screen.getByRole("button", { name: "Take jan.pdf off this part" }));
    await userEvent.click(screen.getByRole("button", { name: "Pick from this chart's files" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "jan.pdf" }));

    await save();
    expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", { name: "January", ...NO_SIZE });
  });

  it("has nothing to pick from when the chart has no other file", async () => {
    renderTab([JAN_PDF]);
    await edit("January");
    expect(
      screen.queryByRole("button", { name: "Pick from this chart's files" }),
    ).not.toBeInTheDocument();
  });

  it("says where the upload is when the save is refused, and does not send it twice", async () => {
    vi.mocked(updatePart).mockResolvedValueOnce({ success: false, error: "Part not found" });
    renderTab([]);
    await edit("February");
    pick("Upload a file for February", pdf("feb.pdf"));
    await save();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Part not found. feb.pdf is saved in Working Copies on the Overview, but it isn't February's yet.",
    );

    await save();
    expect(updatePart).toHaveBeenCalledTimes(2);
    expect(updatePart).toHaveBeenLastCalledWith("proj-1", "p2", {
      name: "February",
      ...NO_SIZE,
      fileIds: ["new-feb.pdf"],
    });
    expect(addChartFile).toHaveBeenCalledTimes(1);
  });

  it("uploads nothing for a part that could not be saved", async () => {
    renderTab([]);
    await edit("February");
    await userEvent.clear(screen.getByLabelText("Name"));
    pick("Upload a file for February", pdf("feb.pdf"));
    await save();

    expect(await screen.findByRole("alert")).toHaveTextContent(/^Every part needs a name$/);
    expect(getPresignedUploadUrl).not.toHaveBeenCalled();
  });

  it("picks a file she took off, once another tab has given it away", async () => {
    const { refresh } = renderTab([JAN_PDF]);
    await edit("January");
    await userEvent.click(screen.getByRole("button", { name: "Take jan.pdf off this part" }));
    refresh([{ ...JAN_PDF, partId: "p2" }]);
    await userEvent.click(screen.getByRole("button", { name: "Pick from this chart's files" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: /jan\.pdf/ }));

    await save();
    expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", {
      name: "January",
      ...NO_SIZE,
      fileIds: ["f1"],
    });
  });

  it.each([
    ["left the tab", ({ unmount }: ReturnType<typeof renderTab>) => unmount()],
    ["folded the row", () => fireEvent.click(row("February"))],
  ])("still tells her a save failed when she has %s", async (_, leave) => {
    const upload = heldUpload();
    const tab = renderTab([]);
    await edit("February");
    pick("Upload a file for February", pdf("feb.pdf"));
    await save();
    leave(tab);
    await upload.answer(false);

    expect(toast.error).toHaveBeenCalledWith(
      "February wasn't saved. feb.pdf: Upload failed. Please try again.",
    );
  });

  it("saves nothing when the upload itself fails", async () => {
    mockFetch.mockResolvedValue({ ok: false });
    renderTab([]);
    await edit("February");
    pick("Upload a file for February", pdf("feb.pdf"));
    await save();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "feb.pdf: Upload failed. Please try again.",
    );
    expect(updatePart).not.toHaveBeenCalled();
  });
});

describe("adding a part with its file", () => {
  it("adds the file to the chart, then the part with it", async () => {
    renderTab([]);
    await userEvent.click(screen.getByRole("button", { name: "Add part" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByRole("button", { name: "Add this part's file" })).toBeInTheDocument();
    pick("Upload this part's file", pdf("march.pdf"));
    await userEvent.click(dialog.getByRole("button", { name: "Add part" }));

    expect(addPart).toHaveBeenCalledWith("proj-1", {
      name: "March",
      ...NO_SIZE,
      fileIds: ["new-march.pdf"],
    });
  });

  it("says where the upload is when the part is refused", async () => {
    vi.mocked(addPart).mockResolvedValue({ success: false, error: "Failed to add part" });
    renderTab([]);
    await userEvent.click(screen.getByRole("button", { name: "Add part" }));
    const dialog = within(await screen.findByRole("dialog"));
    pick("Upload this part's file", pdf("march.pdf"));
    await userEvent.click(dialog.getByRole("button", { name: "Add part" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Failed to add part. march.pdf is saved in Working Copies on the Overview, but it isn't March's yet.",
    );
  });
});

it("says a part's files stay when the part goes", async () => {
  renderTab([JAN_PDF, JAN_SAGA]);
  await userEvent.click(row("January"));
  await userEvent.click(panelOf("January").getByRole("button", { name: "Remove part" }));

  expect(await screen.findByRole("dialog")).toHaveTextContent(
    "Its files stay in Working Copies on the Overview.",
  );
});

describe("adding many pattern files at once", () => {
  const BOX = "Add pattern files";
  const add = (...names: string[]) => pick("Upload pattern files", ...names.map(pdf));
  const addMore = (...names: string[]) => pick("Upload more pattern files", ...names.map(pdf));
  const picker = (part: string) => screen.getByLabelText(`File for ${part}`);
  const give = (part: string, filename: string) =>
    userEvent.selectOptions(
      picker(part),
      within(picker(part)).getByRole("option", { name: new RegExp(`^${filename}`) }),
    );
  const picked = (part: string) => (picker(part) as HTMLSelectElement).selectedOptions[0].text;
  const boxIsOpen = () => screen.queryByRole("dialog", { name: BOX }) !== null;

  it("fills in what the names say, and saves nothing until Save", async () => {
    renderTab([]);
    expect(screen.getByRole("button", { name: BOX })).toBeInTheDocument();
    expect(boxIsOpen()).toBe(false);

    add("february_FINAL.pdf", "scan0043.pdf");

    expect(picked("February")).toBe("february_FINAL.pdf");
    expect(picked("January")).toBe("Choose a file");
    expect(screen.getByText(/2 files added, 1 not given to a part yet\./)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(boxIsOpen()).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("uploads every file, and gives each to the part it was picked for in one save", async () => {
    renderTab([]);
    add("february.pdf", "scan0043.pdf", "key.pdf");
    await give("January", "scan0043.pdf");
    await save();

    await waitFor(() => expect(boxIsOpen()).toBe(false));
    expect(addChartFile).toHaveBeenCalledTimes(3);
    expect(giveFilesToParts).toHaveBeenCalledExactlyOnceWith("proj-1", {
      gifts: [
        { partId: "p1", fileId: "new-scan0043.pdf" },
        { partId: "p2", fileId: "new-february.pdf" },
      ],
    });
  });

  it("keeps the files on the chart when none is given to a part", async () => {
    renderTab([]);
    add("scan0043.pdf");
    await save();

    await waitFor(() => expect(boxIsOpen()).toBe(false));
    expect(addChartFile).toHaveBeenCalledTimes(1);
    expect(giveFilesToParts).not.toHaveBeenCalled();
  });

  it("lets her change a guess, and moves a file picked for a second part", async () => {
    renderTab([]);
    add("february.pdf");

    await give("January", "february.pdf");
    expect(picked("January")).toBe("february.pdf");
    expect(picked("February")).toBe("Choose a file");

    await give("January", "Choose a file");
    expect(picked("January")).toBe("Choose a file");
    expect(picked("February")).toBe("Choose a file");
  });

  it("adds more files without losing what she picked", async () => {
    renderTab([]);
    add("scan0043.pdf");
    await give("January", "scan0043.pdf");

    addMore("january.pdf", "february.pdf");

    expect(picked("January")).toBe("scan0043.pdf");
    expect(picked("February")).toBe("february.pdf");
    expect(screen.getByText(/3 files added, 1 not given to a part yet\./)).toBeInTheDocument();
  });

  it("keeps a picker filled in when a file added later names the same part", () => {
    renderTab([]);
    add("february.pdf");
    addMore("february key.pdf");
    expect(picked("February")).toBe("february.pdf");
  });

  it("takes a file already in the box only once", async () => {
    renderTab([]);
    const january = pdf("january.pdf");
    pick("Upload pattern files", january);
    pick("Upload more pattern files", january, pdf("february.pdf"));

    expect(picked("January")).toBe("january.pdf");
    expect(screen.getByText("2 files added, each given to a part.")).toBeInTheDocument();
    await save();
    await waitFor(() => expect(boxIsOpen()).toBe(false));
    expect(addChartFile).toHaveBeenCalledTimes(2);
  });

  it("still reads the names of files added after one failed to upload", async () => {
    renderTab([]);
    add("january.pdf");
    mockFetch.mockResolvedValueOnce({ ok: false });
    await save();
    await screen.findByRole("alert");

    addMore("february.pdf");

    expect(picked("January")).toBe("january.pdf");
    expect(picked("February")).toBe("february.pdf");
  });

  it("does not guess for a file she left out, once the one beside it is saved", async () => {
    renderTab([]);
    add("february.pdf", "february key.pdf");
    mockFetch.mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ ok: false });
    await save();
    await screen.findByRole("alert");

    expect(picked("February")).toBe("Choose a file");
  });

  it("says which parts have files already", () => {
    renderTab([JAN_PDF, JAN_SAGA]);
    add("scan0043.pdf");

    const box = within(screen.getByRole("dialog", { name: BOX }));
    expect(box.getByText("Has 2 files")).toBeInTheDocument();
    expect(box.getAllByText(/^Has/)).toHaveLength(1);
  });

  it("refuses more files than one save can take", () => {
    renderTab([]);
    add(...Array.from({ length: 101 }, (_, i) => `scan${i}.pdf`));

    expect(boxIsOpen()).toBe(false);
    expect(toast.error).toHaveBeenCalledWith("You can add up to 100 files at a time");
  });

  it("saves the files that land, and keeps the one that did not for another try", async () => {
    renderTab([]);
    add("january.pdf", "february.pdf");
    mockFetch.mockResolvedValueOnce({ ok: false });
    await save();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "january.pdf: Upload failed. Please try again. Everything else is saved.",
    );
    expect(giveFilesToParts).toHaveBeenCalledExactlyOnceWith("proj-1", {
      gifts: [{ partId: "p2", fileId: "new-february.pdf" }],
    });
    expect(picked("January")).toBe("january.pdf");

    await save();
    await waitFor(() => expect(boxIsOpen()).toBe(false));
    expect(giveFilesToParts).toHaveBeenLastCalledWith("proj-1", {
      gifts: [{ partId: "p1", fileId: "new-january.pdf" }],
    });
    expect(addChartFile).toHaveBeenCalledTimes(2);
  });

  it("says where the uploads are when the save is refused, and does not send them twice", async () => {
    vi.mocked(giveFilesToParts).mockResolvedValueOnce({
      success: false,
      error: "The parts have changed. Reload the page and pick again.",
    });
    renderTab([]);
    add("january.pdf", "february.pdf");
    await save();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "january.pdf and february.pdf are saved in Working Copies on the Overview, but they aren't given to a part yet.",
    );

    await save();
    await waitFor(() => expect(boxIsOpen()).toBe(false));
    expect(addChartFile).toHaveBeenCalledTimes(2);
  });

  it("says a failure elsewhere when she has left the page", async () => {
    const upload = heldUpload();
    const { unmount } = renderTab([]);
    add("january.pdf");
    await save();
    unmount();
    await upload.answer(false);

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("january.pdf: Upload failed. Please try again."),
    );
  });
});
