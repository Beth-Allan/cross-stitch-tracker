import { describe, expect, it } from "vitest";
import type { SharedPiece } from "@/types/shared-projects";
import { fabricPickerOptions, piecesOf } from "./shared-fabric";

const on = (id: string) => ({ id, name: id, stitchesWide: 64, stitchesHigh: 50, overCount: 2 });

const piece = (id: string, projects: string[], edges = [18, 27]): SharedPiece => ({
  id,
  name: id,
  brand: "Sample Brand",
  count: 28,
  type: "Evenweave",
  shortestEdgeInches: edges[0],
  longestEdgeInches: edges[1],
  projects: projects.map(on),
});
const spare = (id: string) => ({ id, name: id, count: 14, type: "Aida", brand: { name: "DMC" } });
const label = ({ brand, name, count }: { brand: string; name: string; count: number }) =>
  `${brand} ${name} ${count}`;

describe("fabricPickerOptions", () => {
  it("lists shared pieces first, naming who is on each, then the spare ones unmarked", () => {
    expect(
      fabricPickerOptions({
        shared: [piece("linen", ["Skull", "Marigolds"]), piece("white", ["Castle"], [0, 0])],
        spare: [spare("aida")],
        label,
      }),
    ).toEqual([
      {
        value: "linen",
        label: "Sample Brand linen 28",
        count: 28,
        sharedNote: 'Shared piece · 18" x 27" · with Skull and Marigolds',
      },
      {
        value: "white",
        label: "Sample Brand white 28",
        count: 28,
        sharedNote: "Shared piece · with Castle",
      },
      { value: "aida", label: "DMC aida 14", count: 14 },
    ]);
  });

  it("names the others on the project's own piece, and lists it once", () => {
    const options = fabricPickerOptions({
      shared: [piece("linen", ["Skull", "Guitar"])],
      spare: [spare("linen"), spare("aida")],
      label,
      projectId: "Guitar",
    });

    expect(options.map(({ value }) => value)).toEqual(["linen", "aida"]);
    expect(options[0].sharedNote).toBe('Shared piece · 18" x 27" · with Skull');
  });

  it("leaves the project's own piece as it is while nobody else is on it", () => {
    const options = fabricPickerOptions({
      shared: [piece("linen", ["Guitar"])],
      spare: [spare("aida"), spare("linen")],
      label,
      projectId: "Guitar",
    });

    expect(options).toEqual([
      { value: "aida", label: "DMC aida 14", count: 14 },
      { value: "linen", label: "DMC linen 14", count: 14 },
    ]);
  });
});

describe("piecesOf", () => {
  it("gives each piece once, in the order of the projects, skipping those with none", () => {
    const linen = piece("linen", ["Skull", "Guitar"]);
    const white = piece("white", ["Marigolds"]);

    expect(
      piecesOf([{ fabric: linen }, { fabric: null }, { fabric: white }, { fabric: linen }]),
    ).toEqual([linen, white]);
  });
});
