# Testing

**Policy lives elsewhere.** `.claude/rules/testing-requirements.md` carries hard rule 2 and its
teeth — the failing test comes first, always; never weaken, skip, or delete a test to get green;
import from `@/__tests__/test-utils`, never `@testing-library/react`. It loads when a session opens a code or
test file. Test removals need Beth's approval on the record, which CI checks (the test-removal check):
`.claude/rules/test-removal.md`, which loads every session. **This file is the mechanical map** — what
exists, where, and how to write a test that matches the ones already here.

## Framework

**Vitest 5.1.2** with `@vitejs/plugin-react`. `vitest.config.ts`:

- Timezone pinned to `America/Edmonton` (D-25), so a date read in the local zone fails on CI,
  which runs in UTC, as it does here
- Environment `jsdom`; `globals: true` (so `describe`/`it`/`expect` need no import)
- Setup file `./src/__tests__/setup.ts`
- Include `src/**/*.test.ts`, `src/**/*.test.tsx`; alias `@` → `./src`
- `passWithNoTests: true` — worth knowing, because it means an empty run is a green run
- `clearMocks: false`, set on purpose: Vitest 5 defaults it to `true`, which clears every mock's
  recorded calls before each test. The suite was written without it, so each file clears its own.
  Clearing keeps a mock's programmed answer, which can satisfy the next test. Several files still
  lean on that; F-30 turns `mockReset` on for every file (D-122)
- `localStorage` in a test is jsdom's own. Vitest 5 puts it over the one Node defines from version
  25, so the Node switch Vitest 3 needed is gone (M-3)

Supporting libraries: `@testing-library/react` 16, `@testing-library/user-event` 14,
`@testing-library/jest-dom` 6 (matchers wired in setup).

## Commands

| Command                 | What it runs                               |
| ----------------------- | ------------------------------------------ |
| `npm test`              | `vitest run --reporter=verbose` — one pass |
| `npm run test:watch`    | the same, watching                         |
| `npm run test:coverage` | `vitest run --coverage`                    |

Tests are **a step of `npm run gate`**, which the pre-push hook runs in full on any change that is not notes only (`.claude/rules/quality-gates.md`). The suite itself
takes ~16s — the reason a full gate on every push of code is tolerable at all, and the reason there is no
excuse for pushing red.

## What exists

**274 test files · 4334 tests**, none of them end-to-end. The numbers go stale; the
suite footer does not. Run `npm test` and read the last line rather than trusting this paragraph.

**One end-to-end test sits outside the suite:** `e2e/click-through.spec.ts`, Playwright in WebKit
against a deployed preview. The merging session starts it on GitHub once per change that is not
notes-only, just before merging (W-17, D-137); no push, `npm test` or gate run does (item W-6b). Which address it may be pointed at
is tested in the suite, `src/__tests__/click-through-target.test.ts`, review-gated like the lock it tests. It is a report, not a gate: `.claude/rules/quality-gates.md`, "The click-through
test", is its home.

| Area                       | Files   |
| -------------------------- | ------- |
| `src/components/features/` | 135     |
| `src/lib/actions/`         | 27      |
| `src/lib/queries/stats/`   | 21      |
| `src/lib/utils/`           | 15      |
| `src/lib/validations/`     | 9       |
| `src/types/`               | 2       |
| `src/lib/` (root)          | 7       |
| `src/components/ui/`       | 2       |
| `src/__tests__/`           | 3       |
| `src/components/shell/`    | 1       |
| `src/components/hooks/`    | 1       |
| `src/components/` (root)   | 1       |
| `src/app/`                 | 5       |
| **Total**                  | **229** |

Inside `src/components/features/`, the weight sits in `stats/` (24), `supply-table/` (15),
`charts/` (15), `charts/project-detail/` (13), `gallery/` (12), `dashboard/` (11),
`charts/form-primitives/` (9) and `shopping/` (7). The stats feature directory is the single
largest test surface in the repo — larger than every server action put together.

`src/lib/queries/` holds `stats/` and, beside it, the reads several actions or pages share.

## File structure

### Colocated

`foo.test.tsx` sits beside `foo.tsx`. No `__tests__` mirror trees.

### Split families

Large action modules split their tests by concern rather than growing one file:

- `chart-actions.test.ts` · `-errors` · `-cover-image` · `-files` · `-gallery` · `-r2-cleanup` · `-settings`
- `storage/chart-file-actions.test.ts` · `-auth` · `-r2-failure` · `-scratch`
- `storage/upload-actions.test.ts` and `storage/image-storage.test.ts` · each with `-auth` · `-scratch`
- `storage/image-pipeline.test.ts` · the cover pipeline end to end, real `sharp` over an in-memory bucket

Follow the pattern when a test file outgrows readability: split by concern, keep the base name.

### `.gaps.test.tsx` — one file only, do not extend

One file carries a `.gaps.` infix
(`src/components/features/charts/project-detail/supplies-tab.gaps.test.tsx`; the add-supply row's
went into its sibling at F-24c). It holds
supplemental tests written after an implementation landed, for behaviour the sibling
`.test.tsx` never reached. The tests are real and stay. **New gap tests go in the ordinary
`.test.tsx` file** — nothing should acquire this suffix again. _(Renamed from a `.nyquist.`
infix in item P11; the old name came from a development process this repo no longer runs.)_

## Shared infrastructure — `src/__tests__/`

```
setup.ts              global setup
test-utils.tsx        customRender + RTL and userEvent re-export
mocks/factories.ts    every mock object creator
mocks/module-mocks.ts MOCK_PATTERNS — documentation, not runtime
mocks/index.ts        re-exports both
mocks/popover-command.tsx  the always-open Popover and Command, for a test that drives SearchableSelect;
                      imported by path inside vi.mock, not through the index
mocks/factories.test.ts    self-test of the factories
fixtures/*.test.ts             validate the catalogue files in prisma/fixtures/, one test file each
catalogues/*.test.ts           the catalogue loader and its fixture schema (prisma/catalogues/)
```

**`setup.ts`** imports the jest-dom matchers and polyfills `ResizeObserver` and
`Element.prototype.scrollIntoView`, both required by cmdk and Popover under jsdom.

**`test-utils.tsx`** wraps RTL's `render` in an `AllProviders` HOC — currently a passthrough, and
the place to add theme/auth context when a test needs one. It re-exports everything from
`@testing-library/react` and overrides `render`. Import from here, always.

**`fixtures/`** is not infrastructure — it holds tests that assert on shipped _data_. Today those
are the four thread catalogues (`dmc-threads.json`, `dmc-light-effects-threads.json`,
`kreinik-threads.json` and `weeks-dye-works-threads.json` in `prisma/fixtures/`) and the Mill Hill bead catalogue
(`mill-hill-beads.json`): that each passes the loader's own fixture schema, its brand block (name,
type, lines), known codes, and, for the threads, its discontinued marks and notes.
Every catalogue fixture added to `prisma/fixtures/` gets a test here, not in a feature directory. **`catalogues/`** tests the loader itself with the repo's Prisma mock: it lives in
`prisma/catalogues/`, outside Vitest's `src/` include, so its tests sit here.

### A real database, for queries that do their sums in SQL

`src/__tests__/stats-database.ts` starts `@prisma/dev`'s embedded Postgres inside the test file,
builds it from the real migrations and seeds sessions (about two seconds a file, no Docker).
Use it where the arithmetic happens in the database: a mocked `$queryRaw` hands back whatever the
test wrote, so it could never disagree with the SQL. `largestRead()` is the most rows any one query
returned, which is how a test holds a query to a bounded read, and `queries()` how many were made, which
holds a write over many rows to a few statements. It also tests what the database
itself refuses and what a delete takes with it (`parts-database.test.ts`,
`shared-projects-database.test.ts`), what a migration leaves on rows already there (its `rowsBefore`
option, in the second of those), and the order
parts end up in after a move (`parts-order.test.ts`), which splits an edited session keeps,
what giving sessions to a part replaces, what each part adds up to (`session-parts.test.ts`), what a finish does to a
project's progress (`part-finish.test.ts`), which part a chart's files are given to
(`part-files.test.ts`), which colours a part uses (`part-colours.test.ts`), the skeins its
stitches come to (`part-stitches.test.ts`), what a part's picture leaves in storage and what removing a
finished part takes with it (`part-pictures.test.ts`), how kitted a project reads while a colour is only so far
(`so-far-kitting.test.ts`), which piece of fabric each project is on after every write that links one
(`fabric-links.test.ts`), and which project is left holding a skein when sharing stops
(`stopping-sharing.test.ts`), which a mock cannot.
It has a single connection, so it runs two saves at once one after the other: a claim about those is
pinned by the order of calls, against the mock (`part-actions.test.ts`, `supply-actions.test.ts`).
Everything else keeps the mock.

### Factories

`mocks/factories.ts` is the only place mock objects are built. Prefer a factory over a hand-built
object; every one takes `Partial<T>` overrides and returns a fully typed `T`.

- **Entities** — `createMockDesigner`, `createMockSeries`, `createMockGenre`, `createMockChart`,
  `createMockProject`, `createMockStitchSession`
- **With-stats and chart-list views** — `createMockDesignerWithStats`, `createMockSeriesWithStats`,
  `createMockGenreWithStats`, `createMockDesignerChart`, `createMockSeriesChart`,
  `createMockGenreChart`, `createMockGalleryCard`
- **Relation-loaded** — `createMockProjectWithRelations`, `createMockChartWithRelations`
- **Supplies and fabric** — `createMockSupplyBrand`, `createMockThreadLine`, `createMockThread`,
  `createMockBead`, `createMockSpecialtyItem`, `createMockProjectThread`, `createMockProjectBead`,
  `createMockProjectSpecialty`, `createMockFabricBrand`, `createMockFabric`; and the lines as the
  skein calculator reads them, `DMC_LINE`, `UNKNOWN_LINE` and `USED_WHOLE_10M_LINE`
- **Storage and apps** — `createMockStorageLocation`, `createMockStitchingApp`
- **Harness** — `createMockPrisma()` (every method a `vi.fn()`, with a `$transaction` default
  handling both callback and array forms) and its `MockPrisma` type; `mockTransaction()` for a
  one-shot `$transaction` override
- **Assertions** — `assertSuccess(result)` / `assertFailure(result)` narrow the action return
  union and **throw on the wrong branch**, which is what stops a test from asserting nothing at
  all. Use them instead of `if (result.success)`.

## Mocking recipes

`vi.mock()` is hoisted by Vitest, so the calls stay in each test file. Factories supply the mock
objects; the wiring is per-file. `mocks/module-mocks.ts` records the standard shapes as the
`MOCK_PATTERNS` const — a reference to read, never imported at runtime.

### Server action test

```ts
import {
  createMockPrisma,
  createMockDesigner,
  assertSuccess,
  assertFailure,
} from "@/__tests__/mocks";

const mockAuth = vi.fn();
vi.mock("@/lib/auth", () => ({ auth: mockAuth }));

const mockPrisma = createMockPrisma();
vi.mock("@/lib/db", () => ({ prisma: mockPrisma }));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
```

The auth mock targets **`@/lib/auth`, not `@/lib/auth-guard`** — `requireAuth` imports `auth` from
there, so mocking the guard would mock away the thing under test. A `beforeEach` sets an
authenticated user; unauthenticated paths use `mockAuth.mockResolvedValueOnce(null)`.

Actions in the stats-invalidating set should assert `revalidateTag` was called, not just that the
write happened — a mutation that forgets the tag is a silent staleness bug and the test is the
only thing that catches it.

### Component test

```ts
vi.mock("@/lib/actions/designer-actions", () => ({ createDesigner: vi.fn() }));

const mockRouter = { push: vi.fn(), refresh: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => mockRouter }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }) => <a href={href} {...rest}>{children}</a>,
}));
```

## Categories in use

| Category            | What it covers                                       | Example                        |
| ------------------- | ---------------------------------------------------- | ------------------------------ |
| **Unit**            | pure functions, validators, query helpers            | `skein-calculator.test.ts`     |
| **Hook**            | hooks via `renderHook`                               | `use-gallery-filters.test.ts`  |
| **Component**       | rendering, interaction, error states, a11y           | `gallery-card.test.tsx`        |
| **Server action**   | auth guard, Zod boundary, happy path, error branches | `designer-actions.test.ts`     |
| **Integration-ish** | real child rendering, mocked server                  | `project-detail-page.test.tsx` |
| **Fixture data**    | shipped seed data shape                              | `dmc-threads.test.ts`          |

Series is fully covered across the layers and is the pattern to copy for a new feature:
`series-actions.test.ts`, `validations/series.test.ts`, `utils/series-progress.test.ts`, four
component tests in `src/components/features/series/`, and `charts/series-tab-content.test.tsx`.

## Coverage

Configured, collected on demand, **no thresholds enforced**:

```ts
coverage: {
  provider: "v8",
  reporter: ["text", "lcov"],
  include: ["src/**/*.{ts,tsx}"],
  exclude: ["src/__tests__/**", "src/generated/**", "src/**/*.test.{ts,tsx}", "src/app/manifest.ts"],
}
```

No threshold is deliberate: a coverage number is not the bar, and adding low-value tests to lift
one is itself a review finding (`.claude/rules/testing-requirements.md`). Adding a threshold would
be a gate-config change, which is drift.
