# Technology Stack

What is installed and how it is configured. Versions are pinned exact in `package.json` (no `^`
or `~`) and are the versions actually resolved in `node_modules`.

Version-specific footguns for the bleeding-edge libraries are not repeated here — they live in
`.claude/rules/bleeding-edge-libs.md`, `base-ui-patterns.md`, and `auth-patterns.md`, which load
into every session.

## Languages

**Primary:**

- TypeScript 5.9.3 - All application code (`src/`)
- CSS - Tailwind utility classes in component files; token layer in `src/app/globals.css`

**Secondary:**

- JavaScript (`.mjs`) - Config files (`eslint.config.mjs`, `prettier.config.mjs`,
  `postcss.config.mjs`) and `scripts/generate-icons.mjs`

## Runtime

**Environment:**

- Node.js 26 (M-5b): `engines` in `package.json` is `26.x`, which Vercel builds and runs as the
  latest 26.x; `.nvmrc` says `26`; both CI workflows run `26`. One major, named exactly, so what
  the gate tests is what the live site runs

**Package Manager:**

- npm (lockfile: `package-lock.json` present)

## Frameworks

**Core:**

- Next.js 16.4.6 - Full-stack React framework with App Router; server components by default
- React 19.3.1 - UI rendering
- React DOM 19.3.1 - DOM bindings

**Styling:**

- Tailwind CSS 4.3.5 - CSS-first configuration; there is no `tailwind.config.js`. The theme is
  declared in `src/app/globals.css` with `@import "tailwindcss"`, `@theme inline`, and
  `@custom-variant dark`
- @tailwindcss/postcss 4.3.5 - The only PostCSS plugin (`postcss.config.mjs`)
- tw-animate-css 1.4.0 - Animation utilities, imported from `globals.css`

**UI Component Library:**

- `@base-ui/react` 1.9.0 - The headless primitives components are built on (shadcn/ui v4 moved
  from Radix to Base UI)
- `shadcn` 4.24.1 - The component-generator CLI, **and also a stylesheet the live site ships**: `globals.css` imports
  `shadcn/tailwind.css`, so a bump can change production CSS (4.22 added only opt-in `shimmer` /
  `scroll-fade` utilities and their `@property` registrations; nothing in `src/` uses them; 4.24.1's is byte-identical to 4.22.1's, checked at M-4). `components.json` configures it: style
  `base-nova`, baseColor `neutral`, CSS variables on, `lucide` icon library, aliases for
  `@/components`, `@/lib`, `@/components/ui`, `@/hooks`
- Generated components are project code and are edited in place under `src/components/ui/`

**Testing:**

- Vitest 5.1.2 - Test runner, `jsdom` environment, globals on (`vitest.config.ts`)
- jsdom 29.0.2 - DOM implementation for the test environment
- @testing-library/react 16.3.3 - Component rendering + assertions
- @testing-library/user-event 14.6.13 - User interaction simulation
- @testing-library/jest-dom 6.9.1 - DOM matchers
- @vitest/coverage-v8 5.1.2 - Coverage via V8
- @playwright/test 1.65.1 - The click-through test in WebKit against a deployed preview (`playwright.config.ts`, `e2e/`); its browser is downloaded in CI only (item W-6b)
- Setup file: `src/__tests__/setup.ts`. Test discovery: `src/**/*.test.ts(x)`, colocated with
  source. Coverage excludes `src/__tests__/**`, `src/generated/**`, test files, and
  `src/app/manifest.ts`

**Build/Dev:**

- @vitejs/plugin-react 4.4.1 - Vite React plugin for Vitest
- ESLint 9.39.4 + eslint-config-next 16.4.6 - Flat config, on the same version as `next`. It brings
  `eslint-plugin-react-hooks` 7.1.1, whose React Compiler rules refuse a ref read or written while
  a component renders
- Prettier 3.10.1 + prettier-plugin-tailwindcss 0.8.1 - Formatting and Tailwind class ordering
- tsx 4.23.15 - TypeScript execution, used by the Prisma seed script and the two runners beside it
  (`prisma/migrate-deploy.ts`, `prisma/check-migrations.ts`)
- `@prisma/dev` 0.25.2 - The embedded Postgres `check:migrations` replays migrations into; also a
  dependency of `prisma`, declared here because the check imports it directly. The two versions
  need not match: the check reaches it over a connection string
- Husky 9.1.7 - Git hooks (`pre-commit`: `lint-staged`; `pre-push`: `npm run gate`, or `gate:notes` for notes only)
- lint-staged 16.4.0 - Prettier on staged `ts,tsx,js,mjs,json,css,md`; `eslint --fix` on staged
  `ts,tsx`
- Types: `@types/node` 26.6.11, `@types/react` 19.3.3, `@types/react-dom` 19.3.0,
  `@types/canvas-confetti` 1.9.0

## Key Dependencies

**Critical:**

- Prisma 7.10.1 (`prisma` CLI + `@prisma/client`) - ORM; schema at `prisma/schema.prisma`,
  generated client output to `src/generated/prisma/`
- `@prisma/adapter-neon` 7.10.1 - Neon serverless PostgreSQL driver adapter, constructed by
  `PrismaClient` in `src/lib/db.ts`. The adapter has been GA since Prisma 6.16.0; under Prisma 7
  the connection string is supplied by `prisma.config.ts` for the CLI and by the adapter at
  runtime, never by a `url` field in `schema.prisma`
- next-auth 5.0.0-beta.32 - Authentication (Auth.js v5 beta); credentials provider + JWT
  strategy; see `src/lib/auth.ts`
- Zod 4.6.7 - Schema validation at all server action and API boundaries. This is Zod **v4**
  (since M-2, 2026-10-25), imported from `"zod"`: a `ZodError`'s list is `.issues` (`.errors` is
  gone), a custom message is the string shorthand or `{ error }` (`message` and
  `required_error`/`invalid_type_error` are retired), and a check with no message of its own
  speaks Zod 4's built-in wording. `z.email()` checks before `.trim()`, which is why
  `loginSchema` keeps `.email()`. Read `node_modules/zod` before using an API from memory
- `@aws-sdk/client-s3` 3.1179.0 + `@aws-sdk/s3-request-presigner` 3.1179.0 - AWS S3 SDK used to
  interact with Cloudflare R2 via its S3-compatible API; see `src/lib/r2.ts`

**UI Utilities:**

- class-variance-authority 0.7.1 - Component variant system (`cva`); used in
  `src/components/ui/button-variants.ts`, `badge.tsx`, `tabs.tsx`, `input-group.tsx`,
  `link-button.tsx`
- clsx 2.1.1 + tailwind-merge 3.7.1 - Class merging; composed into `cn()` in `src/lib/utils.ts`
- lucide-react 1.83.0 - Icon set used throughout UI components

**Feature Libraries:**

- recharts 3.11.2 - Statistics charts (`BarChart`, `PieChart`, etc.) in
  `src/components/features/stats/`, wrapped by `src/components/ui/chart.tsx`
- nuqs 2.10.3 - URL search param state management (`useQueryState`) for gallery filters, tab
  state, session history; adapter mounted in `src/app/layout.tsx`
- date-fns 4.4.0 - Date arithmetic in the stats client components (`format`, `parseISO`,
  `isToday`) on browser-local values. Calendar dates never touch it: they go through
  `src/lib/utils/calendar-date.ts` (docs/ARCHITECTURE.md, "Calendar dates")
- sonner 2.0.8 - Toast notifications; `<Toaster>` mounted in root layout
- cmdk 1.1.1 - Command palette primitives in `src/components/ui/command.tsx`
- next-themes 0.4.6 - Light/dark theme switching via `src/components/theme-provider.tsx`
- canvas-confetti 1.9.4 - Confetti animation on personal bests in
  `src/components/features/stats/record-celebration.tsx`
- nanoid 5.1.16 - Random ID generation for R2 object keys
- bcryptjs 3.0.3 - Password hash comparison in `src/lib/auth.ts`
- sharp 0.35.5 - Server-side image optimization in `src/lib/actions/storage/image-storage.ts` (resizes
  uploads to WebP before storing in R2), and PWA icon generation in `scripts/generate-icons.mjs`

**Fonts (Google Fonts via `next/font`):**

- Fraunces - Heading font (`--font-heading`)
- Source Sans 3 - Body font (`--font-body`)
- JetBrains Mono - Monospace font (`--font-mono`)

Loaded at build time and self-hosted by Next.js; configured in `src/app/layout.tsx`.

## Scripts

| Script                                      | Runs                                                                                                                                                                 |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                               | `next dev`                                                                                                                                                           |
| `npm run build`                             | `prisma generate && next build` — the generate step keeps the client fresh                                                                                           |
| `npm start`                                 | `next start`                                                                                                                                                         |
| `npm run lint`                              | `eslint --max-warnings 0`                                                                                                                                            |
| `npm run format` / `format:check`           | `prettier --write .` / `prettier --check .`                                                                                                                          |
| `npm run typecheck`                         | `tsc --noEmit`                                                                                                                                                       |
| `npm test` / `test:watch`                   | `vitest run --reporter=verbose` / watch mode                                                                                                                         |
| `npm run test:coverage`                     | `vitest run --coverage`                                                                                                                                              |
| `npm run check:work-log`                    | `tsx scripts/check-work-log.ts` — fails when `docs/process/work-log.md` passes 20 KB, saying what to move                                                            |
| `npm run check:migrations`                  | `tsx prisma/check-migrations.ts` — fails when the migrations do not build `schema.prisma`                                                                            |
| `npm run check:guards`                      | `bash .claude/hooks/test-guards.sh` — the guard hook's and the review fence's self-test                                                                              |
| `npm run check:scope`                       | `bash scripts/test-change-scope.sh` — the notes-only decision's self-test                                                                                            |
| `npm run check:removals`                    | `tsx scripts/check-test-removals.ts` — refuses a deleted, renamed or skipped test with no approval (CI)                                                              |
| `npm run check:proxy`                       | `tsx scripts/check-proxy-build.ts` — the gate's last step: fails when the finished build holds no proxy, the sign-in fence                                           |
| `npm run brief` / `brief:only` / `protocol` | `tsx scripts/lookup.ts` — prints one item's brief verbatim, then the work log's slice for it (protocol §4); the brief alone; or one protocol section (run with `-s`) |
| `npm run gate`                              | the full quality gate, step by step in `.claude/rules/quality-gates.md`                                                                                              |
| `npm run gate:notes`                        | the notes-only fast path, in place of `gate` for a change of notes only (`.claude/rules/quality-gates.md`)                                                           |

`npm run gate` is what CI runs and what the `pre-push` hook runs, and `gate:notes` takes its place for a notes-only change. Mechanics and policy are in
`.claude/rules/quality-gates.md`; do not duplicate them here.

## Configuration

**TypeScript:**

- Strict mode enabled (`"strict": true`)
- Path alias: `@/*` → `./src/*` (configured in both `tsconfig.json` and `vitest.config.ts`)
- Target: ES2017; module: esnext with bundler resolution
- Vitest globals enabled via `"types": ["vitest/globals"]`
- `product-plan` and `node_modules` excluded from the program

**ESLint:**

- Config: `eslint.config.mjs` — extends `eslint-config-next/core-web-vitals` +
  `eslint-config-next/typescript`
- Custom rules: bans `<Button render={<Link>}>` (hydration risk), enforces `requireAuth` import
  from `@/lib/auth-guard` (not `@/lib/auth`) inside `src/lib/actions/**`
- `react-hooks/set-state-in-effect` is disabled for `src/**` — dialog form reset via `useEffect`
  is an intentional pattern here
- Ignores vendored and reference directories alongside the eslint-config-next defaults

**Prettier:**

- Config: `prettier.config.mjs` — semi, double quotes, 100-char print width, trailing commas,
  Tailwind class sorting. `.prettierignore` excludes build output, `src/generated/`, `.claude/`,
  `product-plan/`, and `docs/archive/` (archived history is preserved verbatim). The rest of
  `docs/` is formatted and is checked by the gate's `format:check` step

**Prisma:**

- Config: `prisma.config.ts` — schema at `prisma/schema.prisma`, migrations at
  `prisma/migrations/`, seed via `npx tsx prisma/seed.ts`
- Migrations are applied by every Vercel build (`npm run build:deploy` → `prisma/migrate-deploy.ts`,
  item R-2); CI and the pre-push hook run `npm run build`, which never touches a database, and
  `check:migrations`, which only touches its own embedded one.
  `docs/INTEGRATIONS.md` (Deployment → Migrations) has the route
- The CLI datasource URL and the seed's come from `DIRECT_URL` (bypasses the connection pooler);
  the app connects through `DATABASE_URL` (pooled) via the Neon adapter in `src/lib/db.ts`
- `schema.prisma` declares `provider = "prisma-client"` with `output = "../src/generated/prisma"`
- **`src/generated/` is gitignored**, so the client is not committed. `prisma generate` is
  mandatory after a fresh clone and after any schema change — otherwise `tsc` type-checks against
  a stale or missing client. This is why the gate and the build both run it first

**Next.js:**

- Config: `next.config.ts` — security headers (`X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, `Permissions-Policy`, and a baseline CSP). The R2 domain `https://*.r2.cloudflarestorage.com` is
  allowed in `img-src` and `connect-src`
- **`src/proxy.ts` is the app's entire route-protection surface.** It must sit beside `app/`, or
  Next skips it without a word (it did, at the repo root, until D-109). Next.js 16 renamed
  middleware to proxy; this file re-exports Auth.js's `auth` as `proxy`, so every request is
  session-checked except the matcher's exclusions (`api/auth`, `_next/static`, `_next/image`,
  `favicon.ico`, `icon-*.png`, `manifest.webmanifest`). Server actions guard independently via
  `requireAuth()` — the proxy is the outer fence, not the only one

**PWA:**

- `src/app/manifest.ts` — Next.js metadata route producing `manifest.webmanifest`; standalone
  display, background `#fafaf9`, theme `#059669`, 192px and 512px icons
- `public/icon-192x192.png` and `public/icon-512x512.png` — generated by
  `scripts/generate-icons.mjs` (sharp, SVG source composed in the script)
- **The app is installable but not offline-capable.** No service worker is registered, and no
  service-worker toolkit (Serwist or otherwise) is installed — there is no precaching, no runtime
  caching, and no background sync

## Deliberately not installed / known traps

Choices that look like omissions but are not. Each one has bitten or would bite.

| Trap                                           | What is true here                                                                                                                                                           |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tailwindcss-animate`                          | Deprecated for Tailwind v4. This project uses **tw-animate-css**, imported from `src/app/globals.css`                                                                       |
| `tailwind.config.js`                           | Does not exist and should not be created. Tailwind v4 is CSS-first: the theme lives in `globals.css` under `@theme inline`, and `components.json` has `"config": ""`        |
| `@neondatabase/serverless` as a direct install | It ships as a dependency of **`@prisma/adapter-neon`**. Installing it directly risks a second, divergent copy of the driver                                                 |
| `url` in `schema.prisma`'s `datasource` block  | Prisma 7 with a driver adapter takes the connection from **`prisma.config.ts`** (CLI) and from the adapter (runtime). The `datasource` block here declares only `provider`  |
| Auth.js v4 patterns                            | This is **v5 beta**; the session API differs and `session.user.id` requires the explicit JWT + session callbacks in `src/lib/auth.ts`. See `.claude/rules/auth-patterns.md` |

## Platform Requirements

**Development:**

- Node.js 26 (`.nvmrc`; this machine switches to it inside the project folder through `fnm`)
- PostgreSQL via Neon
- `.env.local` populated from `.env.example`
- Cloudflare R2 is optional for local work, but note what "optional" means: `src/lib/r2.ts`
  **throws** when `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, or `R2_SECRET_ACCESS_KEY` is missing. The
  upload and download actions catch that specific error and return a user-facing
  `{ success: false }` with a "file storage is not configured" message, so the rest of the app
  keeps working while upload features are unavailable

**Production:**

- Vercel — auto-deploys on push to `main`
- Neon PostgreSQL (serverless; the app connects through the pooled endpoint via the `PrismaNeon`
  adapter)
- Cloudflare R2 (S3-compatible object storage)
