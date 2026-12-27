import { useState, useTransition } from "react";

type WriteResult = { success: true } | { success: false; error: string };

/**
 * Runs one of the part actions for a form or box. A refusal, or an answer that never comes, lands
 * in `error` and leaves the caller open with what she typed; `onDone` runs only on success.
 */
export function usePartWrite() {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(write: () => Promise<WriteResult>, onDone: () => void) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await write();
        if (result.success) onDone();
        else setError(result.error);
      } catch (err) {
        console.error("Part write failed:", err);
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return { error, isPending, run };
}
