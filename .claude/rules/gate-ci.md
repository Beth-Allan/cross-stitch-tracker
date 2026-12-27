---
paths:
  - ".github/workflows/ci.yml"
  - "package.json"
---

# Gate detail — CI beyond the gate

> Loads when a session opens `ci.yml` or `package.json`. The gate's line, the fast path and the rest of the gate
> are in `quality-gates.md`, always loaded.

## CI's own steps

CI (`.github/workflows/ci.yml`) works out the change's scope first, then runs `npm run gate:notes`
for a notes-only PR and, for anything else, the two self-tests as steps of their own, the
test-removal check on a pull request (`gate-test-removals.md`), `npm run gate`, and then the proxy build check again
over the build the gate left (`gate-proxy.md`). The self-tests run twice in that case on purpose: their own steps are in the
review-gated workflow file, so dropping one from the ungated `gate` line of `package.json` cannot
stop CI running it (D-62, D-70). It is one job, so `build`, the required check, reports on every PR.
Each Action is pinned to a full commit SHA with its version as a comment, which Dependabot updates
together, and the job's token reads the repository and nothing else.
