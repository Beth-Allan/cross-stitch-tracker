---
name: review
description: The review gate for a built item that touched a sensitive core — any path in .claude/hooks/review-gated-paths.txt, the one list of protected files. Use when a work-log item sits at "built, awaiting review" or Beth asks for the review of a finished item. Never for work built in this same session.
---

# /review — the review gate

A build door, **Fable lane**. The spec is `docs/process/session-protocol.md` §5 (review policy +
sensitive cores) — follow its flow and its seven-point checklist verbatim. The cores are the
paths in **`.claude/hooks/review-gated-paths.txt`, the one list**; what changing it takes is in §5,
Layer 3.

**The one absolute: this session must be fresh, and the builder never reviews or merges its own
gated work** (hard rule 3). Since W-3 the review fence holds it mechanically (protocol §5; Beth's
rulings D-55 ③ and D-57, which **superseded D-03**'s "no `guard-merge`"): a merge of a sensitive
PR is refused for the session that opened it, and refused until a PR comment carries the layer-3
record naming the PR's head commit. Builder and reviewer share one GitHub account, so the fence makes this review impossible
to forget, not impossible to fake. Posting the record for a review that did not pass, or from the
session that built the item, breaks hard rule 3 in plain sight.

The item's brief prints with `npm run -s brief:only <id>` (§2). Check out the branch and run the gate yourself — a review that trusts the builder's green is not
a review. **Pass, in protocol §5's order:** commit and push any fix plus the work log's
`reviewed` status and REVIEW journal line first; start and read the click-through run
(`git-workflow.md`, the before-merge list); then post the layer-3 record as a PR comment, its
line reading exactly

    Layer-3 review — passed in a fresh `/review` session of commit <hash>

with the full 40-character hash of the commit you read (`git rev-parse HEAD`), checked equal to
`gh pr view <number> --json headRefOid -q .headRefOid`; then squash-merge with `gh pr merge
<number> --squash --delete-branch --match-head-commit <hash>`, committing nothing in between. The fence counts only a
record naming the PR's head, so a push after it needs a fresh one. A merge refused anyway is the fence
telling you why. **Findings:** PR comments plus a REVIEW block in the PR, pointed to by
a dated journal line; fixes land on the same branch
(trivial ones the reviewer may fix); re-review only the delta.

The bundled `/code-review` skill is a fine tool to lean on inside this door, and on ordinary PRs
on code it is the first of layer 1's two passes (§5; the second is the `checklist-reviewer` agent,
which a notes-only PR takes alone) — it is
not a substitute for this gate, which also checks done-whens, domain-fact provenance, and the work
log.

This file is deliberately thin. It contains no process detail, and the protocol always wins.
