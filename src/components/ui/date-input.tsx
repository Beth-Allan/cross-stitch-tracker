"use client";

import { useRef } from "react";
import { Input } from "@/components/ui/input";

/**
 * A native date box whose calendar closes once a day is clicked. Safari on a Mac leaves its
 * calendar open after a pick and shuts it only when the box loses focus.
 */
export function DateInput({
  onPointerDown,
  onKeyDown,
  onKeyUp,
  onBlur,
  onChange,
  ...props
}: Omit<React.ComponentProps<"input">, "type">) {
  const openedByMouse = useRef(false);
  const keyIsDown = useRef(false);

  return (
    <Input
      {...props}
      type="date"
      onPointerDown={(e) => {
        openedByMouse.current = e.pointerType === "mouse";
        onPointerDown?.(e);
      }}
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
        // Typing changes the date on every digit, and a touch calendar changes it as its month
        // wheel turns, so neither means a day has been chosen
        if (!openedByMouse.current || keyIsDown.current) return;
        const input = e.currentTarget;
        input.blur();
        // Focus alone does not reopen the calendar, and Tab carries on from this box
        input.focus();
      }}
    />
  );
}
