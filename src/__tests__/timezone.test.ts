import { expect, it } from "vitest";

it("runs the suite west of UTC, so a display that reads a date in the local zone fails on CI too", () => {
  const storedCalendarDate = new Date("2026-01-15T00:00:00.000Z");

  expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("America/Edmonton");
  expect(storedCalendarDate.getDate()).toBe(14);
});
