"use client";

import { useRef } from "react";
import { Input } from "@/components/ui/input";

/** Safari on a Mac: an iPad gives the same vendor, and sometimes a Mac's name, but has a touch screen. */
function isMacSafari(): boolean {
  return navigator.vendor.startsWith("Apple") && !navigator.maxTouchPoints;
}

/**
 * A native date box whose calendar closes once a day is clicked. Safari on a Mac leaves its
 * calendar open after a pick and shuts it only when the box loses focus. It reports nothing when
 * the day clicked is the one already chosen, so that click still leaves the calendar open.
 */
export function DateInput({
  onKeyDown,
  onKeyUp,
  onBlur,
  onChange,
  ...props
}: Omit<React.ComponentProps<"input">, "type">) {
  const keyIsDown = useRef(false);

  return (
    <Input
      {...props}
      type="date"
      onKeyDown={(e) => {
        keyIsDown.current = true;
        onKeyDown?.(e);
      }}
      onKeyUp={(e) => {
        keyIsDown.current = false;
        onKeyUp?.(e);
      }}
      onBlur={(e) => {
        // A key released in another window never reports its keyup here
        keyIsDown.current = false;
        onBlur?.(e);
      }}
      onChange={(e) => {
        onChange?.(e);
        // Typing changes the date on every digit, so a change with a key down is not a pick
        if (keyIsDown.current || !isMacSafari()) return;
        const input = e.currentTarget;
        input.blur();
        // Focus alone does not reopen the calendar, and Tab carries on from this box
        input.focus();
      }}
    />
  );
}
