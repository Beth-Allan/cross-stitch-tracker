"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { roundedUp } from "@/lib/utils/rounded-up";
import { useRejectionFlash } from "@/components/hooks/use-rejection-flash";

/**
 * Click-to-edit number cell component for the supply table.
 *
 * Read mode: displays value as a button with hover indicator. A null value is a figure nobody
 * can work out yet and reads "Unknown", never a 0 that would pass for a real one.
 * Edit mode: transforms to a compact number input with keyboard support.
 *
 * Keyboard:
 * - Enter: saves value
 * - Escape: reverts to original value
 * - Blur: saves if changed and valid, reverts if invalid (NaN or below `min`)
 *
 * Validates the whole number read from the box is at least `min` (default 0) before calling onSave;
 * reverts on invalid input.
 *
 * A number left as it was never reaches onSave: a save is what marks a thread's need as typed by
 * hand, so merely opening the cell must not count as one. "As it was" means the number the cell
 * opened with, not the live figure, or a figure that moved meanwhile would be written back.
 *
 * The optimistic value is provisional: when onSave reports failure (resolves false or throws) it
 * is rolled back, so the cell never shows a number the server refused. Only the newest save may
 * roll back -- a slow failure from a superseded edit must not undo the one that was accepted.
 */
export function EditableNumber({
  value,
  onSave,
  ariaLabel,
  className,
  min = 0,
  saveUnchanged = false,
  roundUp = false,
  settlesAt,
}: {
  value: number | null;
  /** Resolving false (or throwing) rolls the optimistic value back; a number is what was saved */
  onSave: (value: number) => void | Promise<boolean | number>;
  ariaLabel: string;
  className?: string;
  min?: number;
  /** For a cell where re-entering the same number is itself the request */
  saveUnchanged?: boolean;
  /** Take a part number up to the next whole one; otherwise the part is dropped */
  roundUp?: boolean;
  /** The figure a saved number will show as, where that is not the number itself */
  settlesAt?: (value: number) => number;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(toDraft(value));
  const [optimistic, setOptimistic] = useState<number | null>(null);
  const { showRejection, triggerRejection } = useRejectionFlash();
  const inputRef = useRef<HTMLInputElement>(null);
  const latestSaveRef = useRef(0);
  const openedWithRef = useRef<number | null>(null);

  // Clear optimistic value once the prop catches up
  useEffect(() => {
    if (optimistic !== null && value === optimistic) {
      setOptimistic(null);
    }
  }, [value, optimistic]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const displayValue = optimistic ?? value;

  function commit(num: number) {
    const saveId = ++latestSaveRef.current;
    setOptimistic(settlesAt ? settlesAt(num) : num);
    const outcome = onSave(num);
    if (!(outcome instanceof Promise)) return;
    void outcome.then(
      (saved) => {
        if (saved === false) rollback(saveId);
        else if (typeof saved === "number" && saveId === latestSaveRef.current)
          setOptimistic(saved);
      },
      () => rollback(saveId),
    );
  }

  function rollback(saveId: number) {
    if (saveId !== latestSaveRef.current) return;
    setOptimistic(null);
    setDraft(toDraft(value));
    openedWithRef.current = value;
    triggerRejection();
  }

  if (editing) {
    return (
      <>
        <input
          ref={inputRef}
          type="number"
          min={min}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const num = roundUp ? roundedUp(draft) : parseInt(draft);
            const openedWith = openedWithRef.current;
            const unchanged = openedWith === null ? draft.trim() === "" : num === openedWith;
            if (unchanged && !saveUnchanged) {
              // A figure left as it was is no edit, not a refused one
            } else if (!isNaN(num) && num >= min) {
              commit(num);
            } else {
              setDraft(toDraft(displayValue));
              triggerRejection();
            }
            setEditing(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") {
              setDraft(toDraft(displayValue));
              setEditing(false);
            }
          }}
          aria-label={ariaLabel}
          className="bg-card text-foreground border-primary focus:ring-primary/40 w-12 rounded border px-1.5 py-0.5 text-center text-sm focus:ring-2 focus:outline-none"
        />
        <span role="status" aria-live="polite" className="sr-only">
          {showRejection ? "Value not saved" : ""}
        </span>
      </>
    );
  }

  return (
    <>
      <button
        onClick={() => {
          openedWithRef.current = displayValue;
          setDraft(toDraft(displayValue));
          setEditing(true);
        }}
        className={cn(
          "hover:bg-primary/5 cursor-text rounded px-1.5 py-0.5 [font-variant-numeric:tabular-nums] transition-colors",
          showRejection && "border-destructive bg-destructive/10 animate-shake border",
          className,
        )}
        title="Click to edit"
        aria-label={ariaLabel}
      >
        {displayValue ?? <span className="text-muted-foreground">Unknown</span>}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {showRejection ? "Value not saved" : ""}
      </span>
    </>
  );
}

function toDraft(value: number | null): string {
  return value === null ? "" : String(value);
}
