import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@/__tests__/test-utils";
import { DateInput } from "./date-input";

/** Safari shuts its calendar when the box loses focus, so a blur is what "the calendar closes" is here. */
function renderDateInput() {
  const calendarCloses = vi.fn();
  function Harness() {
    const [date, setDate] = useState("2026-04-15");
    return (
      <DateInput
        aria-label="Date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        onBlur={calendarCloses}
      />
    );
  }
  render(<Harness />);
  const input = screen.getByLabelText("Date");
  input.focus();
  return { input, calendarCloses };
}

function stubBrowser(vendor: string, maxTouchPoints: number) {
  vi.stubGlobal("navigator", { ...window.navigator, vendor, maxTouchPoints });
}

function pickDay(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } });
}

function typeDate(input: HTMLElement, value: string) {
  fireEvent.keyDown(input, { key: "0" });
  fireEvent.change(input, { target: { value } });
  fireEvent.keyUp(input, { key: "0" });
}

describe("DateInput", () => {
  beforeEach(() => stubBrowser("Apple Computer, Inc.", 0));
  afterEach(() => vi.unstubAllGlobals());

  it("closes the calendar once a day is clicked, keeping the day and the box's focus", () => {
    const { input, calendarCloses } = renderDateInput();

    pickDay(input, "2026-04-08");

    expect(calendarCloses).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue("2026-04-08");
    expect(input).toHaveFocus();
  });

  it("stays put while a date is typed, which changes the value digit by digit", () => {
    const { input, calendarCloses } = renderDateInput();

    typeDate(input, "0002-04-15");
    typeDate(input, "0020-04-15");

    expect(calendarCloses).not.toHaveBeenCalled();
    expect(input).toHaveValue("0020-04-15");
  });

  it("closes the calendar when a day is clicked after typing", () => {
    const { input, calendarCloses } = renderDateInput();

    typeDate(input, "2026-04-01");
    pickDay(input, "2026-04-08");

    expect(calendarCloses).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["an iPad, where turning the month wheel changes the date", "Apple Computer, Inc.", 5],
    ["Chrome, which closes its own and changes the date on arrow keys", "Google Inc.", 0],
  ])("leaves the calendar alone on %s", (_browser, vendor, maxTouchPoints) => {
    stubBrowser(vendor, maxTouchPoints);
    const { input, calendarCloses } = renderDateInput();

    pickDay(input, "2026-03-15");

    expect(calendarCloses).not.toHaveBeenCalled();
    expect(input).toHaveValue("2026-03-15");
  });
});
