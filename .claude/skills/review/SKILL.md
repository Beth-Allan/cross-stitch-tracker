---
name: review
description: The review gate for a built item that touched a sensitive core — any path in .claude/hooks/review-gated-paths.txt, the one list (schema and migrations, auth, the calculators, the stats cache layer, the R2 storage family, the fence's own hooks, settings and CI). Use when a work-log item sits at "built, awaiting review" or Beth asks for the review of a finished item. Never for work built in this same session.
---

# /review — the review gate

A build door, **Fable lane**. The spec is `docs/process/session-protocol.md` §5 (review policy +
sensitive cores) — follow its flow and its seven-point checklist verbatim. The cores are the
paths in **`.claude/hooks/review-gated-paths.txt`, the one list**; changing it is a gate-config
change — drift, and Beth's ruling on the record.

**The one absolute: this session must be fresh, and the builder never reviews or merges its own
gated work** (hard rule 3). Since W-3 the review fence holds it mechanically (protocol §5; Beth's
rulings D-55 ③ and D-57, which **superseded D-03**'s "no `guard-merge`"): a merge of a sensitive
PR is refused for the session that opened it, and refused until a PR comment carries the layer-3
record. Builder and reviewer share one GitHub account, so the fence makes this review impossible
to forget, not impossible to fake. Posting the record for a review that did not pass, or from the
session that built the item, breaks hard rule 3 in plain sight.

Check out the branch and run the gate yourself — a review that trusts the builder's green is not
a review. **Pass:** post the layer-3 record as a PR comment, its line reading exactly

    Layer-3 review — passed in a fresh `/review` session

then squash-merge with `gh pr merge <number> --squash --delete-branch`, work-log status
`reviewed`, a one-line REVIEW note in the journal (protocol §4). Post it after any fix you land:
the fence counts only a record newer than the latest commit. A merge refused anyway is the fence
telling you why. **Findings:** PR comments plus a REVIEW block in the PR, pointed to by
a dated journal line; fixes land on the same branch
(trivial ones the reviewer may fix); re-review only the delta.

The bundled `/code-review` skill is a fine tool to lean on inside this door, and on ordinary PRs
it is the first of layer 1's two passes (§5) — it is not a substitute for this gate, which also
checks done-whens, domain-fact provenance, and the work log.

This file is deliberately thin. It contains no process detail, and the protocol always wins.

Session end (protocol §1): update the Up-next queue at the top of `docs/process/work-log.md`,
then close by telling Beth the queue's new top row — the literal thing she types next.
