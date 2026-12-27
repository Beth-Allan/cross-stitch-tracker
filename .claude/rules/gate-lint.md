---
paths:
  - "eslint.config.mjs"
  - "src/**/*.ts"
  - "src/**/*.tsx"
  - "scripts/**/*.ts"
  - "prisma/**/*.ts"
  - "e2e/**/*.ts"
---

# Gate detail — lint

> Loads when a session opens any TypeScript file or `eslint.config.mjs`. The gate's line, the fast path and the rest of the gate
> are in `quality-gates.md`, always loaded.

## What lint mechanically enforces

- the `LinkButton` convention: `Button render={<Link>}` is a lint error (`no-restricted-syntax`)
- importing `@/lib/auth` inside action files is banned — use `@/lib/auth-guard`
  (`no-restricted-imports`)
- **a warning fails the step.** `npm run lint` is `eslint --max-warnings 0` since P14
  (2026-08-20), so there is no longer a tier of findings that passes. The count reached zero
  before the flip, and **a new warning is now a red gate.** Note where that bites: **pre-push and
  CI**, which run `npm run lint`. `lint-staged` still runs a bare `eslint --fix`, so **`git
  commit` itself does not stop a warning** — deliberate, so a WIP handoff commit (protocol §9)
  is never blocked.

Two rule configurations carry their reasoning in `eslint.config.mjs` and are not re-litigated
per session: an **`_` prefix means deliberately unused** (`_userId`, `{ photoKey: _, ...rest }`),
and **`@next/next/no-img-element` is off**, because images here are either a presigned R2 URL
that expires in an hour or a local `blob:` preview — `next/image`'s optimizer can transform
neither, and the shrinking happens at upload (`processAndStoreImage`), not at render. Both are
Beth's rulings, 2026-08-20.
