import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent, userEvent, waitFor } from "@/__tests__/test-utils";
import { getPresignedUploadUrl } from "@/lib/actions/storage/upload-actions";
import { CoverImageUpload } from "./cover-image-upload";

vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedUploadUrl: vi.fn(),
  getPresignedDownloadUrl: vi.fn().mockResolvedValue({
    success: true,
    url: "https://example.com/test-image.jpg",
  }),
}));

describe("CoverImageUpload - cover image display fixes", () => {
  const defaultProps = {
    onUploadComplete: vi.fn(),
    onRemove: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("resolving state container", () => {
    it("has h-48 class (not h-32)", () => {
      const { container } = render(
        <CoverImageUpload {...defaultProps} currentImageUrl="covers/some-key.jpg" />,
      );

      // Resolving state shows a loading spinner in a dashed border container
      const resolvingContainer = container.querySelector(".border-dashed");
      expect(resolvingContainer).toBeTruthy();
      expect(resolvingContainer!.className).toContain("h-48");
      expect(resolvingContainer!.className).not.toContain("h-32");
    });
  });

  describe("complete state with preview", () => {
    it("preview container has h-48 class (not h-32)", async () => {
      // Use a direct URL (not an R2 key) to skip resolving state
      render(
        <CoverImageUpload {...defaultProps} currentImageUrl="https://example.com/test-image.jpg" />,
      );

      const img = screen.getByAltText("Cover image preview");
      const container = img.closest("div");
      expect(container!.className).toContain("h-48");
      expect(container!.className).not.toContain("h-32");
    });

    it("preview img has object-contain class (not object-cover)", async () => {
      render(
        <CoverImageUpload {...defaultProps} currentImageUrl="https://example.com/test-image.jpg" />,
      );

      const img = screen.getByAltText("Cover image preview");
      expect(img.className).toContain("object-contain");
      expect(img.className).not.toContain("object-cover");
    });

    it("preview container has bg-muted class", async () => {
      render(
        <CoverImageUpload {...defaultProps} currentImageUrl="https://example.com/test-image.jpg" />,
      );

      const img = screen.getByAltText("Cover image preview");
      const container = img.closest("div");
      expect(container!.className).toContain("bg-muted");
    });
  });

  describe("drop zone (idle state)", () => {
    it("has h-48 class (not h-32)", () => {
      render(<CoverImageUpload {...defaultProps} />);

      const dropZone = screen.getByRole("button", {
        name: /upload cover image/i,
      });
      expect(dropZone.className).toContain("h-48");
      expect(dropZone.className).not.toContain("h-32");
    });
  });

  describe("dynamic aspect ratio (UX-13)", () => {
    it("preview container has h-48 class before image loads (fallback)", () => {
      render(
        <CoverImageUpload {...defaultProps} currentImageUrl="https://example.com/test-image.jpg" />,
      );
      const img = screen.getByAltText("Cover image preview");
      const container = img.closest("div");
      expect(container!.className).toContain("h-48");
    });

    it("after image onLoad fires, container has aspectRatio style", () => {
      render(
        <CoverImageUpload {...defaultProps} currentImageUrl="https://example.com/test-image.jpg" />,
      );
      const img = screen.getByAltText("Cover image preview") as HTMLImageElement;
      Object.defineProperty(img, "naturalWidth", { value: 800, configurable: true });
      Object.defineProperty(img, "naturalHeight", { value: 600, configurable: true });
      fireEvent.load(img);

      const container = img.closest("div");
      expect(container!.style.aspectRatio).toBe("800/600");
    });

    it("container has maxHeight '18rem' after image loads", () => {
      render(
        <CoverImageUpload {...defaultProps} currentImageUrl="https://example.com/test-image.jpg" />,
      );
      const img = screen.getByAltText("Cover image preview") as HTMLImageElement;
      Object.defineProperty(img, "naturalWidth", { value: 800, configurable: true });
      Object.defineProperty(img, "naturalHeight", { value: 600, configurable: true });
      fireEvent.load(img);

      const container = img.closest("div");
      expect(container!.style.maxHeight).toBe("18rem");
    });

    it("container does NOT have h-48 class after image loads", () => {
      render(
        <CoverImageUpload {...defaultProps} currentImageUrl="https://example.com/test-image.jpg" />,
      );
      const img = screen.getByAltText("Cover image preview") as HTMLImageElement;
      Object.defineProperty(img, "naturalWidth", { value: 800, configurable: true });
      Object.defineProperty(img, "naturalHeight", { value: 600, configurable: true });
      fireEvent.load(img);

      const container = img.closest("div");
      expect(container!.className).not.toContain("h-48");
    });
  });

  it("uploads every cover under 'unsaved', which is how the backfill knows it is not optimized yet", async () => {
    vi.mocked(getPresignedUploadUrl).mockResolvedValueOnce({ success: false, error: "stop here" });
    const { container } = render(<CoverImageUpload {...defaultProps} />);

    fireEvent.change(container.querySelector('input[type="file"]')!, {
      target: { files: [new File(["pixels"], "cover.png", { type: "image/png" })] },
    });

    await waitFor(() =>
      expect(getPresignedUploadUrl).toHaveBeenCalledWith(
        expect.objectContaining({ category: "covers", projectId: "unsaved" }),
      ),
    );
    expect(await screen.findByText("stop here")).toBeInTheDocument();
  });

  describe("an upload that fails", () => {
    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    function chooseFile(container: HTMLElement, file: File) {
      fireEvent.change(container.querySelector('input[type="file"]')!, {
        target: { files: [file] },
      });
    }

    const png = () => new File(["pixels"], "cover.png", { type: "image/png" });

    it.each([
      { failure: "storage refuses the file", put: () => Promise.resolve({ ok: false }) },
      { failure: "the connection drops", put: () => Promise.reject(new Error("offline")) },
    ])("says so and hands the form no cover when $failure", async ({ put }) => {
      vi.mocked(getPresignedUploadUrl).mockResolvedValueOnce({
        success: true,
        url: "https://r2.example.com/presigned",
        key: "covers/unsaved/abc-cover.png",
      });
      vi.stubGlobal("fetch", vi.fn(put));
      const { container } = render(<CoverImageUpload {...defaultProps} />);

      chooseFile(container, png());

      expect(await screen.findByText("Upload failed. Please try again.")).toBeInTheDocument();
      expect(screen.queryByAltText("Cover image preview")).not.toBeInTheDocument();
      expect(defaultProps.onUploadComplete).not.toHaveBeenCalled();
    });

    it("takes the next picture after Try again", async () => {
      const uploadUrl = {
        success: true as const,
        url: "https://r2.example.com/presigned",
        key: "covers/unsaved/abc-cover.png",
      };
      vi.mocked(getPresignedUploadUrl)
        .mockResolvedValueOnce(uploadUrl)
        .mockResolvedValueOnce(uploadUrl);
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ ok: true }),
      );
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:the-cover");
      const { container } = render(<CoverImageUpload {...defaultProps} />);
      chooseFile(container, png());

      await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
      expect(screen.getByText("Drop an image here or click to upload")).toBeInTheDocument();
      chooseFile(container, png());

      expect(await screen.findByAltText("Cover image preview")).toHaveAttribute(
        "src",
        "blob:the-cover",
      );
      expect(defaultProps.onUploadComplete).toHaveBeenCalledExactlyOnceWith(
        "covers/unsaved/abc-cover.png",
      );
    });

    it.each([
      {
        refused: "a file that is not a picture",
        file: () => new File(["%PDF"], "chart.pdf", { type: "application/pdf" }),
        message: "Invalid file type. Please upload a PNG, JPG, or WebP image.",
      },
      {
        refused: "a picture past the size limit",
        file: () => Object.defineProperty(png(), "size", { value: 50 * 1024 * 1024 + 1 }),
        message: "File is too large. Maximum size is 50MB.",
      },
    ])("refuses $refused with its reason, before anything is sent", async ({ file, message }) => {
      const { container } = render(<CoverImageUpload {...defaultProps} />);

      chooseFile(container, file());

      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(getPresignedUploadUrl).not.toHaveBeenCalled();
    });
  });
});
