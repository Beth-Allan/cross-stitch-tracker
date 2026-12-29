import { describe, expect, it, vi } from "vitest";
import { render, screen, userEvent } from "@/__tests__/test-utils";
import { ShoppingListTab } from "./shopping-list-tab";
import type { ShoppingSupplyNeed } from "@/types/dashboard";

vi.mock("@/components/features/supplies/color-swatch", () => ({
  ColorSwatch: () => <span data-testid="swatch" />,
}));

function createNeed(overrides: Partial<ShoppingSupplyNeed> = {}): ShoppingSupplyNeed {
  return {
    junctionId: "jt-1",
    supplyId: "s-1",
    brandName: "DMC",
    lineName: null,
    code: "310",
    colorName: "Black",
    hexColor: "#000000",
    quantityRequired: 3,
    quantityAcquired: 1,
    unit: "skeins",
    projectId: "p1",
    projectName: "Forest Sampler",
    ...overrides,
  };
}

const unknownLine = createNeed({
  junctionId: "jt-u",
  brandName: "Kreinik",
  lineName: null,
  code: "001",
  colorName: "Silver",
  quantityRequired: null,
  quantityAcquired: 0,
});

describe("ShoppingListTab", () => {
  it("lists what is still short on a known need", () => {
    render(
      <ShoppingListTab
        threads={[createNeed(), createNeed({ junctionId: "jt-2", quantityAcquired: 3 })]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
      />,
    );

    expect(screen.getByText("1 item to buy")).toBeInTheDocument();
    expect(screen.getByText("2 skeins")).toBeInTheDocument();
  });

  it("names a several-line brand's line between the brand and the code, and a one-line brand as before", () => {
    render(
      <ShoppingListTab
        threads={[
          createNeed(),
          createNeed({
            junctionId: "jt-k",
            brandName: "Kreinik",
            lineName: "Very Fine #4 Braid",
            code: "002",
            colorName: "Gold",
          }),
        ]}
        beads={[
          createNeed({
            junctionId: "jb-g",
            brandName: "Mill Hill",
            lineName: "Glass Seed",
            code: "00557",
            colorName: "Gold",
          }),
        ]}
        specialty={[]}
        fabrics={[]}
      />,
    );

    expect(screen.getByText("Kreinik · Very Fine #4 Braid 002 Gold")).toBeInTheDocument();
    expect(screen.getByText("Mill Hill · Glass Seed 00557 Gold")).toBeInTheDocument();
    expect(screen.getByText("DMC 310 Black")).toBeInTheDocument();
  });

  it("marks a discontinued bead with the word and its note, and still lists it to buy", () => {
    render(
      <ShoppingListTab
        threads={[createNeed()]}
        beads={[
          createNeed({
            junctionId: "jb-1",
            brandName: "Mill Hill",
            code: "00123",
            colorName: "Red",
            unit: "packs",
          }),
          createNeed({
            junctionId: "jb-02044",
            brandName: "Mill Hill",
            code: "02044",
            colorName: "Allspice",
            discontinued: true,
            substituteNote: "Try 02038",
            quantityRequired: 1,
            quantityAcquired: 0,
            unit: "packs",
          }),
        ]}
        specialty={[]}
        fabrics={[]}
      />,
    );

    expect(screen.getByText("3 items to buy")).toBeInTheDocument();
    expect(screen.getAllByText("Discontinued")).toHaveLength(1);
    expect(screen.getByText("Try 02038")).toBeInTheDocument();
  });

  it("marks a discontinued thread with the word and its note, and still lists it to buy", () => {
    render(
      <ShoppingListTab
        threads={[
          createNeed(),
          createNeed({
            junctionId: "jt-3887",
            code: "3887",
            colorName: "Ultra Light Lavender",
            discontinued: true,
            substituteNote: "Usual swap: 3837 or 208",
            quantityRequired: 2,
            quantityAcquired: 0,
          }),
        ]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
      />,
    );

    expect(screen.getByText("2 items to buy")).toBeInTheDocument();
    expect(screen.getAllByText("Discontinued")).toHaveLength(1);
    expect(screen.getByText("Usual swap: 3837 or 208")).toBeInTheDocument();
  });

  it("keeps the swatch for a colour with no published value, so the row shows its empty state", () => {
    render(
      <ShoppingListTab
        threads={[createNeed({ hexColor: null })]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
      />,
    );
    expect(screen.getByTestId("swatch")).toBeInTheDocument();
  });

  it("shows no swatch on a fabric row, because fabric is not a colour that went unpublished", () => {
    render(
      <ShoppingListTab
        threads={[]}
        beads={[]}
        specialty={[]}
        fabrics={[
          {
            projectId: "p1",
            projectName: "Forest Sampler",
            stitchesWide: 100,
            stitchesHigh: 80,
            hasFabric: false,
            fabricName: null,
          },
        ]}
      />,
    );
    expect(screen.getByText("Fabric for Forest Sampler")).toBeInTheDocument();
    expect(screen.queryByTestId("swatch")).not.toBeInTheDocument();
  });

  describe("a thread line whose need is unknown (THR-011)", () => {
    it("is on the list, with Unknown as its quantity", () => {
      render(<ShoppingListTab threads={[unknownLine]} beads={[]} specialty={[]} fabrics={[]} />);

      expect(screen.getByText("Kreinik 001 Silver")).toBeInTheDocument();
      expect(screen.getByText("Unknown")).toBeInTheDocument();
      expect(screen.getByText("1 item to buy")).toBeInTheDocument();
    });

    it("stays on the list after skeins were bought against it", () => {
      render(
        <ShoppingListTab
          threads={[{ ...unknownLine, quantityAcquired: 5 }]}
          beads={[]}
          specialty={[]}
          fabrics={[]}
        />,
      );

      expect(screen.getByText("Unknown")).toBeInTheDocument();
      expect(screen.queryByText(/All supplies acquired/)).not.toBeInTheDocument();
    });

    it("keeps the list from reading all-acquired when every known line is in hand", () => {
      render(
        <ShoppingListTab
          threads={[createNeed({ quantityAcquired: 3 }), unknownLine]}
          beads={[]}
          specialty={[]}
          fabrics={[]}
        />,
      );

      expect(screen.getByText("1 item to buy")).toBeInTheDocument();
      expect(screen.queryByText(/All supplies acquired/)).not.toBeInTheDocument();
    });
  });

  it("keeps a colour on the list while more may be needed, never as a figure below 0", () => {
    const soFar = "2 of its 3 parts counted. More may be needed.";
    render(
      <ShoppingListTab
        threads={[
          createNeed({ soFar }),
          createNeed({ junctionId: "jt-2", code: "321", quantityAcquired: 5, soFar }),
        ]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
      />,
    );

    expect(screen.getByText("2 skeins so far")).toBeInTheDocument();
    expect(screen.getByText("0 skeins so far")).toBeInTheDocument();
    expect(screen.getAllByText(soFar)).toHaveLength(2);
  });

  it("brings a colour ticked off so far back unticked when its need grows", async () => {
    const soFar = "2 of its 3 parts counted. More may be needed.";
    const list = (quantityRequired: number) => (
      <ShoppingListTab
        threads={[createNeed({ quantityRequired, quantityAcquired: 0, soFar })]}
        beads={[]}
        specialty={[]}
        fabrics={[]}
      />
    );
    const { rerender } = render(list(2));
    await userEvent.click(screen.getByRole("button", { name: /310/ }));
    expect(screen.getByRole("button", { name: /310/ })).toHaveAttribute("aria-pressed", "true");

    rerender(list(5));

    expect(screen.getByRole("button", { name: /310/ })).toHaveAttribute("aria-pressed", "false");
  });
});
