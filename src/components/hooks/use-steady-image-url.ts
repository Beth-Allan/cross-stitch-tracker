import { useState } from "react";

/** Half the hour a picture's address works for, so a held one is renewed well before it expires. */
const RENEW_AFTER_MS = 30 * 60 * 1000;

function signedAt(url: URL): number {
  const [, y, mo, d, h, mi, s] =
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(
      url.searchParams.get("X-Amz-Date") ?? "",
    ) ?? [];
  return Date.parse(`${y}-${mo}-${d}T${h}:${mi}:${s}Z`);
}

function isSamePictureStillFresh(held: string | null, next: string | null): boolean {
  if (!held || !next || !URL.canParse(held) || !URL.canParse(next)) return false;
  const a = new URL(held);
  const b = new URL(next);
  // An address with no signing date gives NaN here, and NaN is never less
  return (
    a.origin + a.pathname === b.origin + b.pathname && signedAt(b) - signedAt(a) < RENEW_AFTER_MS
  );
}

/**
 * Keeps a picture's address through a page refresh.
 *
 * Every refresh signs every cover again, and the browser downloads a new address afresh even when
 * the picture is the same, so one click that refreshes the page would reload every cover on it.
 */
export function useSteadyImageUrl(url: string | null): string | null {
  const [held, setHeld] = useState(url);
  if (url === held || isSamePictureStillFresh(held, url)) return held;
  setHeld(url);
  return url;
}
