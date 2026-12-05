---
paths:
  - "src/**/*.ts"
  - "src/**/*.tsx"
---

# Bleeding-Edge Library Versions

This project uses cutting-edge versions. Training data may be WRONG for these.

| Library | Version | Risk |
|---------|---------|------|
| Next.js | 16 | New App Router behaviors |
| Auth.js | v5 beta.32 | Session API changed from v4 |
| shadcn/ui | v4 (Base UI) | Switched from Radix — different component APIs |
| Tailwind | v4 | New config model, @custom-variant, CSS-first |
| Prisma | 7 | New import paths, config format |

**Before using any library API that might be version-specific:**

1. Check Context7 for current documentation
2. Check `.claude/rules/` for project-specific patterns we've already debugged
3. If unsure, verify in `node_modules/` source code rather than guessing

**Known footguns documented in `.claude/rules/`:**
- Auth.js: session.user.id requires explicit JWT callbacks → `.claude/rules/auth-patterns.md`
- Base UI: Button+Link hydration mismatch → `.claude/rules/base-ui-patterns.md`
- Tailwind v4: data-horizontal/data-vertical are custom variants, not broken → `.claude/rules/base-ui-patterns.md`
- Prisma 7 (checked against 7.10.1's generated client, D-65): the client is imported from `@/generated/prisma/client`, not `@prisma/client`. That entry is server-only (it loads `node:` modules), so a `"use client"` file takes only `import type` from it and runtime values such as an enum's list from `@/generated/prisma/enums`. `Prisma.validator` no longer exists: write `satisfies Prisma.<Model>Select`. The official Prisma skills were read and not installed; their examples use another import path, adapter and client setup
- Next.js 16: importing from `"use client"` modules in Server Components is a runtime error — keep shared utils (like `buttonVariants`) in non-client files → `.claude/rules/base-ui-patterns.md`
