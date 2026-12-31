import { useState, useTransition } from "react";

export type WriteResult = { success: true } | { success: false; error: string };
type Success<Result> = Extract<Result, { success: true }>;

export type PartWrite = ReturnType<typeof usePartWrite>;

/**
 * Runs one of the part or shared-project actions for a form or box. A refusal, or an answer that never comes, lands
 * in `error` and leaves the caller open with what she typed; `onDone` runs only on success, with
 * what the action answered.
 */
export function usePartWrite() {
  const [error, setError] = useState<string | null>(null);
  const [isHeld, setIsHeld] = useState(false);
  const [isWriting, startTransition] = useTransition();
  const isPending = isHeld || isWriting;

  /**
   * Shows the form as saving while work that comes before the write goes on, until `run`. An upload
   * belongs here: inside `run`'s transition it would hold up every page change until it ended.
   */
  function hold() {
    setError(null);
    setIsHeld(true);
  }

  function run<Result extends WriteResult>(
    write: () => Promise<Result>,
    onDone: (result: Success<Result>) => void,
  ) {
    setError(null);
    setIsHeld(false);
    startTransition(async () => {
      try {
        const result = await write();
        if (result.success) onDone(result as Success<Result>);
        else setError(result.error);
      } catch (err) {
        console.error("Write from a form or box failed:", err);
        setError("Something went wrong. Please try again.");
      }
    });
  }

  /**
   * Wraps a box's `onOpenChange`: it stays open while a save is on its way, or a refusal would have
   * nowhere to show and her typing would be gone, and the next opening starts without the last error.
   */
  function guardClose(onOpenChange: (open: boolean) => void) {
    return (open: boolean) => {
      if (isPending) return;
      setError(null);
      onOpenChange(open);
    };
  }

  return { error, isPending, hold, run, guardClose };
}
