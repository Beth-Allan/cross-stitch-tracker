import { describe, it, expect } from "vitest";
import { searchText } from "./search-text";

describe("searchText", () => {
  it("drops the space around the text and its capitals", () => {
    expect(searchText("  Navy Blue ")).toBe("navy blue");
  });

  it("reads a curly apostrophe as the straight one a keyboard types", () => {
    expect(searchText("Queen Anne\u2019s Lace")).toBe("queen anne's lace");
    expect(searchText("Queen Anne\u2018s Lace")).toBe("queen anne's lace");
  });
});
