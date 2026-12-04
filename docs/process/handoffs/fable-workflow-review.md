# Handoff — Fable's independent review of the workflow review

_Written 2026-12-04 by the Opus 5.5 session that wrote the review. Queue row 1. Fable lane, high
effort. Delete this file when the session finishes._

## Why you're here

Beth paused before C-1a for a review of the Claude Code machinery: sessions start about 20% full,
and most process rules rely on memory. The Opus session researched it through seven subagents and
wrote `docs/process/workflow-review-2026-12.md` (also a Claude Doc Beth reads:
https://claude.ai/artifact/8ExZAjKzHViwjsMQRRtAbW). Beth adopted all nine decisions (**D-55** in
`docs/process/work-log/drift.md`), then asked for a second perspective from you before any of the
work starts.

**You did not write this review, and you're not here to approve it.** Find what is wrong, missing,
overbuilt or badly ordered. The builder's summary is not evidence, so check the claims at the
source. Agreeing with a decision is fine when you've checked it.

## Context hygiene: this matters, because the review is about it

- **Don't read these files whole:** `docs/process/work-log.md` (491 KB), `maintenance-ledger.md`
  (306 KB), `build-plan.md` (186 KB), `work-log/drift.md` (121 KB). Use `grep -n`, headings and
  `sed -n` ranges.
- Delegate heavy reading and first-hand verification to subagents (Sonnet is enough for
  reading). Give each the question and the files, not your conclusion. Keep this session under
  about 150k tokens.

## What to do

1. **Read the report**, then `CLAUDE.md`, `.claude/settings.json`, `.claude/hooks/`, the skill files
   in `.claude/skills/`, and the protocol sections the report cites (§1, §2, §5, §8, §9 of
   `docs/process/session-protocol.md`).
2. **Verify the load-bearing claims first-hand:**
   - Claude Code reads `paths:`, not `globs:`, in `.claude/rules/` frontmatter
     (code.claude.com/docs/en/memory.md).
   - `settings.json` pre-allows `gh pr merge`, and nothing reads `review-gated-paths.txt`.
   - The Prettier-padding figures, and the estimate of 50–100k tokens of mandatory reading for
     `/work-item`.
   - The sibling patterns exist as described:
     - `../ffh-horse-database/scripts/check-conventions.sh` (20 KB cap)
     - `.claude/hooks/session-status.sh`, `guard-merge.sh`, `shell_commands.py`
     - `scripts/check-test-removals.py`
     - `../topline-game/toplinesim/.claude/agents/fix-reviewer.md` and
       `.github/workflows/second-look.yml`
   - Open questions the report flagged:
     - Does Vercel's `web-design-guidelines` skill fetch its rules live?
     - What do Impeccable's global hooks inject, and what do they cost?
     - Which Neon plan is in use, and what is its restore window?
3. **Judge it as a senior developer and a UI/UX developer would.** What is missing? What is
   overkill for a single-user app? Weigh it against TopLineSim's own retro: three process commits
   for every feature commit. Does anything conflict with Beth's standing rulings D-01–D-14
   (`WORKFLOW-OVERHAUL-HANDOFF.md` §2 only)? Does the model routing match Anthropic's prompting
   guides for Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5 on platform.claude.com? Is the order of
   work right?
4. **Append your findings to the report** as a final section, "Independent review — Fable,
   <date>": per decision, agree or disagree with the reason, then corrections and anything
   missing. Mirror it into the Claude Doc through the Claude Docs connector, as a new section at
   the end.
5. **If you would change a ruling**, ask Beth: a plain-language question with options and a
   recommendation (protocol §8). Record her answer as D-56 onward.
6. **Write Stage W's briefs in `build-plan.md`**, in the existing brief format (objective, cited
   specs, traps, literal done-when):
   - Full briefs for W-1, W-2 and W-3.
   - Short stubs for W-4 to W-7 and for the codebase review.
   - In each brief, name every gate change it makes and whether it touches a review-gated path.
   - Queue rows 2–4 already point at these briefs.
7. **Update the queue.** Pop row 1. Keep W-1 to W-3 ahead of C-1a (D-55 ⑨). Slot W-4 to W-7 and the
   codebase review with Beth's word.
8. **Merge the docs PR on branch `docs/workflow-review`.** This session is its layer-1 review. It is
   docs only, so there is no preview to show. It merges on Beth's word.
9. **Update the work log** and tell Beth the queue's next row, the literal thing to type.
