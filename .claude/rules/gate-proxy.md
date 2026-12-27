---
paths:
  - "src/proxy.ts"
  - "scripts/check-proxy-build.ts"
  - "src/lib/utils/proxy-build-check.ts"
  - "src/lib/utils/proxy-build-check.test.ts"
  - "src/__tests__/proxy-location.test.ts"
---

# Gate detail — `check:proxy`

> Loads when a session opens `src/proxy.ts` or the check's own files. The gate's line, the fast path and the rest of the gate
> are in `quality-gates.md`, always loaded.

## What `check:proxy` enforces

**The finished build holds the proxy, the outer sign-in fence** (item W-16; Beth's rulings D-109
and D-110). Next reads `proxy.ts` only beside the `app` folder, here `src/`, and skips a file
anywhere else without a word: at the repo root it never ran, from the day it was written until
2026-12-15. `src/__tests__/proxy-location.test.ts` holds the file to the place Next's docs name;
this step reads what Next actually built, so a Next release that moves the rule again fails too.
It runs after `build` because it reads `.next/`.

`scripts/check-proxy-build.ts` hands two of the build's files to `src/lib/utils/proxy-build-check.ts`,
tested beside it. In Next 16.4.6 a Node-runtime proxy, the default, is recorded under `/_middleware`
in `.next/server/functions-config-manifest.json`; an Edge-runtime one is recorded under
`middleware["/"]` in `middleware-manifest.json`, which is empty otherwise. **Either passes; reading
the second alone would pass a missing fence.** A proxy recorded with no matchers fails, since it
runs on no request, and so does a missing or unreadable file ("could not tell"): a Next release
that renames either file fails the gate rather than passing it, and the fix is to read
`node_modules/next` on the day. **What it cannot see:** what the proxy does. A matcher that skips
a page, or an `authorized` callback that lets every request through, builds exactly like a working
fence; those stay the review layers' (the security checklist, §2).

It is also a CI step of its own, after the gate, called directly so dropping it from the ungated
`gate` line cannot stop CI running it (D-62's reasoning). Vercel's `build:deploy` does not run it
(D-110): CI builds and checks the same commit before any merge. The script, its logic and the
logic's test, and the place test, are review-gated (D-110).
