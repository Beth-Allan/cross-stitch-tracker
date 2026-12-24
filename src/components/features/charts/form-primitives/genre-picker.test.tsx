import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor, userEvent } from "@/__tests__/test-utils";
import { GenrePicker } from "./genre-picker";

/**
 * Safari on macOS does not focus a button when it is clicked. On mousedown the
 * focused input blurs with `relatedTarget: null` — unless the button's mousedown
 * default was prevented, which keeps focus where it is. jsdom and userEvent model
 * the Chrome behaviour, so this replays Safari's sequence by hand.
 */
function safariClick(button: HTMLElement) {
  const focusKept = !fireEvent.mouseDown(button);
  if (!focusKept && document.activeElement instanceof HTMLElement) {
    fireEvent.focusOut(document.activeElement, { relatedTarget: null });
  }
  if (button.isConnected) {
    fireEvent.mouseUp(button);
    fireEvent.click(button);
  }
}

function renderPicker(onAddGenre = vi.fn().mockResolvedValue(undefined)) {
  render(
    <GenrePicker
      genres={[{ id: "g1", name: "Animal" }]}
      selectedIds={[]}
      onToggle={vi.fn()}
      onAddGenre={onAddGenre}
    />,
  );
  return { onAddGenre };
}

describe("GenrePicker", () => {
  it("adds a typed genre when Add is clicked in Safari", async () => {
    const { onAddGenre } = renderPicker();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "+ Add" }));
    await user.type(screen.getByLabelText("New genre name"), "Dragons");
    safariClick(screen.getByRole("button", { name: "Add" }));

    await waitFor(() => expect(onAddGenre).toHaveBeenCalledWith("Dragons"));
  });

  it("adds a typed genre when Enter is pressed", async () => {
    const { onAddGenre } = renderPicker();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "+ Add" }));
    await user.type(screen.getByLabelText("New genre name"), "Dragons{Enter}");

    expect(onAddGenre).toHaveBeenCalledWith("Dragons");
  });

  it("closes the input without adding when focus leaves the picker", async () => {
    const { onAddGenre } = renderPicker();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "+ Add" }));
    await user.type(screen.getByLabelText("New genre name"), "Dragons");
    fireEvent.focusOut(screen.getByLabelText("New genre name"), { relatedTarget: null });

    expect(screen.queryByLabelText("New genre name")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+ Add" })).toBeInTheDocument();
    expect(onAddGenre).not.toHaveBeenCalled();
  });

  it("keeps the input open with the typed name when adding fails", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const refusal = new Error("A genre with that name already exists");
    const { onAddGenre } = renderPicker(vi.fn().mockRejectedValue(refusal));
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "+ Add" }));
    await user.type(screen.getByLabelText("New genre name"), "Animal{Enter}");

    expect(onAddGenre).toHaveBeenCalledWith("Animal");
    await waitFor(() => expect(consoleError).toHaveBeenCalledWith("Add genre failed:", refusal));
    await waitFor(() => expect(screen.getByLabelText("New genre name")).toBeEnabled());
    expect(screen.getByLabelText("New genre name")).toHaveValue("Animal");
    consoleError.mockRestore();
  });

  describe("when adding fails", () => {
    beforeEach(() => {
      vi.spyOn(console, "error").mockImplementation(() => {});
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });

    async function failToAdd(typed: string, refusal: string) {
      renderPicker(vi.fn().mockRejectedValue(new Error(refusal)));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "+ Add" }));
      await user.type(screen.getByLabelText("New genre name"), `${typed}{Enter}`);
      const message = await screen.findByRole("alert");
      return { user, message };
    }

    it("says a genre already on the list is there, spelled as the list has it", async () => {
      const { message } = await failToAdd("animal", "A genre with that name already exists");

      expect(message).toHaveTextContent("'Animal' is already on the list.");
      expect(screen.getByLabelText("New genre name")).toHaveAccessibleDescription(
        "'Animal' is already on the list.",
      );
    });

    it("gives the reason it was refused when the name is not on the list", async () => {
      const { message } = await failToAdd("Dragons", "Genre name too long");

      expect(message).toHaveTextContent("Genre name too long");
    });

    it("clears the message as soon as the name is changed", async () => {
      const { user } = await failToAdd("Animal", "A genre with that name already exists");
      await waitFor(() => expect(screen.getByLabelText("New genre name")).toBeEnabled());

      await user.type(screen.getByLabelText("New genre name"), "s");

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("does not bring the message back when the box is closed and opened again", async () => {
      const { user } = await failToAdd("Animal", "A genre with that name already exists");
      await waitFor(() => expect(screen.getByLabelText("New genre name")).toBeEnabled());

      await user.type(screen.getByLabelText("New genre name"), "{Escape}");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "+ Add" }));

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });
});
