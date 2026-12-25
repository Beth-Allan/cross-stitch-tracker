import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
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

function openCalendar(input: HTMLElement, pointerType = "mouse") {
  fireEvent.pointerDown(input, { pointerType });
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
  it("closes the calendar once a day is clicked, keeping the day and the box's focus", () => {
    const { input, calendarCloses } = renderDateInput();

    openCalendar(input);
    pickDay(input, "2026-04-08");

    expect(calendarCloses).toHaveBeenCalledTimes(1);
    expect(input).toHaveValue("2026-04-08");
    expect(input).toHaveFocus();
  });

  it("stays put while a date is typed, which changes the value digit by digit", () => {
    const { input, calendarCloses } = renderDateInput();

    openCalendar(input);
    typeDate(input, "0002-04-15");
    typeDate(input, "0020-04-15");

    expect(calendarCloses).not.toHaveBeenCalled();
    expect(input).toHaveValue("0020-04-15");
  });

  it("closes the calendar when a day is clicked after typing", () => {
    const { input, calendarCloses } = renderDateInput();

    openCalendar(input);
    typeDate(input, "2026-04-01");
    pickDay(input, "2026-04-08");

    expect(calendarCloses).toHaveBeenCalledTimes(1);
  });

  it("leaves a touch screen's calendar open, where turning the month wheel changes the date", () => {
    const { input, calendarCloses } = renderDateInput();

    openCalendar(input, "touch");
    pickDay(input, "2026-03-15");

    expect(calendarCloses).not.toHaveBeenCalled();
    expect(input).toHaveValue("2026-03-15");
  });
});
