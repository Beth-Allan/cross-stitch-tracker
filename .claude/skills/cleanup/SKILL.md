---
name: cleanup
description: The triage ritual — open drift rows, parked questions, maintenance-ledger triage, work-log hygiene, one decision at a time. Use when Beth types /cleanup, at every stage seal, or when she asks to go through the open decisions, questions, or the wart list.
---

# /cleanup — the triage ritual

Beth's triage door, runnable anytime and at every stage seal. The spec is
`docs/process/session-protocol.md` §8 → the `/cleanup` bullet, under §8's communication contract:
one decision at a time in the four-part frame; open drift rows first, then parked questions, then
maintenance-ledger triage (**trivial-batch · own-fix-item · accept-and-record**); every ruling
recorded the moment it is made; "skip this one" and "stop for today" always acceptable.

Two rules that are easy to break here: **an approved batch becomes its own `fix/` branch — never
code in the cleanup PR** (one concern per branch, protocol §9), and the log leaves every cleanup
**smaller** than it arrived — the archive-by-date rule applied (protocol §4), sealed stages
archived, consumed notes retired. This is the one door that reads the whole maintenance ledger,
and it reads it through a delegated subagent that returns the rows needing a decision (protocol
§8).

This door is also where Beth reorders the queue: it is hers to reorder anytime, and this is the
natural moment to ask.

**The look-back is this door's last step** (Beth's ruling D-59; there is no `/retro` door). At
most once a month — the journal's last `LOOK-BACK` line says when, and with none it is due — look at how the work has gone
since the previous one and bring Beth **at most three proposed changes to the process, at least
one of which must be a removal**, each as a decision in the four-part frame. What to look at and
where the outcome goes is in the `/cleanup` bullet (protocol §8).

This file is deliberately thin. It contains no process detail, and the protocol always wins.
