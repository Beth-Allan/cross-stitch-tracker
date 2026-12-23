import { useState, type ComponentProps } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, within } from "@/__tests__/test-utils";
import { supplyCatalogPage } from "@/lib/utils/supply-catalog-page";
import { SupplyTableView } from "./supply-table-view";

const COLUMNS = [
  {
    key: "code",
    label: "CODE",
    sortable: true,
    accessor: (item: { colorCode?: string; productCode?: string }) =>
      item.colorCode ?? item.productCode ?? "",
  },
  {
    key: "name",
    label: "NAME",
    sortable: true,
    accessor: (item: { colorName: string }) => item.colorName,
  },
  {
    key: "brand",
    label: "BRAND",
    sortable: true,
    accessor: (item: { brand: { name: string } }) => item.brand.name,
  },
];

const ITEMS = [
  {
    id: "t1",
    colorCode: "310",
    colorName: "Black",
    hexColor: "#000000",
    brand: { name: "DMC" },
  },
  {
    id: "t2",
    colorCode: "blanc",
    colorName: "White",
    hexColor: "#FFFFFF",
    brand: { name: "DMC" },
  },
  {
    id: "t3",
    productCode: "E168",
    colorName: "Silver Metallic",
    hexColor: "#C0C0C0",
    brand: { name: "DMC" },
  },
];

type TableProps = ComponentProps<typeof SupplyTableView>;

/** Stands in for the page, which hands the table its rows already in the order the header asks for. */
function ServedTable({ items, ...props }: Omit<TableProps, "sort" | "onSort">) {
  const [sort, setSort] = useState<TableProps["sort"]>({ key: "code", dir: "asc" });
  const { ids } = supplyCatalogPage(
    items.map((item) => ({
      id: item.id,
      code: item.colorCode ?? item.productCode ?? "",
      name: item.colorName,
      brandId: item.brand.name,
      brandName: item.brand.name,
      lineName: null,
      colorFamily: null,
    })),
    {
      tab: "threads",
      brand: "",
      family: null,
      q: "",
      sort: sort.key === "name" ? "name" : "code",
      dir: sort.dir,
      page: 1,
    },
  );
  return (
    <SupplyTableView
      {...props}
      items={ids.map((id) => items.find((item) => item.id === id)!)}
      sort={sort}
      onSort={(key) =>
        setSort((prev) => ({ key, dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc" }))
      }
    />
  );
}

describe("SupplyTableView", () => {
  const defaultProps = {
    items: ITEMS,
    columns: COLUMNS,
    onEdit: vi.fn(),
    onDelete: vi.fn(),
    sort: { key: "code", dir: "asc" as const },
    onSort: vi.fn(),
  };

  it("renders desktop table hidden on mobile and mobile cards hidden on desktop", () => {
    const { container } = render(<SupplyTableView {...defaultProps} />);

    const desktopTable = container.querySelector(".hidden.md\\:block");
    expect(desktopTable).toBeInTheDocument();

    const mobileCards = container.querySelector(".md\\:hidden");
    expect(mobileCards).toBeInTheDocument();
  });

  it("renders all items in both desktop table and mobile cards", () => {
    render(<SupplyTableView {...defaultProps} />);

    // Each name appears twice: once in table, once in mobile card
    expect(screen.getAllByText("Black")).toHaveLength(2);
    expect(screen.getAllByText("White")).toHaveLength(2);
    expect(screen.getAllByText("Silver Metallic")).toHaveLength(2);
  });

  it("mobile cards show code and brand info", () => {
    render(<SupplyTableView {...defaultProps} />);

    // Codes appear in both views
    expect(screen.getAllByText("310")).toHaveLength(2);
    expect(screen.getAllByText("blanc")).toHaveLength(2);
    expect(screen.getAllByText("E168")).toHaveLength(2);
  });

  it("mobile cards have edit and delete buttons with proper aria-labels", () => {
    render(<SupplyTableView {...defaultProps} />);

    // 3 items × 2 views = 6 edit buttons, 6 delete buttons
    const editButtons = screen.getAllByLabelText(/^Edit /);
    expect(editButtons).toHaveLength(6);

    const deleteButtons = screen.getAllByLabelText(/^Delete /);
    expect(deleteButtons).toHaveLength(6);
  });

  it("mobile card edit and delete buttons call handlers", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<SupplyTableView {...defaultProps} onEdit={onEdit} onDelete={onDelete} />);

    // Get all edit buttons — mobile ones don't have md:opacity-40
    const editButtons = screen.getAllByLabelText("Edit 310");
    // Click the last one (mobile card)
    fireEvent.click(editButtons[editButtons.length - 1]);
    expect(onEdit).toHaveBeenCalledWith("t1");

    const deleteButtons = screen.getAllByLabelText("Delete 310");
    fireEvent.click(deleteButtons[deleteButtons.length - 1]);
    expect(onDelete).toHaveBeenCalledWith("t1");
  });

  it("mobile cards have min-h-11 touch targets on action buttons", () => {
    render(<SupplyTableView {...defaultProps} />);

    const editButtons = screen.getAllByLabelText("Edit 310");
    for (const btn of editButtons) {
      expect(btn.className).toContain("min-h-11");
      expect(btn.className).toContain("min-w-11");
    }
  });

  it("renders empty state in both views when no items", () => {
    render(<SupplyTableView {...defaultProps} items={[]} />);

    expect(screen.getAllByText("No items to display")).toHaveLength(2);
  });

  it("sorts items and reflects in both desktop and mobile views", () => {
    render(<ServedTable {...defaultProps} />);

    // Click NAME header to sort by name ascending
    const nameHeader = screen.getByRole("columnheader", { name: /name/i });
    fireEvent.click(nameHeader);

    // Both views should reflect the sorted order
    const rows = screen.getAllByRole("row");
    // header + 3 data rows
    expect(rows).toHaveLength(4);
    expect(
      screen.getAllByText(/^(Black|Silver Metallic|White)$/).map((n) => n.textContent),
    ).toEqual(["Black", "Silver Metallic", "White", "Black", "Silver Metallic", "White"]);
  });

  describe("the CODE column's order", () => {
    const kreinikItems = ["100", "002V", "Blanc", "002", "5505", "002HL"].map((code) => ({
      id: code,
      colorCode: code,
      colorName: `Colour ${code}`,
      hexColor: null,
      brand: { name: "Kreinik" },
    }));

    function codesInTableOrder() {
      return screen
        .getAllByRole("row")
        .slice(1)
        .map((row) => row.querySelectorAll("td")[1]?.textContent);
    }

    it("leaves the rows in the order it is given, since they are one page of many", () => {
      render(<SupplyTableView {...defaultProps} items={kreinikItems} />);

      expect(codesInTableOrder()).toEqual(["100", "002V", "Blanc", "002", "5505", "002HL"]);
    });

    it("sorts suffixed codes among the numbers, text codes last", () => {
      render(<ServedTable {...defaultProps} items={kreinikItems} />);

      expect(codesInTableOrder()).toEqual(["002", "002HL", "002V", "100", "5505", "Blanc"]);
    });

    it("reverses that order exactly when the CODE header is clicked", () => {
      render(<ServedTable {...defaultProps} items={kreinikItems} />);

      fireEvent.click(screen.getByRole("columnheader", { name: /code/i }));

      expect(codesInTableOrder()).toEqual(["Blanc", "5505", "100", "002V", "002HL", "002"]);
    });
  });

  describe("the discontinued mark", () => {
    const marked = {
      id: "t9",
      colorCode: "3887",
      colorName: "Very Dark Lavender",
      hexColor: null,
      brand: { name: "DMC" },
      discontinued: true,
      substituteNote: "Usual swap: 3837 or 208",
    };

    it("shows the word and the note beside the name, in the table and on the phone card", () => {
      const { container } = render(
        <SupplyTableView {...defaultProps} items={[...ITEMS, marked]} />,
      );

      const table = container.querySelector("table")!;
      const cards = container.querySelector(".md\\:hidden")!;
      for (const view of [table, cards]) {
        expect(within(view as HTMLElement).getByText("Discontinued")).toBeInTheDocument();
        expect(
          within(view as HTMLElement).getByText("Usual swap: 3837 or 208"),
        ).toBeInTheDocument();
      }
    });

    it("puts the mark in the name cell, not beside the code or the brand", () => {
      render(<SupplyTableView {...defaultProps} items={[marked]} />);

      const row = screen.getAllByRole("row")[1];
      const nameCell = within(row).getAllByRole("cell")[2];
      expect(nameCell).toHaveTextContent("Very Dark Lavender");
      expect(nameCell).toHaveTextContent("Discontinued");
      expect(nameCell).toHaveTextContent("Usual swap: 3837 or 208");
    });

    it("hides a kept note while the thread is unmarked", () => {
      render(<SupplyTableView {...defaultProps} items={[{ ...marked, discontinued: false }]} />);

      expect(screen.queryByText("Discontinued")).not.toBeInTheDocument();
      expect(screen.queryByText("Usual swap: 3837 or 208")).not.toBeInTheDocument();
    });

    it("keeps the phone card's top row as it was, putting the mark on a row of its own", () => {
      const { container } = render(
        <SupplyTableView {...defaultProps} items={[...ITEMS, marked]} />,
      );

      const cards = container.querySelector(".md\\:hidden")!;
      const nameRows = cards.querySelectorAll(".min-w-0.flex-1 > div:first-child");
      for (const row of nameRows) {
        expect(row).toHaveClass("flex", "items-center", "gap-2");
        expect(row).not.toHaveClass("flex-wrap");
        expect(row).not.toHaveTextContent("Discontinued");
      }
      expect(within(cards as HTMLElement).getByText("Discontinued")).toBeInTheDocument();
    });

    it("leaves an unmarked row exactly as it was", () => {
      render(<SupplyTableView {...defaultProps} />);

      expect(screen.queryByText("Discontinued")).not.toBeInTheDocument();
      const row = screen.getAllByRole("row")[1];
      expect(within(row).getAllByRole("cell")[2]).toHaveTextContent(/^Black$/);
    });
  });

  it("desktop table has sr-only caption", () => {
    render(<SupplyTableView {...defaultProps} />);

    expect(screen.getByText("Supply catalog items")).toBeInTheDocument();
  });
});
