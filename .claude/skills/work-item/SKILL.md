---
name: work-item
description: Start a build session on one build-plan item. Use when Beth or a handoff note asks to run /work-item <id>, build a specific item (e.g. "build F-1"), or start the next queued build-plan item. The argument is the item id from docs/process/build-plan.md.
---

# /work-item — build one build-plan item

A build door. The spec is `docs/process/session-protocol.md` §2 (work-item session flow) — read
it first and follow it exactly: its reading order, scope confirmation, size check, TDD (§3), the
definition of done, and the ship steps. §1 (session mechanics) and §9 (session-wide rules) apply
as in every session.

Three hard rules get skipped under pressure in a build session, so check yourself against them
by number (they are written once, in CLAUDE.md): **hard rule 2** — the failing test comes first,
and catching yourself writing implementation first means stop, delete, start over; **hard rule
4** — no UI from scratch; **hard rule 7** — warts to the ledger, with wishes to the backlog and
contradictions to drift, so the branch carries only its own change.

Ship by §2 step 6 and the before-merge list (§5). A review-gated diff does not merge here at
all — it stops at `built, awaiting review` for a fresh `/review`.

This file is deliberately thin. It contains no process detail, and the protocol always wins.
One item per session, on its own `item/<id>-<slug>` branch. The session's close is in CLAUDE.md,
"Session discipline".
