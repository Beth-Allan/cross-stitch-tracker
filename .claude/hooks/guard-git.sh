#!/usr/bin/env bash
# Claude Code PreToolUse guard on every Bash call: the one hook entry the fence runs through.
# Claude Code reads its settings when a session starts, so a new entry would do nothing until the
# next one; this file is read from the working copy on every call instead.
#
# ① The git fence (CLAUDE.md hard rules 1 + 6; .claude/rules/git-workflow.md) refuses:
#   - git commit with the hook-bypass flag or its -n short form, or with core.hooksPath set by -c
#   - the hooks switched off another way: HUSKY=0 set for any command or exported, or
#     core.hooksPath moved off .husky/_ by git config (another value, an unset)
#   - git push with a force flag, a +refspec or the hook-bypass flag
#   - git push naming main as the target ref — main moves only by squash-merged PR
#   - any git push while checked out on main (sessions branch first, always)
#   - gh pr merge --admin (bypasses the required status checks) and --auto (merges later, unchecked)
# ② The note of who opened a PR: each `gh pr create` adds this session's id and the PR's branch to
#   .claude/run/pr-openers.tsv, which is git-ignored and kept out of .git/, where the harness has
#   refused writes before.
# ③ The review fence (session-protocol §5): each `gh pr merge` goes to merge_guard.py, which
#   refuses a sensitive PR's merge by the session that opened it or without its records, and any
#   other PR's merge, records alone apart, without the layer-1 record its kind needs. A merge must name its PR, and through `gh api` or
#   with --auto it is refused, so the PR checked is always the PR merged; a sensitive one must also
#   name its reviewed commit with --match-head-commit, so GitHub refuses it if the head has moved.
#
# Only commands that are actually run count: shell_commands.py splits the line into simple
# commands, so a commit message, a heredoc or a grep that merely names a flag is not refused.
# Exit 2 blocks the call and hands the message to the session, which relays it to Beth.
set -uo pipefail

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="${CLAUDE_PROJECT_DIR:-$(cd "$here/../.." && pwd)}"
payload="$(cat)"
[ -z "$payload" ] && exit 0

refuse() {
  echo "BLOCKED by .claude guard ($1): $2" >&2
  exit 2
}

git_fence() {
  echo "BLOCKED by .claude guard (guard-git): $1" >&2
  echo "Non-negotiable in this repo (CLAUDE.md hard rules 1 + 6; .claude/rules/git-workflow.md)." >&2
  echo "Never bypass hooks, force-push, or move main directly — fix the underlying failure, work on a branch, and merge by squash-merged PR on green CI." >&2
  exit 2
}

read_commands() {
  printf '%s' "$payload" | /usr/bin/python3 "$here/shell_commands.py" "$@" 2>/dev/null
}

[ -x /usr/bin/python3 ] ||
  git_fence "/usr/bin/python3 cannot run, so no command can be read. Next: tell Beth; nothing passes until it runs again"

# The session's id, and the folder the call runs in (a worktree, say), from the payload.
facts="$(printf '%s' "$payload" | /usr/bin/python3 -c 'import json,sys
try:
    j = json.load(sys.stdin)
    print(j.get("session_id") or "")
    print(j.get("cwd") or "")
except Exception:
    pass' 2>/dev/null)"
session="$(printf '%s\n' "$facts" | sed -n 1p)"
where="$(printf '%s\n' "$facts" | sed -n 2p)"
[ -d "$where" ] || where="$root"

branch="$(git -C "$where" branch --show-current 2>/dev/null)"
reason="$(read_commands git-guard "$branch")" ||
  git_fence "the command could not be read (shell_commands.py failed) — split it into simpler calls"
[ -n "$reason" ] && git_fence "$reason"

creates="$(read_commands pr-creates)" ||
  refuse "review fence" "the command could not be read (shell_commands.py failed) — split it into simpler calls."
if [ -n "$creates" ]; then
  if printf '%s\n' "$creates" | grep -qx 'switch:'; then
    refuse "review fence" "this call changes branch or folder and opens a PR, so the note of which session opened it could name the wrong branch. Next: switch in one call and run gh pr create in its own."
  fi
  if [ -n "$session" ]; then
    mkdir -p "$root/.claude/run"
    while IFS= read -r line; do
      head="${line#create:}"
      head="${head#*:}"
      [ -z "$head" ] && head="$branch"
      [ -n "$head" ] && printf '%s\t%s\t%s\n' "$session" "$head" "$(date -u +%Y-%m-%dT%H:%MZ)" >>"$root/.claude/run/pr-openers.tsv"
    done <<<"$creates"
  fi
fi

merges="$(read_commands merges)" ||
  refuse "review fence" "the command could not be read (shell_commands.py failed) — split it into simpler calls."
[ -z "$merges" ] && exit 0
if printf '%s\n' "$merges" | grep -qx 'merge-elsewhere:'; then
  refuse "review fence" "this merge names a repository with -R, which the fence does not check. Next: merge from this repository's folder with gh pr merge <number>."
fi
if printf '%s\n' "$merges" | grep -qE $'^merge:(\t|$)'; then
  refuse "review fence" "this merge names no PR, so the fence could check a different one from the one merged. Next: name it — gh pr merge <number> --squash --delete-branch."
fi
while IFS=$'\t' read -r ref match; do
  verdict="$(/usr/bin/python3 "$here/merge_guard.py" "${ref#merge:}" "$session" "$root" "$match" 2>&1)" ||
    refuse "review fence" "the merge guard itself failed, so nothing was checked: ${verdict:-no message}. Next: tell Beth; the fence refuses rather than guess."
  [ -n "$verdict" ] && refuse "review fence" "$verdict"
done <<<"$merges"
exit 0
