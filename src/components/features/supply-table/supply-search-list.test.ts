import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from "vitest";
import { SupplySearchList } from "./supply-search-list";
import type { SupplySearchResult } from "./types";
import { DMC_LINE } from "@/__tests__/mocks";

function supply(overrides: Partial<SupplySearchResult> = {}): SupplySearchResult {
  const type = overrides.type ?? "THREAD";
  return {
    id: "t-310",
    type,
    code: "310",
    name: "Black",
    brandName: "DMC",
    lineName: null,
    brandId: "brand-dmc",
    hexColor: "#000000",
    line: type === "THREAD" ? DMC_LINE : null,
    ...overrides,
  };
}

const BLACK = supply();
const NAVY = supply({ id: "t-336", code: "336", name: "Navy Blue" });
const WEEKS = { brandName: "Weeks Dye Works", brandId: "brand-weeks" };
const WEEKS_NAVY = supply({ id: "w-1306", code: "1306", name: "Navy", ...WEEKS });
const LACE = supply({ id: "w-1098", code: "1098", name: "Queen Anne\u2019s Lace", ...WEEKS });
const BRAID = supply({
  id: "k-002",
  code: "002",
  name: "Gold",
  brandName: "Kreinik",
  brandId: "brand-kreinik",
  lineName: "Very Fine #4 Braid",
});
const BEAD = supply({
  id: "b-1",
  type: "BEAD",
  code: "03100",
  name: "Black Ash",
  brandName: "Mill Hill",
  brandId: "brand-mh",
});

describe("SupplySearchList", () => {
  let fetchMock: Mock;
  let list: SupplySearchList;

  function serverHas(...items: SupplySearchResult[]) {
    fetchMock.mockImplementation(async () => Response.json(items));
  }

  const idsFor = async (query: string, type: SupplySearchResult["type"] = "THREAD") =>
    (await list.search(type, query)).map((item) => item.id);

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    serverHas(BLACK, NAVY, WEEKS_NAVY, LACE, BRAID, BEAD);
    list = new SupplySearchList();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe("loading", () => {
    it("asks the server once, however many searches follow", async () => {
      list.prepare();
      await list.search("THREAD", "3");
      await list.search("THREAD", "31");
      await list.search("BEAD", "black");

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledWith("/api/supplies/search-list", { cache: "no-store" });
    });

    it("fails the search when the list cannot be loaded, and asks again at the next", async () => {
      fetchMock.mockRejectedValueOnce(new Error("offline"));
      await expect(list.search("THREAD", "310")).rejects.toThrow("offline");

      expect(await idsFor("310")).toEqual(["t-310"]);
    });

    it("fails the search when the server refuses it", async () => {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));

      await expect(list.search("THREAD", "310")).rejects.toThrow("401");
    });

    it("keeps a failed early load quiet: the search that needs it says so", async () => {
      fetchMock.mockRejectedValueOnce(new Error("offline"));
      list.prepare();
      await vi.advanceTimersByTimeAsync(0);

      expect(await idsFor("310")).toEqual(["t-310"]);
    });
  });

  describe("matching", () => {
    it("finds part of a number or part of a name, of the chosen type only", async () => {
      expect(await idsFor("31")).toEqual(["t-310"]);
      expect(await idsFor("BLACK")).toEqual(["t-310"]);
      expect(await idsFor("black", "BEAD")).toEqual(["b-1"]);
    });

    it("ignores a space before or after the text", async () => {
      expect(await idsFor(" 310 ")).toEqual(["t-310"]);
    });

    it("finds a name printed with a curly apostrophe by typing a straight one", async () => {
      expect(await idsFor("queen anne's")).toEqual(["w-1098"]);
    });

    it("finds a brand typed with the name or the number", async () => {
      expect(await idsFor("Weeks Navy")).toEqual(["w-1306"]);
      expect(await idsFor("weeks 1098")).toEqual(["w-1098"]);
    });

    it("finds a brand or a line typed alone", async () => {
      expect(await idsFor("weeks")).toEqual(["w-1098", "w-1306"]);
      expect(await idsFor("braid")).toEqual(["k-002"]);
    });

    it("leaves brands out while a number or a name matches", async () => {
      serverHas(supply({ id: "t-740", code: "740", name: "Tangerine Works" }), WEEKS_NAVY);

      expect(await idsFor("works")).toEqual(["t-740"]);
    });
  });

  it("lists by number, smallest first, whatever order the server sent", async () => {
    serverHas(
      supply({ id: "t-3761", code: "3761", name: "Sky" }),
      supply({ id: "t-500", code: "500", name: "Skylight" }),
    );

    expect(await idsFor("sky")).toEqual(["t-500", "t-3761"]);
  });

  describe("a supply made here", () => {
    const MADE = supply({ id: "t-new", code: "311", name: "My Blue" });

    it("is found at once, in its place by number, without asking the server again", async () => {
      await list.search("THREAD", "3");
      list.add(MADE);

      expect(await idsFor("blue")).toEqual(["t-new", "t-336"]);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("is found when it was made while the list was still on its way", async () => {
      list.prepare();
      list.add(MADE);

      expect(await idsFor("my blue")).toEqual(["t-new"]);
    });

    it("is listed once when a later load brings it too", async () => {
      await list.search("THREAD", "3");
      list.add(MADE);
      serverHas(BLACK, MADE);
      vi.advanceTimersByTime(60_000);
      await list.search("THREAD", "nothing like this");

      expect(await idsFor("my blue")).toEqual(["t-new"]);
    });
  });

  describe("a supply made somewhere else since the list was loaded", () => {
    it("is found: the list is loaded again before saying there is no match", async () => {
      await list.search("THREAD", "310");
      serverHas(BLACK, supply({ id: "t-else", code: "B5200", name: "Snow White" }));
      vi.advanceTimersByTime(60_000);

      expect(await idsFor("snow")).toEqual(["t-else"]);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("is found among other matches, once the page is prepared again", async () => {
      await list.search("THREAD", "navy");
      serverHas(NAVY, supply({ id: "t-harbour", code: "9001", name: "Harbour Navy" }));
      vi.advanceTimersByTime(60_000);
      list.prepare();

      expect(await idsFor("navy")).toEqual(["t-336", "t-harbour"]);
    });

    it("is not looked for when the list has only just been loaded", async () => {
      await list.search("THREAD", "navy");
      list.prepare();
      await list.search("THREAD", "navy");

      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("leaves the search working from the list it has when loading again fails", async () => {
      await list.search("THREAD", "navy");
      vi.advanceTimersByTime(60_000);
      fetchMock.mockRejectedValueOnce(new Error("offline"));
      list.prepare();

      expect(await idsFor("310")).toEqual(["t-310"]);
    });

    it("answers from the list it has when loading again for a search with no match fails", async () => {
      await list.search("THREAD", "navy");
      vi.advanceTimersByTime(60_000);
      fetchMock.mockRejectedValueOnce(new Error("offline"));

      expect(await idsFor("zzz")).toEqual([]);
    });

    it("does not load again for each letter of a search with no match", async () => {
      await list.search("THREAD", "310");
      vi.advanceTimersByTime(60_000);
      await list.search("THREAD", "zz");
      await list.search("THREAD", "zzz");

      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });
});
