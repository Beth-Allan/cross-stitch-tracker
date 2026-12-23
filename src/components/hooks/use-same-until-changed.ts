"use client";

import { useState } from "react";

/**
 * Keeps the first copy of a server-sent value until its contents differ. Every server refresh
 * delivers a new copy, so an effect that depends on the value itself would run when nothing changed.
 * For plain data only: contents are compared as JSON.
 */
export function useSameUntilChanged<T>(value: T): T {
  const [kept, setKept] = useState(value);
  if (kept === value || JSON.stringify(kept) === JSON.stringify(value)) return kept;

  setKept(value);
  return value;
}
