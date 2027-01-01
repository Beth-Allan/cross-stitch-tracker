import { useEffect, useState } from "react";

type Success<Result> = Extract<Result, { success: true }>;

/**
 * What a box needs read as it opens, so that it is never older than the box. `data` is null until it
 * comes. `read` runs once, since the box's contents unmount when it closes, and again on `reread`,
 * which keeps what was read before in view until the new answer comes.
 */
export function useBoxRead<Result extends { success: true } | { success: false; error: string }>(
  read: () => Promise<Result>,
  failedMessage: string,
) {
  const [data, setData] = useState<Success<Result> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reads, setReads] = useState(0);

  useEffect(() => {
    let isClosed = false;
    async function load() {
      try {
        const result = await read();
        if (isClosed) return;
        if (result.success) setData(result as Success<Result>);
        else setError(result.error);
      } catch (err) {
        console.error("Reading for a box failed:", err);
        if (!isClosed) setError(failedMessage);
      }
    }
    void load();
    return () => {
      isClosed = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reads]);

  return { data, error, reread: () => setReads((count) => count + 1) };
}
