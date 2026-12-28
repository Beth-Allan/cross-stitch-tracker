import { describe, expect, it } from "vitest";
import { renderHook } from "@/__tests__/test-utils";
import { useSteadyImageUrl } from "./use-steady-image-url";

function signed(key: string, date: string) {
  return `https://r2.example.com/${key}?X-Amz-Date=${date}&X-Amz-Expires=3600&X-Amz-Signature=${date}`;
}

function afterRefresh(before: string | null, after: string | null) {
  const { result, rerender } = renderHook(({ url }) => useSteadyImageUrl(url), {
    initialProps: { url: before },
  });
  rerender({ url: after });
  return result.current;
}

describe("useSteadyImageUrl", () => {
  const first = signed("covers/fox.jpg", "20261228T120000Z");

  it("keeps the address it has when a refresh signs the same picture again", () => {
    expect(afterRefresh(first, signed("covers/fox.jpg", "20261228T122959Z"))).toBe(first);
  });

  it("takes the new address once the old one is half way to expiring", () => {
    const renewed = signed("covers/fox.jpg", "20261228T123000Z");
    expect(afterRefresh(first, renewed)).toBe(renewed);
  });

  it.each([
    ["another picture", signed("covers/owl.jpg", "20261228T120100Z")],
    ["an address with no signing date", "https://r2.example.com/covers/fox.jpg"],
    ["no picture", null],
  ])("changes at once to %s", (_case, next) => {
    expect(afterRefresh(first, next)).toBe(next);
  });

  it("shows a picture that arrives where there was none", () => {
    expect(afterRefresh(null, first)).toBe(first);
  });
});
