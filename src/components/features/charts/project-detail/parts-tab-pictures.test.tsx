import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, userEvent, waitFor, within } from "@/__tests__/test-utils";
import { createMockPart } from "@/__tests__/mocks";
import { changePartPicture, finishPart, updatePart } from "@/lib/actions/part-actions";
import {
  getPresignedDownloadUrl,
  getPresignedUploadUrl,
} from "@/lib/actions/storage/upload-actions";
import { toast } from "sonner";
import { PartsTab } from "./parts-tab";

vi.mock("@/lib/actions/supply-actions", () => ({}));
vi.mock("@/lib/actions/part-actions", () => ({
  changePartPicture: vi.fn(),
  finishPart: vi.fn(),
  removePart: vi.fn(),
  updatePart: vi.fn(),
}));
vi.mock("@/lib/actions/storage/chart-file-actions", () => ({}));
vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedDownloadUrl: vi.fn(),
  getPresignedUploadUrl: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const PICTURE_KEY = "parts/p1/opt-designer.webp";
const PICTURE_URL = "https://r2.example.com/designer.webp";
const SMALL_KEY = "parts/p1/thumb-designer.webp";
const SMALL_URL = "https://r2.example.com/designer-small.webp";
const NEW_KEY = "parts/p2/abc-photo.jpg";
const JANUARY = createMockPart({
  id: "p1",
  name: "January",
  pictureKey: PICTURE_KEY,
  thumbnailKey: SMALL_KEY,
});
const FEBRUARY = createMockPart({ id: "p2", name: "February" });
const NO_SIZE = { stitchCount: null, stitchesWide: null, stitchesHigh: null };
const WRONG_TYPE = "Invalid file type. Please upload a PNG, JPG, or WebP image.";

const mockFetch = vi.fn();
const photo = (name = "photo.jpg", type = "image/jpeg") => new File(["pixels"], name, { type });

const row = (name: string) => screen.getByRole("button", { name: new RegExp(`^\\d+\\s*${name}`) });
const button = (name: string) => screen.getByRole("button", { name });
const pick = (label: string, file: File) =>
  fireEvent.change(screen.getByLabelText(label), { target: { files: [file] } });

function renderTab(
  imageUrls: Record<string, string> = { [PICTURE_KEY]: PICTURE_URL, [SMALL_KEY]: SMALL_URL },
) {
  render(
    <PartsTab
      projectId="proj-1"
      chartId="chart-1"
      parts={[JANUARY, FEBRUARY]}
      files={[]}
      colours={[]}
      imageUrls={imageUrls}
      disagreement={null}
      partsExpected={null}
      justAdded={0}
      chart={{ stitchCount: 10000, stitchesWide: 200, stitchesHigh: 150, isFormalKit: false }}
      threads={[]}
      onAddParts={vi.fn()}
      onFinished={vi.fn()}
    />,
  );
}

/** Opens a part, and goes on to one of its forms when a button is named. */
async function open(name: string, then?: string) {
  renderTab();
  await userEvent.click(row(name));
  if (then) await userEvent.click(button(then));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", mockFetch);
  mockFetch.mockResolvedValue({ ok: true });
  vi.mocked(getPresignedUploadUrl).mockResolvedValue({
    success: true,
    url: "https://r2.example.com/presigned",
    key: NEW_KEY,
  });
  vi.mocked(changePartPicture).mockResolvedValue({ success: true });
  vi.mocked(updatePart).mockResolvedValue({ success: true });
  vi.mocked(finishPart).mockResolvedValue({ success: true, projectOffer: null });
});

describe("the open part's picture", () => {
  it("shows large with a way to change it, and never on the row", async () => {
    await open("January");

    const picture = screen.getByRole("img", { name: "January" });
    expect(picture).toHaveAttribute("src", PICTURE_URL);
    expect(row("January")).not.toContainElement(picture);
    expect(button("Change photo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add picture" })).not.toBeInTheDocument();
  });

  it("uploads what she picks under the part, and saves it there", async () => {
    await open("February");
    expect(button("Add picture")).toBeInTheDocument();

    const file = photo();
    pick("Choose a picture for February", file);

    await waitFor(() =>
      expect(changePartPicture).toHaveBeenCalledWith("proj-1", "p2", { pictureKey: NEW_KEY }),
    );
    expect(getPresignedUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({ category: "parts", projectId: "p2", contentType: "image/jpeg" }),
    );
    expect(mockFetch).toHaveBeenCalledWith(
      "https://r2.example.com/presigned",
      expect.objectContaining({ method: "PUT", body: file }),
    );
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("refuses a file that is no picture before uploading it", async () => {
    await open("February");
    pick("Choose a picture for February", photo("key.pdf", "application/pdf"));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(WRONG_TYPE));
    expect(getPresignedUploadUrl).not.toHaveBeenCalled();
  });

  it("says so when the upload fails, or the save is refused, and can be tried again", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });
    await open("February");
    pick("Choose a picture for February", photo());
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("Upload failed. Please try again."),
    );
    expect(changePartPicture).not.toHaveBeenCalled();

    vi.mocked(changePartPicture).mockResolvedValueOnce({ success: false, error: "Not a picture" });
    pick("Choose a picture for February", photo());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Not a picture"));
    await waitFor(() => expect(button("Add picture")).toBeEnabled());
  });

  it("says when a picture it has cannot be shown, rather than offering to add one", async () => {
    renderTab({});
    await userEvent.click(row("January"));

    expect(screen.getByText("The picture couldn't be loaded just now.")).toBeInTheDocument();
    expect(button("Change photo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add picture" })).not.toBeInTheDocument();
  });

  it("asks for a fresh address when the one it has is refused, as an hour-old one is", async () => {
    const fresh = "https://r2.example.com/designer.webp?fresh";
    vi.mocked(getPresignedDownloadUrl).mockResolvedValueOnce({ success: true, url: fresh });
    await open("January");
    fireEvent.error(screen.getByRole("img", { name: "January" }));

    await waitFor(() =>
      expect(screen.getByRole("img", { name: "January" })).toHaveAttribute("src", fresh),
    );
    expect(getPresignedDownloadUrl).toHaveBeenCalledWith(PICTURE_KEY);
  });

  it("says it cannot be shown when the fresh address fails too, and asks only once", async () => {
    vi.mocked(getPresignedDownloadUrl).mockResolvedValueOnce({ success: true, url: "/fresh" });
    await open("January");
    fireEvent.error(screen.getByRole("img", { name: "January" }));
    await waitFor(() =>
      expect(screen.getByRole("img", { name: "January" })).toHaveAttribute("src", "/fresh"),
    );
    fireEvent.error(screen.getByRole("img", { name: "January" }));

    expect(await screen.findByText("The picture couldn't be loaded just now.")).toBeInTheDocument();
    expect(getPresignedDownloadUrl).toHaveBeenCalledTimes(1);
  });

  it("keeps the forms that can change the picture closed while one is uploading", async () => {
    let answer!: (response: { ok: boolean }) => void;
    mockFetch.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    await open("February");
    pick("Choose a picture for February", photo());

    await waitFor(() => expect(button("Mark finished")).toBeDisabled());
    expect(button("Edit")).toBeDisabled();
    expect(button("Add a size")).toBeDisabled();

    answer({ ok: true });
    await waitFor(() => expect(button("Mark finished")).toBeEnabled());
    expect(button("Edit")).toBeEnabled();
  });
});

describe("the picture in Edit", () => {
  it("is the whole one, not the small copy, which is cut square", async () => {
    await open("January", "Edit");
    expect(screen.getByRole("img", { name: "January" })).toHaveAttribute("src", PICTURE_URL);
  });

  it("uploads nothing until Save, then goes with the rest", async () => {
    await open("February", "Edit");
    pick("Choose a picture", photo("feb.jpg"));

    expect(await screen.findByText("feb.jpg")).toBeInTheDocument();
    expect(getPresignedUploadUrl).not.toHaveBeenCalled();

    await userEvent.click(button("Save"));
    await waitFor(() =>
      expect(updatePart).toHaveBeenCalledWith("proj-1", "p2", {
        name: "February",
        ...NO_SIZE,
        pictureKey: NEW_KEY,
      }),
    );
  });

  it("takes the picture off on Save", async () => {
    await open("January", "Edit");
    await userEvent.click(button("Take the picture off this part"));
    expect(button("Add picture")).toBeInTheDocument();

    await userEvent.click(button("Save"));
    await waitFor(() =>
      expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", {
        name: "January",
        ...NO_SIZE,
        pictureKey: null,
      }),
    );
  });

  it("says nothing of a picture she left alone", async () => {
    await open("January", "Edit");
    await userEvent.click(button("Save"));
    await waitFor(() =>
      expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", { name: "January", ...NO_SIZE }),
    );
  });

  it("goes back to the saved picture when the new one is dropped", async () => {
    await open("January", "Edit");
    pick("Choose a picture", photo("new.jpg"));
    await userEvent.click(
      await screen.findByRole("button", { name: "Take new.jpg off this part" }),
    );

    await userEvent.click(button("Save"));
    await waitFor(() =>
      expect(updatePart).toHaveBeenCalledWith("proj-1", "p1", { name: "January", ...NO_SIZE }),
    );
  });

  it("refuses a file that is no picture, beside the box", async () => {
    await open("February", "Edit");
    pick("Choose a picture", photo("key.pdf", "application/pdf"));
    expect(await screen.findByRole("alert")).toHaveTextContent(WRONG_TYPE);
  });

  it("saves nothing when the picture fails to upload", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });
    await open("February", "Edit");
    pick("Choose a picture", photo("feb.jpg"));
    await userEvent.click(button("Save"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "feb.jpg: Upload failed. Please try again.",
    );
    expect(updatePart).not.toHaveBeenCalled();
  });
});

describe("the photo in the finish step", () => {
  it("is saved with the finish", async () => {
    await open("February", "Mark finished");
    expect(screen.getByText("You can add or change it later.")).toBeInTheDocument();

    pick("Choose a finished photo", photo("done.jpg"));
    await screen.findByText("done.jpg");
    await userEvent.click(button("Mark finished"));

    await waitFor(() =>
      expect(finishPart).toHaveBeenCalledWith("proj-1", "p2", {
        finishDate: expect.any(String),
        pictureKey: NEW_KEY,
      }),
    );
  });

  it("says what it does to a picture the part has", async () => {
    await open("January", "Mark finished");
    expect(
      screen.getByText(
        "It takes the place of the picture this part has now. You can add or change it later.",
      ),
    ).toBeInTheDocument();
  });

  it("does not finish the part when the photo fails to upload", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false });
    await open("February", "Mark finished");
    pick("Choose a finished photo", photo("done.jpg"));
    await userEvent.click(button("Mark finished"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "done.jpg: Upload failed. Please try again.",
    );
    expect(finishPart).not.toHaveBeenCalled();
  });

  it("uploads the photo afresh after a refusal, since a refused one is removed", async () => {
    vi.mocked(finishPart).mockResolvedValueOnce({ success: false, error: "Try again" });
    await open("February", "Mark finished");
    pick("Choose a finished photo", photo("done.jpg"));

    await userEvent.click(button("Mark finished"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again");
    await userEvent.click(await screen.findByRole("button", { name: "Mark finished" }));

    await waitFor(() => expect(finishPart).toHaveBeenCalledTimes(2));
    expect(getPresignedUploadUrl).toHaveBeenCalledTimes(2);
  });

  it("says a failure elsewhere once the row is folded away", async () => {
    let answer!: (response: { ok: boolean }) => void;
    mockFetch.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    await open("February", "Mark finished");
    pick("Choose a finished photo", photo("done.jpg"));
    await userEvent.click(button("Mark finished"));
    await userEvent.click(row("February"));

    answer({ ok: false });
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "February wasn't marked finished. done.jpg: Upload failed. Please try again.",
      ),
    );
  });
});

describe("removing a part", () => {
  it.each([
    ["January", "This takes the part, its size and its picture off this project."],
    ["February", "This takes the part and its size off this project."],
  ])("says what goes with %s", async (name, words) => {
    await open(name, "Remove part");
    expect(within(await screen.findByRole("dialog")).getByText(new RegExp(words))).toBeVisible();
  });
});
