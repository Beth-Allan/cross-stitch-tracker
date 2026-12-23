# Testing Requirements

> Protocol §3 (`docs/process/session-protocol.md`) points here: this file is the mechanical
> detail for writing a test in this repo, and the one home of it.

The rule itself is hard rule 2 in CLAUDE.md. This file is how. Catching yourself writing
implementation first means stop, delete, start over.

A work item demonstrates its done-when test-first, clause by clause. **Never a single "add tests"
step at the end.**

## Removing, renaming or skipping a test

Hard rule 2 asks Beth first, and CI holds it: **a pull request that loses a test title or gains a
skip fails** unless a commit carries her approval as a trailer (D-71; mechanics in
`quality-gates.md`). A test that only moves keeps its title and needs nothing. Otherwise:

1. Ask Beth (a test removal is a wanted stop, protocol §9), or find the ruling that changed the
   behaviour the test pinned.
2. Record her word in `docs/process/work-log/drift.md` (where test removals go), unless the ruling
   already says it.
3. Put the trailer in a commit's **last paragraph, beside `Co-Authored-By:`**, **on one line**
   (git reads trailers from nowhere else, and a quote wrapped onto a second line breaks the block,
   so the check refuses; an empty commit is fine for a late approval):

   ```
   Test-Removal-Approved: D-48 — Beth, 2026-11-20: "<her words, verbatim>"
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```

## Test infrastructure

- Import `render`, `screen`, `userEvent` (and the rest of the library) from
  `@/__tests__/test-utils` — **never** `@testing-library/react` or `@testing-library/user-event`
  directly. `test-utils` re-exports both, with this project's `customRender` as `render`.
- The suite runs in `America/Edmonton` wherever it runs (`vitest.config.ts`, D-25), so a calendar
  date read in the local zone fails on CI too.
- Import shared mocks and factories from `@/__tests__/mocks/` (`factories.ts`,
  `module-mocks.ts`, both re-exported from the index). Do not duplicate mock setup per file.
- Prefer a factory over a hand-built object.
- Colocate: `foo.test.tsx` beside `foo.tsx`.

## What deserves a test

- **Server actions** — auth guard, Zod validation, happy path, error responses
- **Utilities and calculations** — boundary conditions, edge cases
- **Components** — rendering, user interaction, error states, accessibility
- **Forms** — validation messages, submission flow, field interactions

Test failure modes, not just happy paths: auth expiry, network errors, missing data.

**An expected value comes from somewhere other than the code under test** (D-65): a literal
worked out by hand, a figure in `docs/domain/`, the spec's own example. An assertion that
recomputes its answer the way the code does (`expect(total(a, b)).toBe(a + b)`) passes by
construction and can never disagree with the code.

## The per-mutation stats-invalidation rule

**Every stats-visible mutation carries a test asserting its own
`revalidateTag("stats", { expire: 0 })` call** — Beth's ruling, 2026-08-17
(`docs/process/work-log/drift.md`). This is the adopted protection *instead of* review-gating the
caller files: a path gate can only watch files that already do the right thing, and the failure
mode is a mutation that never had the line.

A mutation is stats-visible when its write can move a figure on `/stats` — anything touching
charts, projects, sessions, supplies, designers, or genres. When it is a close call, invalidate:
an unnecessary recomputation is cheap, a stale number is a bug Beth has to notice herself.

The test is one assertion per mutation, colocated in the action file's own test:

```ts
it("createThread calls revalidateTag('stats') after successful creation", async () => {
  mockPrisma.thread.create.mockResolvedValueOnce(createMockThread());
  const { createThread } = await import("./supply-actions");
  const { revalidateTag } = await import("next/cache");

  const result = await createThread({ ... });

  assertSuccess(result);
  expect(vi.mocked(revalidateTag)).toHaveBeenCalledWith("stats", { expire: 0 });
});
```

**Name the mutation in the test title** so the coverage is greppable — that is the requirement.
Where a file is organised by concern, group the assertions in a `describe("cache invalidation", …)`
block (`chart-`, `designer-`, `genre-`, `supply-actions`); where it is already organised per action,
the assertion lives in that action's own describe (`session-actions`). Either way **every file
carries at least one negative** — a rejected write (ownership failure, missing record) that must
**not** invalidate. Adding a new mutation without its assertion is a review finding.

**Mock trap:** an action test's `vi.mock("next/cache", …)` factory must list `revalidateTag`
alongside `revalidatePath`. Omit it and the call throws inside the action's own `try`, so the
whole mutation returns its generic `{ success: false }` — the test fails on a wrong-looking
business error instead of naming the missing mock. `MOCK_PATTERNS.cache` in
`@/__tests__/mocks/module-mocks.ts` carries the correct shape.

The reader side of the same layer is `src/lib/queries/stats/`, which is review-gated; its TTL
windows are the named constants in `stats/utils.ts`, never bare numbers.

## What does not

Pure markup and styling changes (verify by looking at the page) and doc/process/tooling changes.
**Adding low-value tests to look thorough is itself a review finding.**
