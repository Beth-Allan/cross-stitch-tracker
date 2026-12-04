import { describe, expect, it } from "vitest";
import { render, screen } from "@/__tests__/test-utils";
import { ColorSwatch } from "./color-swatch";

describe("ColorSwatch", () => {
  it("fills with the colour and stays out of the accessibility tree", () => {
    const { container } = render(<ColorSwatch hexColor="#B22222" />);
    const swatch = container.firstElementChild as HTMLElement;

    expect(swatch.style.backgroundColor).toBe("rgb(178, 34, 34)");
    expect(swatch).toHaveAttribute("aria-hidden", "true");
  });

  describe("a colour with no published value", () => {
    it("is named for screen readers, since the empty ring is the only sign", () => {
      render(<ColorSwatch hexColor={null} />);

      expect(screen.getByRole("img", { name: "No published colour" })).toBeInTheDocument();
    });

    it("draws the ring with no fill", () => {
      render(<ColorSwatch hexColor={null} />);
      const swatch = screen.getByRole("img", { name: "No published colour" });

      expect(swatch.style.backgroundColor).toBe("");
      expect(swatch).toHaveClass("ring-1", "ring-border");
    });

    it("keeps the size it was asked for", () => {
      render(<ColorSwatch hexColor={null} size="lg" />);

      expect(screen.getByRole("img", { name: "No published colour" })).toHaveClass("h-12", "w-12");
    });
  });
});
