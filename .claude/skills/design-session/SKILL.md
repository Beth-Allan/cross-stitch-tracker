---
name: design-session
description: Beth's design door — the rolling design track, where she reacts to visual variants and her approval makes canon. Use whenever Beth types /design-session or wants to look at, react to, or decide on how the app looks — colour, type, layout, a screen's whole shape.
---

# /design-session — the design track

Beth's design door, **Fable lane**. The spec is `docs/process/session-protocol.md` §8 → the
`/design-session` bullet, under §8's communication contract. The heart of it: **Beth reacting to
variants IS the review** — variants first, opinions second; her approval makes canon; canon lands
in `docs/design/screens/<slug>.md`; and **that landing queues a fidelity rebuild item on the
build track**. Canon never merges straight into code.

One mechanic that is easy to get wrong: **full-page variants are shown as private artifact links,
never in the Claude Design pane** — the pane crunches whole pages into unreadable cards. The pane
is for components. **Every variant shown is kept on its private artifact page, which is the archive**
(ruling D-182: Claude Design has closed, so nothing is filed there and no `DesignSync` tool is
needed), with the page's address and each drawing's address in the screen's canon. How the pages are
made is in `docs/process/work-log/notes.md`, "Design drawings". How Impeccable is invoked is in
CLAUDE.md, "Process authority".

**Canon lands in `docs/design/screens/<slug>.md`.** Two files are there, `parts.md` (DS-7) and
`shared-projects.md` (DS-8): read one before writing the next, and keep its shape. The rest of the
design-track scaffolding (the screens manifest, DS-1's palette and type) arrives with overhaul step
8: until DS-1 has run, a canon says it is layout only.

The design-track inputs each surface inherits — Beth's earlier polish wishes, routed here by her
ruling D-10 — are in `docs/process/work-log/backlog.md` under "Design-track inputs". Read the
ones for this surface before showing anything.

This file is deliberately thin. It contains no process detail, and the protocol always wins.

If the session changed `DESIGN.md`, refresh its machine sidecar (`.impeccable/design.json`)
before closing — the `impeccable` skill with `document` as its argument, sidecar only.
