---
name: plan-feature
description: Beth's feature-planning door — a planning conversation that turns one feature wish into staged build-plan items. Use whenever Beth types /plan-feature or asks to plan, scope, or break down something she wants built.
---

# /plan-feature — plan one feature into build items

Beth's planning door, **Fable lane**. The spec is `docs/process/session-protocol.md` §8 → the
`/plan-feature` bullet, under §8's communication contract: a conversation with Beth that ends in
staged items in `docs/process/build-plan.md`, each brief in the shape that file's opening lines
state.

Four things bind the planning itself:

- **Domain-fact prerequisites first.** Planning stops where a fact is missing (protocol §7): an
  undocumented constant is a stop-and-ask, and the missing fact becomes a `/stitch-fact` session
  before the item is briefed — never a guess inside a done-when.
- **Requirements come from `CROSS_STITCH_TRACKER_PLAN.md`**, cited and never duplicated. If the
  wish contradicts the product spec, that is a drift row and Beth's ruling, not a quiet
  reinterpretation.
- **A brief is a goal and its evidence, not a list of steps**, and the rulings it rests on are
  quoted, not only numbered: the shape `build-plan.md` states in its opening lines.
- **UI items cite their canon.** A screen with no canon and no DesignOS reference cannot be
  briefed (hard rule 4) — it needs a `/design-session` first, and the brief says so.

The smallest complete piece is the unit (protocol §2 step 3's size check, Beth's ruling D-64):
each item is the smallest piece that can still be finished, checked and merged by itself, in one
session inside the context budget (protocol §9). A brief that holds separable jobs is split while
planning rather than discovered mid-build.

This file is deliberately thin. It contains no process detail, and the protocol always wins.
