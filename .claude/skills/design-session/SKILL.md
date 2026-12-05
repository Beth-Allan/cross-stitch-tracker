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
is for components. Every variant shown is archived to the "Cross Stitch Tracker" Claude Design
project (ruling D-08) via the `DesignSync` tool; the `/design-sync` skill is not installed here
and is not needed. How Impeccable is invoked is in CLAUDE.md, "Process authority".

**Canon has nowhere to land yet.** `docs/design/` exists and holds the DesignOS map, but
`docs/design/screens/` and the design-track scaffolding arrive with overhaul step 8, and **no
screen has canon today**. Until step 8 lands, say so plainly and offer to create the canon home
as part of this session, rather than improvising one.

The design-track inputs each surface inherits — Beth's earlier polish wishes, routed here by her
ruling D-10 — are in `docs/process/work-log/backlog.md` under "Design-track inputs". Read the
ones for this surface before showing anything.

This file is deliberately thin. It contains no process detail, and the protocol always wins.

If the session changed `DESIGN.md`, refresh its machine sidecar (`.impeccable/design.json`)
before closing — the `impeccable` skill with `document` as its argument, sidecar only.
