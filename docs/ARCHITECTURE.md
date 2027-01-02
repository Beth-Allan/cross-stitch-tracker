# Architecture

> Patterns, layers, data flow, abstractions, entry points. Convention detail lives in
> `.claude/rules/`, which loads into every session — cited here, never restated.

## System Pattern

Next.js 16 App Router monolith with Server Components → Server Actions → Prisma (Neon PostgreSQL) + Cloudflare R2 object storage. Single-user auth via Auth.js v5 JWT strategy.

```
Browser
  → proxy.ts (Auth.js session gate, runs before routing)
    → App Router (Server Components)
      → Server Actions / Stats Queries
        → Prisma (Neon PostgreSQL)
        → S3Client (Cloudflare R2)
      → Client Components (props down, actions up)
```

## Architectural Layers

### Layer 0: Auth Edge (`src/proxy.ts`)

`src/proxy.ts` is Next.js 16's rename of middleware; it sits beside `app/`, the only place Next reads it (at the repo root it never ran, until D-109). It re-exports Auth.js's `auth` as `proxy`; the matcher excludes `api/auth`, `_next/static`, `_next/image`, `favicon.ico`, `icon-*.png`, and `manifest.webmanifest`. Every other request passes the session check here **before** routing. The `(dashboard)` layout's `redirect("/login")` is the second gate, not the only one.

**Two parts, and both are load-bearing.** The matcher decides which requests reach the fence; the `authorized` callback in `src/lib/auth.ts` decides what the fence does with them — public paths (`/login`) pass, everything else needs `auth.user.id` — the same predicate `requireAuth()` enforces — and an unauthorized request is redirected to the sign-in page. Without that callback Auth.js defaults `authorized` to `true`, so the middleware fetches the session and discards the answer and every route passes (the state this file described until item P1, 2026-08-17). Anything added to the matcher's exclusion list, or to the callback's public set, is unauthenticated from then on.

**The fence does not protect server actions, and cannot.** App Router action ids are global: a POST carrying any action's id executes it, including at `/login`, which the fence lets through by definition. `requireAuth()` inside every action is what protects mutations — the fence protects _pages_.

### Layer 1: Routing / Pages (`src/app/`)

Two route groups plus an API segment:

| Group         | Purpose               | Layout                                 |
| ------------- | --------------------- | -------------------------------------- |
| `(auth)`      | Login page            | Bare, no shell                         |
| `(dashboard)` | All app pages         | Auth-gated AppShell (sidebar + topbar) |
| `api/`        | NextAuth handler only | None                                   |

Pages are async Server Components. They fetch all data eagerly via `Promise.all()` or `Promise.allSettled()`, then pass data as props to client components. **A page that guards a fetch degrades to `null`, never to `[]` or a zero** — the client component then renders `DataUnavailable` for that panel instead of an empty state that would read as "you have none" (item P6).

Key routes:

- `/` — Dashboard (library + progress tabs)
- `/charts` — Pattern Dive (browse + what's next + series + fabric + storage tabs)
- `/charts/[id]` — Project detail (overview + supplies + sessions tabs; the chart file list renders inside the overview tab)
- `/charts/new`, `/charts/[id]/edit` — Chart create/edit forms
- `/charts/shared/[id]` — Shared projects: their name, a card for each project, and their one supply list (Stage G adds the fabric)
- `/series`, `/series/[id]` — Series list + detail
- `/designers`, `/genres`, `/fabric`, `/storage`, `/apps` — Reference data CRUD
- `/supplies`, `/supplies/brands` — Supply catalog, 60 at a time; tab, search, filters, sort, page and view live in the address. The server reads each supply's id and sort columns, puts them in natural code order (which the database cannot), then fetches the page's rows (`queries/supply-catalog.ts`)
- `/sessions` — Session log, 25 at a time; page and sort live in the address and are applied by the database
- `/stats` — Statistics (overview + activity + records)
- `/shopping` — Shopping list
- `/settings` — Settings; today one card, the one-off run that shrinks the covers saved before cover optimization existed (`CoverOptimizationCard`; placed here by Beth's ruling D-21)

Every page carries its own `loading.tsx` placeholder, drawn to that page's layout: Next shows a page without one the placeholder of the page above it, and can flash the one above first even when it has its own. So a page with other pages beneath it sits with its placeholder in a route group (`(home)`, `(list)`, `(detail)`), which changes no address. `src/__tests__/loading-placeholders.test.ts` holds both rules; it cannot see a placeholder that no longer matches its page.

### Layer 2: Shell (`src/components/shell/`)

- `app-shell.tsx` — Sidebar + topbar wrapper
- `sidebar.tsx`, `top-bar.tsx`, `nav-item-link.tsx` — Navigation chrome
- `nav-items.ts` — Three sections plus a pinned settings item: **Projects** (Dashboard, Pattern Dive, Shopping, Series) · **Track** (Sessions, Statistics) · **Reference** (Designers, Genres, Supplies, Fabric, Storage, Apps).
- `logo.tsx`, `theme-toggle.tsx`, `user-menu.tsx`
- `logout-action.ts` — Logout server action

### Layer 3: Feature Components (`src/components/features/`)

Sixteen domain-scoped directories. Most are `"use client"` for interactivity.

- `charts/` — Chart form, Pattern Dive tab contents (what's next, series, fabric requirements, storage view), status controls, badges
- `charts/form-primitives/` — Reusable form sub-components (upload, calculator, genre picker)
- `charts/project-detail/` — Multi-tab detail view, hero, focal-point editor, chart file list
- `series/` — Series list, card, detail, form modal, sort
- `dashboard/` — Dashboard tabs, stats sidebar, spotlight, buried treasures
- `gallery/` — Gallery card, filter bar, sort/filter logic (search, status, size, series)
- `stats/` — Stats page shell, overview/activity/records sections
- `supplies/` — Supply catalog with grid and table views, supply and brand form modals
- `supply-table/` — Reusable tabular supply editor (threads, beads, specialty); `index.ts` is its declared public API. Its search runs in the browser (`supply-search-list.ts`) over a list it loads once from `GET /api/supplies/search-list`: a route, because a page's server actions run one at a time. The search's parts (`use-supply-search.ts`, `supply-search-input.tsx`, `supply-search-results.tsx`, `search-order.ts`) are shared with a part's colours box (`add-colour-field.tsx`).
- `shopping/` — Shopping list with aggregation, project filtering
- `shared/` — Components used by more than one feature directory
- `settings/` — The cover-shrinking card, the Settings page's only content today
- `designers/`, `fabric/`, `genres/`, `sessions/`, `storage/`, `apps/`

Also directly under `src/components/`: `hooks/` (component-level hooks owned by no single feature), `theme-provider.tsx`.

### Layer 4: UI Primitives (`src/components/ui/`)

Shadcn/Base UI component wrappers. No business logic. Key files:

- `button.tsx`, `button-variants.ts` — CVA variants extracted to a non-client file so Server Components can import them
- `date-input.tsx` — The one date box: a native date input whose calendar closes on a pick in Safari too
- `link-button.tsx` — Replaces the `Button render={<Link>}` pattern
- `dialog.tsx`, `sheet.tsx`, `popover.tsx`, `dropdown-menu.tsx`, `command.tsx`, `tooltip.tsx`, `table.tsx`, `tabs.tsx`, `select.tsx`, `badge.tsx`, `card.tsx`
- `chart.tsx` — Recharts wrapper
- `empty-state.tsx`, `error-card.tsx`, `data-unavailable.tsx` — Shared zero/failure states; `DataUnavailable` is the per-panel "couldn't load" card
- `page-controls.tsx` — Previous/Next under a list the server sends one page at a time

### Layer 5: Server Actions (`src/lib/actions/`)

Thirty-two files, one per domain; seven of them, the R2 storage family, sit in `storage/`. All but ten start with `"use server"` — `cover-optimization.ts`, `chart-file-verification.ts`, `image-storage.ts`, `part-picture.ts`, `thread-need-rework.ts`, `project-progress.ts`, `part-colours.ts`, `shared-project-members.ts`, `shared-supplies.ts` and `fabric-links.ts` deliberately do not: the first's one export re-points a chart's row at keys it is handed, the next three remove stored objects they are handed, the last six's take a transaction client, and all ten belong to their callers, not to a POST endpoint. Pattern: `requireAuth()` → Zod validation → Prisma mutation → `revalidatePath()` / `revalidateTag("stats", { expire: 0 })` — the Next 16 two-argument form.

Key files:

- `chart-actions.ts` — Chart CRUD + gallery/detail queries; a new chart can start or join shared projects in the same transaction
- `series-actions.ts` — Series CRUD, adding and removing a series' charts, plus `getSeriesWithStats()` and `getSeriesDetail()`
- `shared-project-actions.ts` — starting, naming, adding to and leaving shared projects, stopping sharing, and what each box shows first
- `shared-project-members.ts` — who is in which shared projects: `startWith`, `addTo`, `takeOut`, `stopSharingAll`, `deletingOne` (for a chart's delete), `removingLines` (drops a typed need with its supply's last line) and `removeFromOne` (takes a supply off one project, leaving its skeins with the others), each inside the caller's transaction, projects held before shared projects (not `"use server"`, see above)
- `shared-supply-actions.ts` — adding and removing a supply on the shared list, ticking the ones a project uses (`chooseSharedSupplies`), and the need and have she types there or on a shared project's own Supplies tab (`shared-supplies-adapter.ts`)
- `shared-fabric-actions.ts` — which shared projects are on a piece of fabric, saved from their own page (`saveSharedFabric`), and the pieces its box offers; who may join a piece is `fabric-links.ts`'s
- `shared-supplies.ts` — the writes behind it, and `saveLineHave`, which every save of a have on a shared project's own line goes through (not `"use server"`, see above)
- `storage/upload-actions.ts` — Presigned URL generation, and nothing else: a test pins its three exports
- `storage/image-storage.ts` — what happens to an uploaded image: whether a session or a part may record it (`isSessionsOwnPhoto`, `isPartsOwnUpload`), the smaller copy (`processAndStoreImage`), its removal (`deleteFile`) (not `"use server"`, see above)
- `storage/chart-file-verification.ts` — the check a chart file passes before a row records it, shared by `addChartFile` and the two create actions (not `"use server"`, see above)
- `storage/part-picture.ts` — `withPartPicture`, which shrinks a part's new picture, runs the write that records it and then clears out the old one (not `"use server"`, see above)
- `storage/cover-optimization.ts` — `optimizeCoverImage`, the cover pipeline step shared by the save path and the backfill (not `"use server"`, see above)
- `project-progress.ts` — `writeThenRecalculate`, the transaction around every write that moves a project's completed stitches: any session write, a part finished, unfinished, resized or removed, and a chart's edit, which holds its starting stitches (not `"use server"`, see above)
- `part-colours.ts` — `changeColours`, which ticks and unticks the project's colours on a part, and saves the stitches typed for them, inside the caller's transaction (not `"use server"`, see above)
- `fabric-links.ts` — what every write that puts a project on a piece of fabric asks first: whose the piece is (`isAnotherUsers`), whether another project is on it (`assertFabricCanLink`), and for the fabric form whether the project already has one (`linkUnlessProjectHasFabric`). One project to a piece is held here, not by the database: a writer holds its projects, then the piece (`holdFabric`). The fabric form's save and delete go through `writeHoldingPiece`, which reads who is on the piece once all of them are held and starts again if a project joined since it looked (not `"use server"`, see above)
- `thread-need-rework.ts` — `reworkCalculatedNeeds`, called inside the transaction of every write that changes a project's fabric, its own count or its settings, and `reworkChangedPartSums`, around every write that may change what a part says of its colours' stitches. A thread's stitches are its own count, else its parts' sum: `lib/utils/colour-stitches.ts` is the rule (not `"use server"`, see above)
- `storage/cover-backfill-actions.ts` — The one-off conversion of covers saved before the pipeline existed: the work list derived from the rows, one chart per call, run from Settings
- `session-actions.ts` — StitchSession CRUD, progress recalculation
- `supply-actions.ts` — Thread/bead/specialty supply mutations
- `dashboard-actions.ts` — Dashboard data aggregation
- `stats-actions.ts` — Delegating wrapper for calendar/session stats
- `shopping-cart-actions.ts` — Shopping list reads and mutations: `getShoppingList` is what `/shopping` shows, with shared projects as one entry, built on `getShoppingCartData`, which lists every project by its own lines
- Plus: `designer-actions.ts`, `genre-actions.ts`, `fabric-actions.ts`, `storage/chart-file-actions.ts`, `storage-location-actions.ts`, `stitching-app-actions.ts`, `focal-point-actions.ts`, `pattern-dive-actions.ts`, `project-dashboard-actions.ts`

### Layer 6: Stats Query Layer (`src/lib/queries/stats/`)

Twenty-one query files plus a barrel, the shared `utils.ts` and `daily-average.ts`. Pure async functions querying Prisma — not server actions, called from pages and actions. Most export a single function; `completion-estimates.ts` exports two, `stitching-days.ts` three and `timezone.ts` four.

Caching: `unstable_cache` keyed per user, tagged `"stats"`, invalidated by `revalidateTag("stats", { expire: 0 })` from any mutation that moves a statistic. TTL varies by volatility and is named, never numeric — `STATS_CACHE_VOLATILE` (300s) for activity-derived queries, `STATS_CACHE_STABLE` (3600s) for the four collection-shape breakdowns (`collection`, `size`, `designer`, `genre`); the six period-scoped queries pick between them per call (`isCurrentPeriod ? VOLATILE : STABLE`). Both constants and the rule for choosing live in `stats/utils.ts`. **A cached answer outlives a deploy, so a change to an answer's shape needs a new cache key** (`stats-hero-2-…`): under the old key the page reads an answer cached before the change, without the new field. `timezone.ts`, `record-detection.ts` and `stitching-days.ts` are uncached (the last is cached by the queries that call it).

- `index.ts` — Barrel re-exporting 22 functions. Not exhaustive by design: `record-detection.ts` stays off it entirely and `completion-estimates.ts` puts only one of its two exports on it; both are imported by path instead — from `session-actions.ts` and `charts/[id]/(detail)/page.tsx` respectively.
- `hero-stats.ts` — Today/week/month/year/lifetime aggregates, finished projects and parts, and the stitches no session logged
- `timezone.ts` — IANA timezone resolution, today's calendar date, the current year/month period, and day boundaries (see "Calendar dates")
- Plus: `completion-estimates.ts`, `pace-metrics.ts`, `personal-bests.ts`, `record-detection.ts`, `calendar-days.ts`, `session-history.ts`, `monthly-totals.ts`, `daily-breakdown.ts`, `day-of-week.ts`, `fastest-completions.ts`, `thread-insights.ts`, `designer-insights.ts`, `genre-insights.ts`, `collection-breakdown.ts`, `size-breakdown.ts`, `designer-breakdown.ts`, `genre-breakdown.ts`, `first-session-year.ts` (where the stats buttons stop going back)
- `stitching-days.ts` — best day, streaks and weekday totals, worked out in the database so the session table is never read whole; used by `personal-bests.ts`, `day-of-week.ts` and `record-detection.ts`. **The app's only raw SQL**, because Prisma cannot group by calendar day; one helper there, `ownSessions`, holds the ownership check for all of it
- `daily-average.ts` — `dailyAverage()`, the one definition of a daily average (SES-004), used by the pace figures, the finish-date estimates and the finished projects' averages
- `utils.ts` — Shared `buildDateFilter()`, `monthBounds()` and the `Scope` type

### Layer 7: Database

- `prisma/schema.prisma` — PostgreSQL via Neon, source of truth. 28 models and 4 enums, including `Series` (unique `name`, optional `totalCount`, a `Designer` relation nothing reads since D-162) with `Chart.seriesId` as the FK.
- `prisma.config.ts` — Prisma 7 config: schema path, migrations path, seed command, and the `DIRECT_URL` datasource
- `src/lib/db.ts` — Lazy singleton Prisma client via `Proxy` + `globalThis` (survives hot-reload)
- `src/generated/prisma/` — Generated client (auto-generated, never edit)
- `prisma/seed.ts` + `prisma/fixtures/` + `prisma/catalogues/` — Seeding, and the catalogue loader the deploy step and the seed share

### Layer 8: Object Storage (R2)

- `src/lib/r2.ts` — Lazy S3Client singleton pointing to Cloudflare R2
- Accessed through the storage family, the folder `src/lib/actions/storage/`, which is review-gated whole, tests included (Beth's rulings D-22 and D-127); `chart-actions.ts` additionally calls `r2.ts`'s `discardStoredObjects` to drop the objects a deleted or re-covered chart has stopped naming
- DB stores R2 object keys (not URLs); presigned URLs generated at render time via `getPresignedImageUrls()`

### Layer 9: Auth

- `src/proxy.ts` — The edge gate (Layer 0); the matcher only, with the decision in `auth.ts`'s `authorized` callback
- `src/lib/auth.ts` — NextAuth v5 config; single-user credentials from env vars; JWT strategy, 30-day session; `jwt`/`session` callbacks thread `user.id` through; `authorized` is the outer fence's decision; `authorizeCredentials` is the one point both login entry paths pass through, so it carries the rate limit and rejects a missing or mangled `AUTH_USER_*` by throwing rather than reporting bad credentials
- `src/lib/auth-guard.ts` — `requireAuth()`: single enforcement function called by every server action
- `src/lib/rate-limit.ts` — In-memory rate limiter (5 attempts, 30s cooldown), counted per email and sender: `loginRateLimitKey()` builds the key for both callers. `recordAttempt()` enforces and is called only from `authorizeCredentials`; `peekRateLimit()` reads without consuming, so the login form can name the wait

### Layer 10: Validations (`src/lib/validations/`)

Zod schemas by domain (`auth`, `chart`, `fabric`, `focal-point`, `series`, `session`, `storage`, `supply`, `upload`). Shared between actions (server) and form hooks (client). `upload.ts` also owns the one accepted-file list for chart files (types, extensions, and the `resolveChartFileContentType` rule that turns a browser's guess into one of them), the allowed image types, the 50MB cap, and the image-optimization constants.

`fields.ts` is the shared field layer every other schema builds from — `optionalText`, `optionalUrl`, `optionalChoice`, `optionalDateBox`, `wholeNumber` — and holds the words a box refuses in (`tooLong`, `tooBigToSave`) and `LARGEST_SAVED_NUMBER`, the one ceiling for a whole number. **Blank optional input becomes `null` here and nowhere else**, so a client form sends what the user typed rather than pre-normalising it. Each file also exports its payload type as `XInput` = `z.input<…>` — the compile-time contract an action's parameter uses; the runtime `.parse()` inside the action is still the actual defence, because server action ids are global. The convention is written out in `.claude/rules/form-patterns.md`.

### Layer 11: Domain Types (`src/types/`)

TypeScript interface/type files; no runtime code. Composed from Prisma-generated types using intersection, `Pick`, and `&`. One file per domain: `chart`, `dashboard`, `designer`, `fabric`, `focal-point`, `genre`, `series`, `session`, `shopping`, `stats`, `storage`, `supply`.

### Layer 12: Utilities (`src/lib/utils/`)

Pure functions, no side effects: `calendar-date.ts`, `skein-calculator.ts`, `fabric-calculator.ts`, `size-category.ts`, `status.ts`, `status-groups.ts`, `series-progress.ts`, `progress.ts`, `kitting.ts` (the kitting percentage and the one "still to buy" check), `logging-parts.ts` (the last part stitched, and the order the logging box lists a project's parts in), `session-parts.ts` (what a session's parts add up to), `part-top-ups.ts` (what a finished part counts beyond its sessions), `shared-have.ts` (how a have typed for shared projects is divided between their lines, and its limit), `shared-figures.ts` (one supply's need and have added up across shared projects; `queries/shared-figures.ts` reads the lines for it), `settled.ts`, `focal-point.ts`, `format-file-size.ts`, `format-number.ts`, `format-time.ts`, `natural-sort.ts`, `action-errors.ts` (the two error arms every write action returns), `stats-years.ts` (the years the stats actions accept), `select-option.ts` (narrowing a native `<select>`'s value back to its own options).

`src/lib/constants.ts` holds literals shared across modules that belong to no single utility.

## Calendar dates

Some dates in this app are **calendar dates**, not moments: `StitchSession.date`, a project's
`startDate` / `finishDate` / `ffoDate`, and a part's `finishDate` (its `finishedAt` is an instant). Both are written, read and displayed under this convention,
and a value carrying a time is refused at the boundary (`isCalendarDate`). Beth picks them from a `type="date"` input; they carry no
time and belong to no timezone. Everything else that is a `DateTime` (`createdAt`, `updatedAt`,
`dateAdded`) is a real instant and is _not_ covered by this convention.

**The convention: a calendar date is stored as the UTC-midnight instant of that date, and every
date part is read back in UTC.** `src/lib/utils/calendar-date.ts` is the only implementation —
`parseCalendarDate` on the way in, `toCalendarDate` on the way out, `formatCalendarDate` for
display (it forces `timeZone: "UTC"`, so the viewer's own zone cannot shift a stored date).
Calendar arithmetic — `addCalendarDays`, `daysBetweenCalendarDates`, `startOfCalendarWeek` /
`Month` / `Year` — works on `YYYY-MM-DD` strings, which makes daylight saving structurally unable
to reach it.

**"Now" is the one genuine instant**, and it is the only place a timezone belongs. `getTodayCalendarDate(tz)`
resolves it into the user's calendar date and `getCurrentPeriod(tz)` into their year and month
(`src/lib/queries/stats/timezone.ts`, timezone from `STATS_TIMEZONE`, default `America/Edmonton`).
Every "today", "this month", "current year" — including the cache-TTL predicates that decide
whether a period is still live — starts there, never from the server clock. **A session's own date is
the exception** (SES-002): it is the date where Beth is, which the server cannot know. The logging box
holds it to her device's today, and `createSession` / `updateSession` refuse only a date later than
`latestCalendarDateAnywhere()`, the furthest-ahead date on Earth.

Two rules follow, and breaking either reintroduces the off-by-one this convention was written to
kill (a session logged the 1st counting in the previous month, streaks shifting, the browser
showing yesterday):

- **Never read a stored calendar date in a local timezone.** No `new TZDate(session.date, tz)`, no
  `toLocaleDateString` without `timeZone: "UTC"`, no `getMonth()`/`getDay()` where `getUTCMonth()`/
  `getUTCDay()` is meant.
- **Query boundaries are calendar boundaries.** A month filter runs from the UTC midnight that
  stores the 1st (`monthBounds` in `queries/stats/utils.ts`), a year filter from the one that
  stores January 1st (`buildDateFilter`), and an N-day rolling window is the N calendar days
  ending today.

## Supply lines a project does not use

A project's supply line can be marked `notInUse`: it keeps its stitches and its have, and shows in none
of the project's figures. A new read of `ProjectThread`, `ProjectBead` or `ProjectSpecialty`, or of the
part tables through them, filters `notInUse: false`. The exceptions are a sum of haves, a write that
keeps saved needs in step, a warning of what a removal takes away, and the Supplies tab's own list
(`getProjectSupplies`), which `coloursInUse` filters for the rest of the project's page.
`src/__tests__/lines-not-in-use.test.ts` holds the readers to it.

How kitted a project reads goes by its own lines in use, and on a project that shares supplies each
line has the shared need and have: `summariseSharedSupplies` (`queries/project-supplies.ts`) for the
lists of projects, `suppliesToKit` (`project-detail/part-colours.ts`) for the project's own page.
`src/__tests__/shared-kitting.test.ts` holds them to one answer. The shopping page takes a shared
project's from `summariseSharedSupplies` too (`getShoppingList`).

## Data Flow Patterns

### Page Renders

1. Page function is `async`; the session is already gated by `proxy.ts`, and pages call `requireAuth()` when they need `user.id`
2. Independent data fetches batched with `Promise.all()` (or `Promise.allSettled()` for stats)
3. R2 image keys collected, resolved in one batch call to `getPresignedImageUrls()`
4. Data + `imageUrls: Record<string, string>` passed as props to top-level client component

### Mutations (Server Actions)

1. `requireAuth()` — throws if no session
2. `schema.parse(input)` — Zod validation
3. Ownership check — **direct where the model carries a `userId`, transitive where it does not.** Four models carry one: `Project`, `ProjectGroup`, `StitchingApp`, `StorageLocation`; those get `prisma.X.findUnique({ where: { id }, select: { userId: true } })` before the write. Models that hang off a project are checked **through** it — `chart-actions.ts` selects `{ project: { select: { userId: true } } }` before deleting a chart or changing its status, `chart-file-actions.ts` checks `file.chart.project?.userId` on every mutation, and `fabric-actions.ts` verifies a linked fabric's project. A need typed for a group of shared projects (`ProjectGroupThread`, `ProjectGroupBead`, `ProjectGroupSpecialty`) is checked through its group. Genuinely global, because this is a single-user app with one collection: designers, genres, series, threads, thread lines, beads, specialty items and brands. **Fabric is the boundary case** — its owner is found through the projects on it (`Fabric.linkedProjects`, the other side of `Project.fabricId`), so a piece no project is on has no ownership path at all and is queried as `linkedProjects: { every: { userId } }`, which such a piece passes.
4. Prisma write (often inside `$transaction`)
5. `revalidatePath()` / `revalidateTag("stats", { expire: 0 })` — the Next 16 two-argument form
6. Return `{ success: true, ... }` or `{ success: false, error: string }`

### File Uploads (presigned PUT, verified on commit)

1. Client → Server Action (`getPresignedUploadUrl`): Zod-parses the request, sanitizes the filename into the key, returns a presigned PUT URL (10-min expiry). For a chart file the declared type must be exactly what `resolveChartFileContentType` produces for that filename — the one rule the browser applies before uploading, so the two cannot disagree about what is accepted (item P13b)
2. Client → R2 directly: `fetch(url, { method: "PUT", body: file })` — bytes never touch Next.js server
3. Client → the action that owns the entity (`addChartFile` on the chart's own page, or the create-chart or session form; the chart edit form takes no files, item F-21): ownership is checked, then **the stored object is verified before the key becomes durable**

Step 1 constrains nothing about the bytes. A presigned PUT signs method, bucket, key and expiry; `content-type` is unsignable and the payload hash is `UNSIGNED_PAYLOAD`, so the size and type declared in step 1 are claims. Enforcement is therefore in step 3, against what R2 actually holds: `HeadObject`'s `ContentLength` for chart files (recorded instead of the client's number, over-cap uploads deleted), and `GetObject`'s `ContentLength` plus a bounded read plus the format `sharp` decodes for images.

R2 key pattern: `{category}/{entityId}/{nanoid()}-{filename}` (categories: `covers`, `files`, `sessions`, `parts`). Every key that reaches an action is parsed against that grammar first — directly with `parseStorageKey`, or through the form schema that carries it (`chartFormSchema`) — and the actions that act on an entity resolve the key from an ownership-checked row. The image pipeline goes one step further: the raw key must be the one that row already records, so `processAndStoreImage` **called on its own** cannot be made to re-encode a well-formed key the entity never named. That is a guarantee about the action, not about the whole flow: `chartFormSchema` accepts any well-formed `covers/…` key, so the chart save paths check the submitted cover keys themselves before their transaction — owner segment `unsaved` or the chart's own id, and no other chart's row already naming the key (item P13b, 2026-08-19). A session's save is checked the same way by `isSessionsOwnPhoto`: the photo its row already names, or a fresh upload filed under any of the user's projects that no session's row names (item F-11b, 2026-12-24). A part's picture is filed under the part's own id, and `isPartsOwnUpload` refuses any other key; it is shrunk before the row is written, so the row never names the raw upload (S-9).

### Stats Queries

- Each query accepts `userId`, uses `unstable_cache()` with a user-scoped key and the `"stats"` tag
- Invalidated by `revalidateTag("stats", { expire: 0 })` from any mutation that moves a statistic
- The stats page calls sixteen of them in one `Promise.allSettled()` for graceful degradation, then fetches its project picker list separately in its own try/catch
- `settled<T>()` unwraps each result to `T | null`, logging under a caller-supplied scope (`"stats"` by default; `/charts`, `/sessions`, the chart detail page and the dashboard shell pass their own). Next's control-flow signals (a redirect, a not-found, a prerender's bailout) are rethrown through `unstable_rethrow`, never logged as a failure

## Key Abstractions

| Abstraction                 | Location                           | Purpose                                                                                                             |
| --------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Lazy Singleton              | `db.ts`, `r2.ts`                   | Deferred init via Proxy/getter to avoid build-time env failures                                                     |
| Auth Edge                   | `src/proxy.ts`                     | Session gate ahead of routing; layout redirect is the second line                                                   |
| Auth Guard                  | `auth-guard.ts`                    | Single chokepoint for auth enforcement inside actions                                                               |
| Discriminated Union Results | All actions                        | `{ success: true } \| { success: false; error }` — never throw to client                                            |
| Gallery Transform           | `gallery-utils.ts`                 | Pure DB→UI type transformation with computed fields, including series identity                                      |
| Status Config               | `utils/status.ts`                  | `Record<ProjectStatus, {...}>` — single source for labels/colors                                                    |
| Factory Pattern             | `__tests__/mocks/factories.ts`     | Typed factories for 20 of the 24 Prisma models (none for a session's split or the three colour ticks) + mock client |
| nuqs URL State              | Gallery, stats, sessions, supplies | URL-persisted search/filter/sort state, series filter included                                                      |
| Stats Barrel                | `queries/stats/index.ts`           | Aggregated import path for the stats page's query set                                                               |
| Component Public API        | `features/supply-table/index.ts`   | Exports the table, adapters and types; sub-components stay internal                                                 |

## Architectural Constraints

- Requests pass `proxy.ts` before routing; nothing in `(dashboard)` renders for an unauthenticated session
- Server Components fetch data; Client Components receive props (split at top-level feature component)
- Pages that fetch more than one dataset parallelize with `Promise.all()` / `Promise.allSettled()`. It is a habit, not an invariant — around a dozen of the simpler dashboard pages still await sequentially (e.g. `shopping/page.tsx`), which is worth fixing when you are already in the file and is not a review finding on its own
- R2 keys stored in DB, presigned URLs generated per-render (1-hour expiry); image processing (sharp) is server-side only
- Stats queries share the `"stats"` cache tag; any mutation that moves a statistic must invalidate it with `revalidateTag("stats", { expire: 0 })`, and **every such mutation carries a test asserting its own call** (Beth's ruling, 2026-08-17). `supply-actions.ts` alone does so at 22 sites, most of which change neither stitch count nor status
- Ownership is checked directly on the three `userId`-carrying models and transitively on everything that hangs off a project; only true reference data is global (see the mutation sequence above)
- Calendar dates (session dates, project start/finish/FFO) are stored as UTC-midnight instants and read in UTC; only "now" is resolved in the user's timezone (see "Calendar dates")
- Security headers set globally in `next.config.ts` (CSP whitelists R2 origins)
- Component, form, action and testing conventions are in `.claude/rules/` — follow them there rather than duplicating them here
