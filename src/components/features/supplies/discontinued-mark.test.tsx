import { describe, it, expect } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { DiscontinuedLine, DiscontinuedMark } from "./discontinued-mark";

describe("DiscontinuedMark", () => {
  it("shows the word and the note, exactly as stored, for a discontinued thread", () => {
    render(<DiscontinuedMark discontinued substituteNote="Usual swap: 3837 or 208" />);

    expect(screen.getByText("Discontinued")).toBeInTheDocument();
    expect(screen.getByText("Usual swap: 3837 or 208")).toBeInTheDocument();
  });

  it("shows the word alone when the thread has no note", () => {
    const { container } = render(<DiscontinuedMark discontinued substituteNote={null} />);

    expect(container).toHaveTextContent(/^Discontinued$/);
  });

  it("shows the word alone where only the word fits", () => {
    const { container } = render(
      <DiscontinuedMark discontinued substituteNote="Usual swap: 732" wordOnly />,
    );

    expect(container).toHaveTextContent(/^Discontinued$/);
  });

  it("shows nothing for a thread that is not discontinued, even one that keeps a note", () => {
    const { container } = render(
      <DiscontinuedMark discontinued={false} substituteNote="Usual swap: 732" />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it("lets a long note wrap rather than widen its row", () => {
    const note =
      "A substitute note of about a hundred and thirty characters, which runs well past the width of a phone screen.";
    render(<DiscontinuedMark discontinued substituteNote={note} />);

    const shown = screen.getByText(note);
    expect(shown).not.toHaveClass("truncate");
    expect(shown).not.toHaveClass("whitespace-nowrap");
    expect(shown).toHaveClass("break-words");
  });
});

describe("DiscontinuedLine", () => {
  it("puts the word and the note on a line of their own under a colour's name", () => {
    render(<DiscontinuedLine discontinued substituteNote="Usual swap: 3837 or 208" />);

    const word = screen.getByText("Discontinued");
    expect(word.parentElement).toHaveClass("flex-wrap");
    expect(screen.getByText("Usual swap: 3837 or 208").parentElement).toBe(word.parentElement);
  });

  it("adds nothing for a colour that is not discontinued, or carries no mark at all", () => {
    const { container: unmarked } = render(
      <DiscontinuedLine discontinued={false} substituteNote="Usual swap: 732" />,
    );
    const { container: noMark } = render(<DiscontinuedLine />);

    expect(unmarked).toBeEmptyDOMElement();
    expect(noMark).toBeEmptyDOMElement();
  });
});
