import { describe, expect, it, vi, beforeEach, afterEach, onTestFinished } from "vitest";
import { toast } from "sonner";
import { fireEvent, render, screen, waitFor, userEvent } from "@/__tests__/test-utils";
import { LogSessionModal } from "./log-session-modal";
import type { ActiveProjectForPicker } from "@/types/session";

const mockCreateSession = vi.fn();
const mockUpdateSession = vi.fn();
const mockDeleteSession = vi.fn();
const mockGetPresignedUploadUrl = vi.fn();

vi.mock("@/lib/actions/session-actions", () => ({
  createSession: (...args: unknown[]) => mockCreateSession(...args),
  updateSession: (...args: unknown[]) => mockUpdateSession(...args),
  deleteSession: (...args: unknown[]) => mockDeleteSession(...args),
}));

vi.mock("@/lib/actions/storage/upload-actions", () => ({
  getPresignedUploadUrl: (...args: unknown[]) => mockGetPresignedUploadUrl(...args),
}));

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  }),
}));

const mockFireCelebration = vi.fn();
vi.mock("@/components/features/stats/record-celebration", () => ({
  fireCelebration: (...args: unknown[]) => mockFireCelebration(...args),
}));

const mockProjects: ActiveProjectForPicker[] = [
  {
    projectId: "proj-1",
    chartId: "chart-1",
    chartName: "Autumn Sampler",
    coverThumbnailUrl: "covers/chart-1/thumb.webp",
    status: "IN_PROGRESS",
    stitchesCompleted: 2500,
    totalStitches: 10000,
    parts: [],
  },
  {
    projectId: "proj-2",
    chartId: "chart-2",
    chartName: "Winter Wonderland",
    coverThumbnailUrl: null,
    status: "KITTED",
    stitchesCompleted: 0,
    totalStitches: 25000,
    parts: [],
  },
];

const mockImageUrls: Record<string, string> = {
  "covers/chart-1/thumb.webp": "https://r2.example.com/signed/thumb.webp",
};

const editSession = {
  id: "session-1",
  projectId: "proj-1",
  date: "2026-04-10",
  stitchCount: 150,
  timeSpentMinutes: 90,
  photoKey: null,
  parts: [],
};

function renderModal(overrides?: Partial<React.ComponentProps<typeof LogSessionModal>>) {
  const defaultProps = {
    isOpen: true,
    onOpenChange: vi.fn(),
    activeProjects: mockProjects,
    imageUrls: mockImageUrls,
  };

  return render(<LogSessionModal {...defaultProps} {...overrides} />);
}

/** Get the save button by its specific role + text (not the title) */
function getSaveButton(name: RegExp = /log stitches/i) {
  return screen.getByRole("button", { name });
}

/**
 * Base UI moves focus into the dialog itself after mount. Typing before that lands the
 * keystrokes in whichever field the dialog focuses rather than the one under test, which
 * is what made the edit-mode save tests fail about three runs in five.
 */
async function waitForDialogFocus() {
  const dialog = await screen.findByRole("dialog");
  await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
}

// jsdom has no object URLs; each stubbed one is distinct so a test can tell previews apart
let objectUrlCount = 0;
const mockCreateObjectURL = vi.fn(() => `blob:preview-${++objectUrlCount}`);
const mockRevokeObjectURL = vi.fn();
// Installed for the whole file (Vitest isolates each file): a dialog unmounting after a test
// still releases its preview, so the stubs must outlive every test's own hooks
URL.createObjectURL = mockCreateObjectURL;
URL.revokeObjectURL = mockRevokeObjectURL;
beforeEach(() => {
  objectUrlCount = 0;
});

async function uploadPhoto(
  user: ReturnType<typeof userEvent.setup>,
  key: string,
  file = new File(["photo data"], "photo.jpg", { type: "image/jpeg" }),
) {
  mockGetPresignedUploadUrl.mockResolvedValueOnce({
    success: true,
    url: "https://r2.example.com/presigned",
    key,
  });
  global.fetch = vi.fn().mockResolvedValue({ ok: true });
  const previewsBefore = mockCreateObjectURL.mock.calls.length;
  const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
  await user.upload(fileInput, file);
  // Waits on the preview itself: "Replace photo" is already showing from any earlier upload
  await waitFor(() => expect(mockCreateObjectURL).toHaveBeenCalledTimes(previewsBefore + 1));
  await waitFor(() => expect(screen.getByText("Replace photo")).toBeInTheDocument());
}

describe("LogSessionModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock Date to ensure consistent "today" in tests
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 3, 15, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("create mode", () => {
    it('renders "Log Stitches" title when no editSession prop', () => {
      renderModal();
      // Title is in the heading role, distinct from the save button
      const heading = screen.getByRole("heading", { name: /log stitches/i });
      expect(heading).toBeInTheDocument();
    });

    it("shows project picker when no lockedProjectId prop", () => {
      renderModal();
      expect(screen.getByText("Select a project...")).toBeInTheDocument();
    });

    it("save button is disabled when projectId is empty", () => {
      renderModal();
      expect(getSaveButton()).toBeDisabled();
    });

    it("save button is disabled when stitchCount is empty", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      renderModal();

      // Select a project first
      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));

      // Save should still be disabled since stitch count is empty
      expect(getSaveButton()).toBeDisabled();
    });

    it("save button is enabled when projectId and stitchCount are filled", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      renderModal();

      // Select a project
      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));

      // Enter stitch count
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "200");

      expect(getSaveButton()).toBeEnabled();
    });

    it("date defaults to today", () => {
      renderModal();
      const dateInput = screen.getByLabelText(/date/i);
      expect(dateInput).toHaveValue("2026-04-15");
    });

    it("clicking a day in the calendar closes the calendar and leaves the form open", () => {
      vi.stubGlobal("navigator", { vendor: "Apple Computer, Inc.", maxTouchPoints: 0 });
      onTestFinished(() => void vi.unstubAllGlobals());
      const onOpenChange = vi.fn();
      renderModal({ onOpenChange });
      const dateInput = screen.getByLabelText("Date");
      // Safari shuts its calendar when the box loses focus
      const calendarCloses = vi.fn();
      dateInput.addEventListener("blur", calendarCloses);
      dateInput.focus();

      fireEvent.change(dateInput, { target: { value: "2026-04-08" } });

      expect(calendarCloses).toHaveBeenCalledTimes(1);
      expect(dateInput).toHaveValue("2026-04-08");
      expect(dateInput).toHaveFocus();
      expect(onOpenChange).not.toHaveBeenCalled();
    });

    it("calls createSession on save in create mode", async () => {
      vi.useRealTimers(); // startTransition needs real timers
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({ success: true, session: { id: "new-1" } });

      renderModal();

      // Select a project
      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));

      // Enter stitch count
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "200");

      // Save
      await user.click(getSaveButton());

      await waitFor(() => {
        expect(mockCreateSession).toHaveBeenCalledWith(
          expect.objectContaining({
            projectId: "proj-1",
            stitchCount: 200,
          }),
        );
      });
    });

    it('does not show "Delete session" link in create mode', () => {
      renderModal();
      expect(screen.queryByText("Delete session")).not.toBeInTheDocument();
    });

    it("fires celebration when createSession returns broken records", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      const brokenRecords = [
        {
          type: "bestSession",
          label: "Best Session",
          oldValue: 300,
          newValue: 500,
          unit: "stitches",
        },
      ];
      mockCreateSession.mockResolvedValue({
        success: true,
        session: { id: "new-1" },
        brokenRecords,
      });

      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "500");
      await user.click(getSaveButton());

      await waitFor(() => {
        expect(mockFireCelebration).toHaveBeenCalledWith(brokenRecords);
      });
      const { toast } = await import("sonner");
      expect(toast.success).not.toHaveBeenCalled();
    });

    it("shows success toast when createSession returns empty broken records", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({
        success: true,
        session: { id: "new-1" },
        brokenRecords: [],
      });

      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "100");
      await user.click(getSaveButton());

      const { toast } = await import("sonner");
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Session logged");
      });
      expect(mockFireCelebration).not.toHaveBeenCalled();
    });

    it("shows warning toast when createSession returns overTotal warning", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({
        success: true,
        session: { id: "new-1" },
        brokenRecords: [],
        warning: "overTotal",
      });

      // The locked project is absent from the picker list, so the modal has no totals to
      // ask with -- the server's warning is the fallback that still names the over-log.
      renderModal({ lockedProjectId: "proj-unlisted" });
      await waitForDialogFocus();

      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "9000");
      await user.click(getSaveButton());

      const { toast } = await import("sonner");
      await waitFor(() => {
        expect(toast.warning).toHaveBeenCalledWith(
          "This session pushes progress past 100% — is your stitch count accurate?",
        );
      });
    });

    it("does not show warning toast when createSession has no warning", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({
        success: true,
        session: { id: "new-1" },
        brokenRecords: [],
      });

      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "100");
      await user.click(getSaveButton());

      const { toast } = await import("sonner");
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Session logged");
      });
      expect(toast.warning).not.toHaveBeenCalled();
    });

    it("shows success toast when brokenRecords is undefined (backward compat)", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({
        success: true,
        session: { id: "new-1" },
      });

      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "100");
      await user.click(getSaveButton());

      const { toast } = await import("sonner");
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Session logged");
      });
      expect(mockFireCelebration).not.toHaveBeenCalled();
    });
  });

  describe("edit mode", () => {
    it('renders "Edit Session" title when editSession prop is provided', () => {
      renderModal({ editSession });
      const heading = screen.getByRole("heading", { name: /edit session/i });
      expect(heading).toBeInTheDocument();
    });

    it("calls updateSession on save in edit mode", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockUpdateSession.mockResolvedValue({ success: true, session: { id: "session-1" } });
      renderModal({ editSession, lockedProjectId: "proj-1" });
      await waitForDialogFocus();

      // Modify stitch count
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.clear(stitchInput);
      await user.type(stitchInput, "300");

      // Save
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => {
        expect(mockUpdateSession).toHaveBeenCalledWith(
          "session-1",
          expect.objectContaining({
            stitchCount: 300,
          }),
        );
      });
    });

    it('shows "Delete session" link in edit mode', () => {
      renderModal({ editSession });
      expect(screen.getByText("Delete session")).toBeInTheDocument();
    });

    it('shows "Delete? Yes / No" inline confirmation on delete click', async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      renderModal({ editSession });

      await user.click(screen.getByText("Delete session"));

      expect(screen.getByText("Delete?")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Yes" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "No" })).toBeInTheDocument();
    });

    it("calls deleteSession when confirming delete", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockDeleteSession.mockResolvedValue({ success: true });
      renderModal({ editSession });

      await user.click(screen.getByText("Delete session"));
      await user.click(screen.getByRole("button", { name: "Yes" }));

      await waitFor(() => {
        expect(mockDeleteSession).toHaveBeenCalledWith("session-1");
      });
    });

    it("shows warning toast when updateSession returns overTotal warning", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockUpdateSession.mockResolvedValue({
        success: true,
        session: { id: "session-1" },
        warning: "overTotal",
      });
      // Unlisted project: the modal has no totals to ask with, so the server's warning
      // is the fallback that still names the over-log.
      renderModal({
        editSession: { ...editSession, projectId: "proj-unlisted" },
        lockedProjectId: "proj-unlisted",
      });
      await waitForDialogFocus();

      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.clear(stitchInput);
      await user.type(stitchInput, "9000");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      const { toast } = await import("sonner");
      await waitFor(() => {
        expect(toast.warning).toHaveBeenCalledWith(
          "This session pushes progress past 100% — is your stitch count accurate?",
        );
      });
      expect(toast.success).toHaveBeenCalledWith("Session updated");
    });

    it("pre-populates time fields from timeSpentMinutes", () => {
      renderModal({ editSession: { ...editSession, timeSpentMinutes: 90 } });

      const hoursInput = screen.getByLabelText(/hours/i);
      const minutesInput = screen.getByLabelText(/minutes/i);

      expect(hoursInput).toHaveValue(1);
      expect(minutesInput).toHaveValue(30);
    });
  });

  describe("locked project mode", () => {
    it("hides project picker when lockedProjectId is provided", () => {
      renderModal({ lockedProjectId: "proj-1" });
      expect(screen.queryByText("Select a project...")).not.toBeInTheDocument();
    });
  });

  describe("SESS-06: photo upload", () => {
    it("renders 'Add progress photo' button in create mode", () => {
      renderModal({ lockedProjectId: "proj-1" });
      expect(screen.getByText("Add progress photo")).toBeInTheDocument();
    });

    it("calls getPresignedUploadUrl when a file is selected", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();

      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        url: "https://r2.example.com/presigned",
        key: "sessions/proj-1/photo.jpg",
      });

      // Mock fetch for the R2 PUT upload
      global.fetch = vi.fn().mockResolvedValue({ ok: true });

      renderModal({ lockedProjectId: "proj-1" });

      const file = new File(["photo data"], "photo.jpg", { type: "image/jpeg" });
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(mockGetPresignedUploadUrl).toHaveBeenCalledWith(
          expect.objectContaining({
            category: "sessions",
            fileName: "photo.jpg",
            contentType: "image/jpeg",
          }),
        );
      });
    });

    it("says an empty photo is empty and asks the server for nothing", () => {
      renderModal({ lockedProjectId: "proj-1" });

      fireEvent.change(document.querySelector('input[type="file"]')!, {
        target: { files: [new File([], "photo.jpg", { type: "image/jpeg" })] },
      });

      expect(toast.error).toHaveBeenCalledWith(
        "That file is empty, so there's nothing to upload. Choose another.",
      );
      expect(mockGetPresignedUploadUrl).not.toHaveBeenCalled();
    });

    it("includes photoKey in createSession call after successful upload", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();

      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        url: "https://r2.example.com/presigned",
        key: "sessions/proj-1/photo.jpg",
      });
      global.fetch = vi.fn().mockResolvedValue({ ok: true });
      mockCreateSession.mockResolvedValue({ success: true, session: { id: "new-1" } });

      renderModal({ lockedProjectId: "proj-1" });

      // Upload a photo
      const file = new File(["photo data"], "photo.jpg", { type: "image/jpeg" });
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      await user.upload(fileInput, file);

      // Wait for upload to complete and "Replace photo" to appear
      await waitFor(() => {
        expect(screen.getByText("Replace photo")).toBeInTheDocument();
      });

      // Fill in stitch count and save
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "300");
      await user.click(screen.getByRole("button", { name: /log stitches/i }));

      await waitFor(() => {
        expect(mockCreateSession).toHaveBeenCalledWith(
          expect.objectContaining({
            photoKey: "sessions/proj-1/photo.jpg",
          }),
        );
      });
    });

    it("shows 'Replace photo' link after a photo is uploaded", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();

      mockGetPresignedUploadUrl.mockResolvedValue({
        success: true,
        url: "https://r2.example.com/presigned",
        key: "sessions/proj-1/photo.jpg",
      });
      global.fetch = vi.fn().mockResolvedValue({ ok: true });

      renderModal({ lockedProjectId: "proj-1" });

      const file = new File(["photo data"], "photo.jpg", { type: "image/jpeg" });
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      await user.upload(fileInput, file);

      await waitFor(() => {
        expect(screen.getByText("Replace photo")).toBeInTheDocument();
      });

      expect(screen.queryByText("Add progress photo")).not.toBeInTheDocument();
    });

    it("uploads the same picture again when it is chosen again after a refused save", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValueOnce({ success: false, error: "Choose the photo again" });
      mockCreateSession.mockResolvedValueOnce({ success: true, session: { id: "new-1" } });
      renderModal({ lockedProjectId: "proj-1" });

      const photo = new File(["photo data"], "photo.jpg", { type: "image/jpeg" });
      await uploadPhoto(user, "sessions/proj-1/refused.jpg", photo);
      await user.type(screen.getByLabelText(/stitch count/i), "300");
      await user.click(screen.getByRole("button", { name: /log stitches/i }));
      await waitFor(() => expect(mockCreateSession).toHaveBeenCalledTimes(1));

      await uploadPhoto(user, "sessions/proj-1/fresh.jpg", photo);
      await user.click(screen.getByRole("button", { name: /log stitches/i }));

      await waitFor(() =>
        expect(mockCreateSession).toHaveBeenLastCalledWith(
          expect.objectContaining({ photoKey: "sessions/proj-1/fresh.jpg" }),
        ),
      );
    });
  });

  describe("over-total confirmation", () => {
    it("asks before saving a session that would push the project past its total", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "9000");
      await user.click(getSaveButton());

      expect(await screen.findByRole("alert")).toHaveTextContent(/past 100%/i);
      expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("names the projected total and the chart's total in the question", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      await user.type(screen.getByLabelText(/stitch count/i), "9000");
      await user.click(getSaveButton());

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("11,500");
      expect(alert).toHaveTextContent("10,000");
    });

    it("saves the session when the question is answered yes", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({
        success: true,
        session: { id: "new-1" },
        brokenRecords: [],
        warning: "overTotal",
      });
      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      await user.type(screen.getByLabelText(/stitch count/i), "9000");
      await user.click(getSaveButton());
      await user.click(await screen.findByRole("button", { name: /log anyway/i }));

      await waitFor(() => {
        expect(mockCreateSession).toHaveBeenCalledWith(
          expect.objectContaining({ projectId: "proj-1", stitchCount: 9000 }),
        );
      });
    });

    it("does not repeat the warning as a toast once the question is answered yes", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({
        success: true,
        session: { id: "new-1" },
        brokenRecords: [],
        warning: "overTotal",
      });
      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      await user.type(screen.getByLabelText(/stitch count/i), "9000");
      await user.click(getSaveButton());
      await user.click(await screen.findByRole("button", { name: /log anyway/i }));

      const { toast } = await import("sonner");
      await waitFor(() => expect(mockCreateSession).toHaveBeenCalled());
      expect(toast.warning).not.toHaveBeenCalled();
    });

    it("does not save when the question is answered no", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      await user.type(screen.getByLabelText(/stitch count/i), "9000");
      await user.click(getSaveButton());
      await user.click(await screen.findByRole("button", { name: /go back/i }));

      expect(mockCreateSession).not.toHaveBeenCalled();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(getSaveButton()).toBeInTheDocument();
    });

    it("does not ask when the session stays within the project's total", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({
        success: true,
        session: { id: "new-1" },
        brokenRecords: [],
      });
      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      await user.type(screen.getByLabelText(/stitch count/i), "5000");
      await user.click(getSaveButton());

      await waitFor(() => expect(mockCreateSession).toHaveBeenCalled());
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("asks before saving an edit that would push the project past its total", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      renderModal({ editSession, lockedProjectId: "proj-1" });
      await waitForDialogFocus();

      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.clear(stitchInput);
      await user.type(stitchInput, "9000");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      expect(await screen.findByRole("alert")).toHaveTextContent(/past 100%/i);
      expect(mockUpdateSession).not.toHaveBeenCalled();
    });

    it("measures an edit against the project total minus the session being edited", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockUpdateSession.mockResolvedValue({ success: true, session: { id: "session-1" } });
      // proj-1 sits at 2500 of 10000 *including* this session's 150. 7600 must land at
      // 2350 + 7600 = 9950 (silent). Drop the subtraction and it reads 10,100 and asks --
      // which is what makes this test discriminate rather than pass either way.
      renderModal({ editSession, lockedProjectId: "proj-1" });
      await waitForDialogFocus();

      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.clear(stitchInput);
      await user.type(stitchInput, "7600");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => expect(mockUpdateSession).toHaveBeenCalled());
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("stops subtracting the edited session once a different project is picked", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      // proj-2 sits at 0 of 25000 and never contained this session's 150 stitches, so
      // 25,100 is over its total. Subtracting anyway reads 24,950 and asks nothing.
      renderModal({ editSession });
      await waitForDialogFocus();

      await user.click(screen.getByText("Autumn Sampler"));
      await user.click(screen.getByText("Winter Wonderland"));
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.clear(stitchInput);
      await user.type(stitchInput, "25100");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      expect(await screen.findByRole("alert")).toHaveTextContent(/past 100%/i);
      expect(mockUpdateSession).not.toHaveBeenCalled();
    });

    it("asks about a locked project the picker list does not carry", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      // A FINISHED project is excluded from the active-project picker but its Sessions
      // tab still logs against it -- exactly the project most likely to be over 100%.
      renderModal({
        lockedProjectId: "proj-finished",
        lockedProjectTotals: {
          chartName: "Winter Cottage",
          stitchesCompleted: 44000,
          totalStitches: 45000,
          parts: [],
        },
      });
      await waitForDialogFocus();

      await user.type(screen.getByLabelText(/stitch count/i), "2000");
      await user.click(getSaveButton());

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("Winter Cottage");
      expect(alert).toHaveTextContent("46,000");
      expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("re-asks after the stitch count changes rather than keeping a stale question", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({
        success: true,
        session: { id: "new-1" },
        brokenRecords: [],
      });
      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.type(stitchInput, "9000");
      await user.click(getSaveButton());
      expect(await screen.findByRole("alert")).toBeInTheDocument();

      await user.clear(stitchInput);
      await user.type(stitchInput, "100");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();

      await user.click(getSaveButton());
      await waitFor(() => {
        expect(mockCreateSession).toHaveBeenCalledWith(
          expect.objectContaining({ stitchCount: 100 }),
        );
      });
    });
  });

  describe("refused saves", () => {
    it("shows the server's reason when a new session is refused, and stays open with what was typed", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      mockCreateSession.mockResolvedValue({
        success: false,
        error: "Date cannot be in the future",
      });
      renderModal({ onOpenChange });

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      await user.type(screen.getByLabelText(/stitch count/i), "200");
      await user.click(getSaveButton());

      const { toast } = await import("sonner");
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Date cannot be in the future");
      });
      expect(onOpenChange).not.toHaveBeenCalledWith(false);
      expect(screen.getByLabelText(/stitch count/i)).toHaveValue(200);
      expect(screen.getByLabelText("Project")).toHaveTextContent("Autumn Sampler");
    });

    it("shows the server's reason when an edit is refused, and stays open with what was typed", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      mockUpdateSession.mockResolvedValue({
        success: false,
        error: "Changing the project for an existing session is not supported",
      });
      renderModal({ editSession, onOpenChange });
      await waitForDialogFocus();

      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.clear(stitchInput);
      await user.type(stitchInput, "275");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      const { toast } = await import("sonner");
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith(
          "Changing the project for an existing session is not supported",
        );
      });
      expect(onOpenChange).not.toHaveBeenCalledWith(false);
      expect(screen.getByLabelText(/stitch count/i)).toHaveValue(275);
    });
  });

  describe("a date later than today where Beth is (SES-002)", () => {
    // Far enough ahead that no clock running this test has reached it
    const FUTURE = "2999-01-02";

    it("refuses a new session typed for a later date, without asking the server", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      renderModal();

      await user.click(screen.getByText("Select a project..."));
      await user.click(screen.getByText("Autumn Sampler"));
      await user.type(screen.getByLabelText(/stitch count/i), "200");
      fireEvent.change(screen.getByLabelText("Date"), { target: { value: FUTURE } });
      await user.click(getSaveButton());

      const { toast } = await import("sonner");
      expect(toast.error).toHaveBeenCalledWith("Date cannot be in the future");
      expect(mockCreateSession).not.toHaveBeenCalled();
    });

    it("still saves an edit that leaves a date logged ahead of here as it was", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockUpdateSession.mockResolvedValue({ success: true, session: { id: "session-1" } });
      renderModal({ editSession: { ...editSession, date: FUTURE } });
      await waitForDialogFocus();

      const stitchInput = screen.getByLabelText(/stitch count/i);
      await user.clear(stitchInput);
      await user.type(stitchInput, "300");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => {
        expect(mockUpdateSession).toHaveBeenCalledWith(
          "session-1",
          expect.objectContaining({ date: FUTURE, stitchCount: 300 }),
        );
      });
    });
  });

  describe("time spent", () => {
    it("sends 2 hrs 15 min as 135 minutes on a new session", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      mockCreateSession.mockResolvedValue({ success: true, session: { id: "new-1" } });
      renderModal({ lockedProjectId: "proj-1" });

      await user.type(screen.getByLabelText(/stitch count/i), "200");
      await user.type(screen.getByLabelText("Hours"), "2");
      await user.type(screen.getByLabelText("Minutes"), "15");
      await user.click(getSaveButton());

      await waitFor(() => {
        expect(mockCreateSession).toHaveBeenCalledWith(
          expect.objectContaining({ timeSpentMinutes: 135 }),
        );
      });
    });
  });

  describe("opening one session after another", () => {
    const sessionWithPhoto = {
      ...editSession,
      id: "session-2",
      photoKey: "sessions/proj-1/second.jpg",
    };
    const imageUrls = {
      ...mockImageUrls,
      "sessions/proj-1/second.jpg": "https://r2.example.com/signed/second.jpg",
    };

    it("opens each session with its own photo, not the last one's preview", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      const { rerender } = renderModal({ editSession, imageUrls });
      await uploadPhoto(user, "sessions/proj-1/first.jpg");

      const base = {
        onOpenChange: vi.fn(),
        activeProjects: mockProjects,
        imageUrls,
      };
      rerender(<LogSessionModal {...base} isOpen={false} editSession={editSession} />);
      rerender(<LogSessionModal {...base} isOpen editSession={sessionWithPhoto} />);

      expect(await screen.findByAltText("Session photo")).toHaveAttribute(
        "src",
        "https://r2.example.com/signed/second.jpg",
      );
      expect(screen.queryByAltText("Session photo preview")).not.toBeInTheDocument();
    });

    it("opens a session with no photo showing none", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      const { rerender } = renderModal({ editSession: sessionWithPhoto, imageUrls });
      await uploadPhoto(user, "sessions/proj-1/replacement.jpg");

      const base = {
        onOpenChange: vi.fn(),
        activeProjects: mockProjects,
        imageUrls,
      };
      rerender(<LogSessionModal {...base} isOpen={false} editSession={sessionWithPhoto} />);
      rerender(
        <LogSessionModal {...base} isOpen editSession={{ ...editSession, id: "session-3" }} />,
      );

      expect(await screen.findByText("Add progress photo")).toBeInTheDocument();
      expect(screen.queryByAltText("Session photo preview")).not.toBeInTheDocument();
    });

    it("releases a photo preview when it is replaced and when the dialog closes", async () => {
      vi.useRealTimers();
      const user = userEvent.setup();
      const { rerender } = renderModal({ editSession });
      await uploadPhoto(user, "sessions/proj-1/first.jpg");
      await uploadPhoto(user, "sessions/proj-1/second.jpg");

      expect(mockRevokeObjectURL).toHaveBeenCalledWith("blob:preview-1");
      expect(mockRevokeObjectURL).not.toHaveBeenCalledWith("blob:preview-2");

      rerender(
        <LogSessionModal
          isOpen={false}
          onOpenChange={vi.fn()}
          activeProjects={mockProjects}
          imageUrls={mockImageUrls}
          editSession={editSession}
        />,
      );

      await waitFor(() => expect(mockRevokeObjectURL).toHaveBeenCalledWith("blob:preview-2"));
    });
  });

  describe("a session whose project is not in the picker", () => {
    it("names a finished project's session's project when edited from the sessions page", () => {
      renderModal({
        editSession: { ...editSession, projectId: "proj-done", projectName: "Finished Garden" },
      });

      expect(screen.getByLabelText("Project")).toHaveTextContent("Finished Garden");
      expect(screen.queryByText("Select a project...")).not.toBeInTheDocument();
    });
  });

  it("caps an over-logged project's percentage in the picker at 100%", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    renderModal({
      activeProjects: [
        {
          projectId: "proj-over",
          chartId: "chart-over",
          chartName: "Over-logged",
          coverThumbnailUrl: null,
          status: "IN_PROGRESS",
          stitchesCompleted: 27400,
          totalStitches: 20000,
          parts: [],
        },
      ],
    });

    await user.click(screen.getByText("Select a project..."));

    expect(screen.getByText("100% complete")).toBeInTheDocument();
    expect(screen.queryByText("137% complete")).toBeNull();
  });
});

describe("LogSessionModal — project list failed to load", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 3, 15, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("says the projects could not load instead of offering an empty picker", () => {
    renderModal({ activeProjects: [], projectsUnavailable: true });

    expect(screen.getByText("Couldn't load your projects")).toBeInTheDocument();
    expect(screen.queryByText("Select a project...")).not.toBeInTheDocument();
  });

  it("says the projects could not load inside the dropdown, not 'no matching projects'", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    renderModal({ activeProjects: [], projectsUnavailable: true });

    await user.click(screen.getByText("Couldn't load your projects"));

    expect(
      screen.getByText("Couldn't load your projects. Try refreshing the page."),
    ).toBeInTheDocument();
    expect(screen.queryByText("No matching projects")).not.toBeInTheDocument();
  });

  it("still says 'no matching projects' when the list genuinely loaded empty", async () => {
    vi.useRealTimers();
    const user = userEvent.setup();
    renderModal({ activeProjects: [] });

    await user.click(screen.getByText("Select a project..."));

    expect(screen.getByText("No matching projects")).toBeInTheDocument();
    expect(screen.queryByText(/couldn't load your projects/i)).not.toBeInTheDocument();
  });
});
