"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useRejectionFlash } from "@/components/hooks/use-rejection-flash";

interface EditableNumberProps {
  value: number;
  /** Called only when something was typed, even if it is the same number again */
  onSave: (value: number) => void;
  className?: string;
  /** For the box while editing, which `className` does not reach: a longer number needs it wider */
  inputClassName?: string;
  ariaLabel?: string;
  min?: number;
  max?: number;
  /** Custom display format for the button (e.g., locale-formatted numbers) */
  formatDisplay?: (value: number) => string;
}

export function EditableNumber({
  value,
  onSave,
  className,
  inputClassName,
  ariaLabel,
  min = 0,
  max,
  formatDisplay,
}: EditableNumberProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const { showRejection, triggerRejection } = useRejectionFlash();
  const inputRef = useRef<HTMLInputElement>(null);
  const typedRef = useRef(false);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  if (editing) {
    return (
      <>
        <input
          ref={inputRef}
          type="number"
          min={min}
          max={max}
          value={draft}
          aria-label={ariaLabel}
          onChange={(e) => {
            typedRef.current = true;
            setDraft(e.target.value);
          }}
          onBlur={() => {
            if (!typedRef.current) {
              setEditing(false);
              return;
            }
            const num = parseInt(draft);
            if (!isNaN(num) && num >= min && (max === undefined || num <= max)) {
              onSave(num);
            } else {
              triggerRejection();
            }
            setEditing(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") {
              setDraft(String(value));
              setEditing(false);
            }
          }}
          className={cn(
            "bg-card text-foreground border-primary focus:ring-primary/40 w-16 rounded border px-1.5 py-0.5 text-center font-mono text-xs tabular-nums focus:ring-2 focus:outline-none",
            inputClassName,
          )}
        />
        <span role="status" aria-live="polite" className="sr-only">
          {showRejection ? "Value not saved" : ""}
        </span>
      </>
    );
  }

  const shown = formatDisplay ? formatDisplay(value) : String(value);

  return (
    <>
      <button
        onClick={() => {
          typedRef.current = false;
          setDraft(String(value));
          setEditing(true);
        }}
        className={cn(
          "hover:bg-muted min-h-11 min-w-11 cursor-text rounded px-1.5 py-0.5 font-mono tabular-nums transition-colors",
          showRejection && "border-destructive bg-destructive/10 animate-shake border",
          className,
        )}
        title="Click to edit"
        aria-label={ariaLabel && `${ariaLabel}: ${shown}`}
      >
        {shown}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {showRejection ? "Value not saved" : ""}
      </span>
    </>
  );
}
