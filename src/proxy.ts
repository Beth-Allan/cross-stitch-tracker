export { auth as proxy } from "@/lib/auth";

export const config = {
  matcher: [
    // Each exclusion ends where its name does: one left open would let a later
    // route that merely starts the same way arrive outside the fence.
    "/((?!api/auth(?:/|$)|_next/static/|_next/image$|favicon\\.ico$|icon-[^/]*\\.png$|manifest\\.webmanifest$).*)",
  ],
};
