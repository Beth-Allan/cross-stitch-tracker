#!/usr/bin/env bash
# Self-test for guard-git.sh, the reader it uses (shell_commands.py) and the review fence
# (merge_guard.py). The harness and the command-reading cases came from another project's guard;
# the fence's cases are this repo's own. Each case feeds guard-git.sh the
# stdin JSON a real Claude Code PreToolUse call carries and asserts allow (exit 0) or refuse
# (exit 2). Branch-dependent cases use throwaway git repos; GitHub's answers come from a stub `gh`
# put first on PATH, so no real PR is read, merged or commented on. `npm run gate` runs this, so
# CI and pre-push run it too:
#   bash .claude/hooks/test-guards.sh
set -u

HOOKS="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PASS=0
FAIL=0
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT

bash_payload() { /usr/bin/python3 -c 'import json,sys; print(json.dumps({"tool_name":"Bash","tool_input":{"command":sys.argv[1]}}))' "$1"; }
# session_payload <session id> <command> — the payload with the session_id Claude Code sends.
session_payload() { /usr/bin/python3 -c 'import json,sys; print(json.dumps({"session_id":sys.argv[1],"tool_name":"Bash","tool_input":{"command":sys.argv[2]}}))' "$1" "$2"; }
# cwd_payload <session id> <folder> <command> — and the folder the call runs in.
cwd_payload() { /usr/bin/python3 -c 'import json,sys; print(json.dumps({"session_id":sys.argv[1],"cwd":sys.argv[2],"tool_name":"Bash","tool_input":{"command":sys.argv[3]}}))' "$1" "$2" "$3"; }

pass() { PASS=$((PASS + 1)); }
fail() {
  FAIL=$((FAIL + 1))
  echo "FAIL: $1"
}

# check <label> <expected-exit> <hook> <payload> [CLAUDE_PROJECT_DIR]
check() {
  local label="$1" want="$2" hook="$3" payload="$4" dir="${5:-}"
  local got
  if [ -n "$dir" ]; then
    printf '%s' "$payload" | CLAUDE_PROJECT_DIR="$dir" bash "$HOOKS/$hook" >/dev/null 2>&1
  else
    printf '%s' "$payload" | bash "$HOOKS/$hook" >/dev/null 2>&1
  fi
  got=$?
  if [ "$got" -eq "$want" ]; then pass; else fail "$label (wanted exit $want, got $got)"; fi
}

# refuses_with <label> <payload> <CLAUDE_PROJECT_DIR> <text the refusal must contain>
refuses_with() {
  local label="$1" payload="$2" dir="$3" text="$4" said got
  said="$(printf '%s' "$payload" | CLAUDE_PROJECT_DIR="$dir" bash "$HOOKS/guard-git.sh" 2>&1 >/dev/null)"
  got=$?
  if [ "$got" -ne 2 ]; then
    fail "$label (wanted a refusal, got exit $got)"
  elif [[ "$said" != *"$text"* ]]; then
    fail "$label (the refusal does not say '$text': $said)"
  else
    pass
  fi
}

# assert_wired <label> <event> <matcher> <hook script>
# A guard only runs if .claude/settings.json points the event at it, and a config line can be
# dropped by accident — so the wiring itself is asserted, not assumed.
assert_wired() {
  if /usr/bin/python3 -c '
import json, sys
settings, event, matcher, script = sys.argv[1:5]
for group in json.load(open(settings)).get("hooks", {}).get(event, []):
    if group.get("matcher") != matcher:
        continue
    for hook in group.get("hooks", []):
        if hook.get("command", "").strip().endswith(script + "\""):
            sys.exit(0)
sys.exit(1)
' "$HOOKS/../settings.json" "$2" "$3" "$4"; then pass; else fail "$1 ($4 is not wired to $2 / $3)"; fi
}

mkrepo() {
  local dir branch="$1"
  dir="$(mktemp -d "$SCRATCH/repo.XXXXXX")"
  git -C "$dir" init -qb main
  git -C "$dir" -c user.email=t@t -c user.name=t commit --allow-empty -qm base
  [ "$branch" != "main" ] && git -C "$dir" checkout -qb "$branch"
  echo "$dir"
}

repo_item="$(mkrepo item/test)"
repo_main="$(mkrepo main)"

# ---- guard-git ---------------------------------------------------------------
check "allow git status"                 0 guard-git.sh "$(bash_payload 'git status')"
check "allow clean commit"               0 guard-git.sh "$(bash_payload 'git commit -m "add feature"')"
check "allow commit --amend"             0 guard-git.sh "$(bash_payload 'git commit --amend -m x')"
check "deny commit --no-verify"          2 guard-git.sh "$(bash_payload 'git commit --no-verify -m x')"
check "deny commit -nm"                  2 guard-git.sh "$(bash_payload 'git commit -nm x')"
check "deny push --force"                2 guard-git.sh "$(bash_payload 'git push --force origin foo')"
check "deny push -f"                     2 guard-git.sh "$(bash_payload 'git push -f')"
check "deny push --force-with-lease"     2 guard-git.sh "$(bash_payload 'git push --force-with-lease')"
check "deny push origin main"            2 guard-git.sh "$(bash_payload 'git push origin main')"
check "deny push other-remote main"      2 guard-git.sh "$(bash_payload 'git push github-bethallan main')"
check "deny push HEAD:main"              2 guard-git.sh "$(bash_payload 'git push origin HEAD:main')"
check "deny merge --admin"               2 guard-git.sh "$(bash_payload 'GH_TOKEN=x gh pr merge 5 --squash --admin')"
check "allow empty payload"              0 guard-git.sh '{}'
check "allow push branch from branch"    0 guard-git.sh "$(bash_payload 'git push -u origin item/1.1-x')" "$repo_item"
check "deny any push while on main"      2 guard-git.sh "$(bash_payload 'git push origin item/1.1-x')" "$repo_main"
check "deny a tag push from main"        2 guard-git.sh "$(bash_payload 'git push origin v1.0')" "$repo_main"

# ---- guard-git reads simple commands ---------------------------------------
# It used to test the whole command line, so an `-n` or `-f` belonging to some other command on
# the same line read as a bypass, and so did prose naming one.
# Each false alarm is a case that now passes, and each real bypass hidden in a chain, a
# subshell, a wrapper or a later line still fails.
check "git: allow sed -n chained ahead of a commit" 0 guard-git.sh \
  "$(bash_payload "sed -n '38,48p' scripts/check-work-log.ts && git commit -m x")"
check "git: allow a commit beside an unrelated sed -n" 0 guard-git.sh \
  "$(bash_payload 'git add -A && git commit -m "W-3: x" && sed -n 1,5p docs/process/work-log.md')"
check "git: allow grep -n after a commit" 0 guard-git.sh "$(bash_payload 'git commit -m x && grep -n foo bar.txt')"
check "git: allow head -n and sort -n beside a commit" 0 guard-git.sh "$(bash_payload 'head -n 5 a.txt | sort -n; git commit -m x')"
check "git: allow a heredoc of prose about the bypasses" 0 guard-git.sh "$(bash_payload "cat >> docs/process/maintenance-ledger.md <<'EOF'
| guard-git refuses a git commit whenever a sed -n sits beside it; never git commit --no-verify, never git push --force origin main |
EOF")"
check "git: allow a commit message naming the bypass" 0 guard-git.sh \
  "$(bash_payload 'git commit -m "guard-git refuses git commit -n and --no-verify"')"
check "git: allow a commit message naming every refused flag" 0 guard-git.sh \
  "$(bash_payload 'git commit -m "refuses git -C . push origin main, git push origin +item/x, git push --force and --no-verify"')" "$repo_item"
check "git: allow a message attached to -m" 0 guard-git.sh "$(bash_payload 'git commit -mnote')"
check "git: allow -am" 0 guard-git.sh "$(bash_payload 'git commit -am "x"')"
check "git: allow a push beside an rm -f" 0 guard-git.sh "$(bash_payload 'git push -u origin item/1.1-x && rm -f /tmp/x')" "$repo_item"
check "git: allow --admin in prose" 0 guard-git.sh "$(bash_payload "echo 'never gh pr merge --admin' > /tmp/x")"
check "git: allow a comment naming the bypass" 0 guard-git.sh "$(bash_payload 'git commit -m x  # not git commit --no-verify')"
check "git: deny -n behind cd &&" 2 guard-git.sh "$(bash_payload 'cd /tmp && git commit -n -m x')"
check "git: deny --no-verify after an env assignment" 2 guard-git.sh "$(bash_payload 'GIT_AUTHOR_NAME=x git commit --no-verify -m y')"
check "git: deny -anm behind git -C" 2 guard-git.sh "$(bash_payload 'git -C /tmp/repo commit -anm x')"
check "git: deny a commit inside bash -c" 2 guard-git.sh "$(bash_payload "bash -c 'git commit -n -m x'")"
check "git: deny a commit on a later line" 2 guard-git.sh "$(bash_payload $'echo start\ngit commit --no-verify -m x')"
check "git: deny a commit after a comment line" 2 guard-git.sh "$(bash_payload $'# a comment, don\'t mind me\ngit commit -n -m x')"
check "git: deny a line-continued --no-verify" 2 guard-git.sh "$(bash_payload $'git commit \\\n  --no-verify -m x')"
check "git: deny a commit a shell heredoc runs" 2 guard-git.sh "$(bash_payload "bash <<'EOF'
git commit -n -m x
EOF")"
check "git: deny a commit in a quoted substitution" 2 guard-git.sh "$(bash_payload 'echo "$(git commit --no-verify -m x)"')"
check "git: deny the hooks switched off by -c" 2 guard-git.sh "$(bash_payload 'git -c core.hooksPath=/dev/null commit -m x')"
check "git: deny --force inside a subshell" 2 guard-git.sh "$(bash_payload '(cd /tmp && git push --force origin foo)')"
check "git: deny a +refspec force-push" 2 guard-git.sh "$(bash_payload 'git push origin +item/1.1-x')" "$repo_item"
check "git: deny git -C . push to main" 2 guard-git.sh "$(bash_payload 'git -C . push origin main')" "$repo_item"
check "git: deny push --no-verify" 2 guard-git.sh "$(bash_payload 'git push --no-verify origin item/1.1-x')" "$repo_item"
check "git: deny push to main after an env assignment" 2 guard-git.sh "$(bash_payload 'GIT_SSH_COMMAND=ssh git push origin main')"
check "git: deny deleting main" 2 guard-git.sh "$(bash_payload 'git push origin --delete main')" "$repo_item"
check "git: deny --admin behind the token" 2 guard-git.sh \
  "$(bash_payload 'GH_TOKEN=$(gh auth token --user adolwyn) gh pr merge 5 --squash --admin')"

# Holes found in the port, each now closed. The first was a regression: the old text-matching
# guard refused it.
check "git: deny a force-push behind timeout" 2 guard-git.sh "$(bash_payload 'timeout 600 git push --force origin item/x')" "$repo_item"
check "git: deny a force-push behind caffeinate" 2 guard-git.sh "$(bash_payload 'caffeinate -i git push --force origin item/x')" "$repo_item"
check "git: deny a force-push behind xargs" 2 guard-git.sh "$(bash_payload 'echo item/x | xargs -n 1 git push --force origin')" "$repo_item"
check "git: deny a commit inside eval" 2 guard-git.sh "$(bash_payload 'eval "git commit --no-verify -m x"')"
check "git: deny a shortened --no-verify on commit" 2 guard-git.sh "$(bash_payload 'git commit --no-verif -m x')"
check "git: deny a shortened --no-verify on push" 2 guard-git.sh "$(bash_payload 'git push --no-veri origin item/x')" "$repo_item"
check "git: deny a commit inside a process substitution" 2 guard-git.sh "$(bash_payload 'diff <(git commit -n -m x) y')"
check "git: deny a commit after a separator glued to a redirect" 2 guard-git.sh "$(bash_payload 'true;>out git commit -n -m x')"
check "git: deny a commit after a quoted <<EOF" 2 guard-git.sh "$(bash_payload $'grep -n "<<EOF" x.sh\ngit commit -n -m x')"
check "git: deny a commit after a commit message naming <<EOF" 2 guard-git.sh "$(bash_payload $'git commit -m "x <<EOF"\ngit commit -n -m y')"
check "git: allow a real heredoc still dropped after a quoted one" 0 guard-git.sh "$(bash_payload $'echo "<<EOF" && cat > /tmp/x <<\'TAG\'\ngit commit -n -m prose\nTAG')"
check "git: deny a commit in bash -o pipefail -c" 2 guard-git.sh "$(bash_payload "bash -o pipefail -c 'git commit -n -m x'")"
check "git: allow a shortened flag that is not --no-verify" 0 guard-git.sh "$(bash_payload 'git commit --no-ve -m x')"

# Husky skips every hook when HUSKY is 0, and git runs none when core.hooksPath points elsewhere,
# so each way of setting either is refused, whatever command it is set for.
check "git: deny HUSKY=0 before a push" 2 guard-git.sh "$(bash_payload 'HUSKY=0 git push origin item/x')" "$repo_item"
check "git: deny HUSKY=0 behind env" 2 guard-git.sh "$(bash_payload 'env HUSKY=0 git commit -m x')"
check "git: deny HUSKY=0 for a shell that pushes" 2 guard-git.sh "$(bash_payload "HUSKY=0 bash -c 'git push origin item/x'")" "$repo_item"
check "git: deny export HUSKY=0" 2 guard-git.sh "$(bash_payload 'export HUSKY=0')"
check "git: deny export HUSKY=0 ahead of a commit" 2 guard-git.sh "$(bash_payload 'export HUSKY=0 && git commit -m x')"
check "git: deny declare -x HUSKY=0" 2 guard-git.sh "$(bash_payload 'declare -x HUSKY=0; git commit -m x')"
check "git: deny typeset -x HUSKY=0" 2 guard-git.sh "$(bash_payload 'typeset -x HUSKY=0')"
check "git: deny readonly HUSKY=0" 2 guard-git.sh "$(bash_payload 'readonly HUSKY=0')"
check "git: deny a quoted HUSKY=0" 2 guard-git.sh "$(bash_payload 'HUSKY="0" git commit -m x')"
check "git: deny HUSKY=0 set on a line of its own" 2 guard-git.sh "$(bash_payload $'HUSKY=0\ngit commit -m x')"
check "git: allow HUSKY=2, which only traces the hooks" 0 guard-git.sh "$(bash_payload 'HUSKY=2 git commit -m x')"
check "git: allow a commit message naming HUSKY=0" 0 guard-git.sh "$(bash_payload 'git commit -m "refuse HUSKY=0 and export HUSKY=0"')"
check "git: deny git config core.hooksPath" 2 guard-git.sh "$(bash_payload 'git config core.hooksPath /dev/null')"
check "git: deny git config --local core.hooksPath" 2 guard-git.sh "$(bash_payload 'git config --local core.hookspath /tmp/none')"
check "git: deny git config set core.hooksPath" 2 guard-git.sh "$(bash_payload 'git config set core.hooksPath /dev/null')"
check "git: deny git -C . config core.hooksPath" 2 guard-git.sh "$(bash_payload 'git -C . config core.hooksPath x')"
check "git: deny git config --unset core.hooksPath, which leaves git reading the empty .git/hooks" 2 guard-git.sh "$(bash_payload 'git config --unset core.hooksPath')"
check "git: deny git config --unset-all core.hooksPath" 2 guard-git.sh "$(bash_payload 'git config --unset-all core.hooksPath')"
check "git: deny git config unset core.hooksPath" 2 guard-git.sh "$(bash_payload 'git config unset core.hooksPath')"
check "git: deny git config --remove-section core" 2 guard-git.sh "$(bash_payload 'git config --remove-section core')"
check "git: deny git config remove-section core" 2 guard-git.sh "$(bash_payload 'git config remove-section core')"
check "git: deny git config rename-section core" 2 guard-git.sh "$(bash_payload 'git config rename-section core kore')"
check "git: allow removing an unrelated config section" 0 guard-git.sh "$(bash_payload 'git config remove-section branch.item/x')"
check "git: allow git config core.hooksPath .husky/_, which switches them back on" 0 guard-git.sh "$(bash_payload 'git config core.hooksPath .husky/_')"
check "git: allow reading core.hooksPath with a trailing flag" 0 guard-git.sh "$(bash_payload 'git config core.hooksPath --show-origin')"
check "git: allow reading core.hooksPath" 0 guard-git.sh "$(bash_payload 'git config core.hooksPath')"
check "git: allow git config --get core.hooksPath" 0 guard-git.sh "$(bash_payload 'git config --get core.hooksPath')"
check "git: allow git config get core.hooksPath" 0 guard-git.sh "$(bash_payload 'git config get core.hooksPath')"
check "git: allow an unrelated git config" 0 guard-git.sh "$(bash_payload 'git config user.name x')"

# A heredoc tag may hold a hyphen or a dot. Read as a shorter tag, its end line was never found and
# every later line of the call was dropped as body, the commands on them included.
check "git: deny a commit after a heredoc tagged with a hyphen" 2 guard-git.sh "$(bash_payload $'cat > /tmp/x <<EOF-MSG\nprose\nEOF-MSG\ngit commit -n -m x')"
check "git: deny a commit after a heredoc tagged with a dot" 2 guard-git.sh "$(bash_payload $'cat > /tmp/x <<END.txt\nprose\nEND.txt\ngit commit -n -m x')"
check "git: deny a commit after a heredoc tagged with a colon" 2 guard-git.sh "$(bash_payload $'cat > /tmp/x <<END:MSG\nprose\nEND:MSG\ngit commit -n -m x')"
check "git: deny a commit after a heredoc tagged with a plus, a slash and an at" 2 guard-git.sh "$(bash_payload $'cat > /tmp/x <<A+B/C@D\nprose\nA+B/C@D\ngit commit -n -m x')"
check "git: allow a hyphen-tagged heredoc of prose about the bypasses" 0 guard-git.sh "$(bash_payload $'cat > /tmp/x <<\'EOF-MSG\'\ngit commit -n -m prose\nEOF-MSG')"

# A message passed as "$(cat <<'EOF' … EOF)" is data, so a `)` in it closes nothing and a flag
# it names in backticks is not run.
check "git: allow a heredoc message whose ) is followed by a named flag" 0 guard-git.sh "$(bash_payload "git commit -m \"\$(cat <<'EOF'
W-10b: the guard

1) it refuses \`git push --force\` and \`git commit -n\` :)
EOF
)\"")" "$repo_item"
check "git: deny a commit after the heredoc inside the same substitution" 2 guard-git.sh "$(bash_payload "echo \"\$(cat <<'EOF'
1) a note
EOF
git commit -n -m x
)\"")"

# ---- the stub `gh` -------------------------------------------------------------
# It answers from the files in $STUB: view.json for `gh pr view`, files.tsv for `gh api --paginate`
# (one changed file per line, a tab before a renamed file's old name), author for the PR author's
# standing, and fails all three when a file named `fail` is there. `gh auth token` always answers.
mkdir -p "$SCRATCH/bin"
cat >"$SCRATCH/bin/gh" <<'STUB'
#!/usr/bin/env bash
case "$1 $2" in
  "auth token") echo stub-token; exit 0 ;;
  "pr view") [ -f "$STUB/fail" ] && { echo "HTTP 502" >&2; exit 1; }; cat "$STUB/view.json" ;;
  "api --paginate") [ -f "$STUB/fail" ] && { echo "HTTP 502" >&2; exit 1; }; cat "$STUB/files.tsv" ;;
  "api repos/"*) [ -f "$STUB/fail" ] && { echo "HTTP 502" >&2; exit 1; }; cat "$STUB/author" ;;
  *) echo "stub gh: unexpected $*" >&2; exit 1 ;;
esac
STUB
chmod +x "$SCRATCH/bin/gh"
export PATH="$SCRATCH/bin:$PATH"

HEAD_SHA=4f0c1d2e3b4a5968778695a4b3c2d1e0f9e8d7c6
OLD_SHA=0123456789abcdef0123456789abcdef01234567
L1='Layer-1 review — `/code-review high` + checklist pass'
L1_NOTES='Layer-1 review — checklist pass alone, notes only'
L3_BARE='Layer-3 review — passed in a fresh `/review` session'
L3="$L3_BARE of commit $HEAD_SHA"

# pr <head branch> <description> <comment …> — writes $STUB/view.json; files.tsv is set apart.
# The PR's head commit is $HEAD_SHA, and every comment is written by an account whose standing is
# $AS (MEMBER, as Claude's `adolwyn` comments read) unless a case sets it for that call; ABSENT
# leaves the field out. The PR's own author has the standing $PR_AS, MEMBER unless a case sets it.
pr() {
  local head="$1" body="$2"
  shift 2
  /usr/bin/python3 -c '
import json, sys
head, body, out, sha, standing, *comments = sys.argv[1:]
files = [line for line in open(out + "/files.tsv").read().splitlines() if line.strip()]
def comment(text):
    return {"body": text} if standing == "ABSENT" else {"body": text, "authorAssociation": standing}
json.dump({"number": 99, "headRefName": head, "headRefOid": sha, "body": body,
           "changedFiles": len(files), "comments": [comment(c) for c in comments]},
          open(out + "/view.json", "w"))
' "$head" "$body" "$STUB" "$HEAD_SHA" "${AS:-MEMBER}" "$@"
  echo "${PR_AS:-MEMBER}" >"$STUB/author"
}
# scenario <changed file …> — a fresh $STUB listing those files.
scenario() {
  export STUB
  STUB="$(mktemp -d "$SCRATCH/stub.XXXXXX")"
  printf '%s\n' "$@" >"$STUB/files.tsv"
}

merge_cmd="$(session_payload builder 'GH_TOKEN=$(gh auth token --user adolwyn) gh pr merge 99 --squash --delete-branch')"
reviewer_merge="$(session_payload reviewer 'GH_TOKEN=$(gh auth token --user adolwyn) gh pr merge 99 --squash --delete-branch')"
# A gated merge names the commit its layer-3 record names, so GitHub refuses it if the head moved.
reviewed_merge="$(session_payload reviewer "GH_TOKEN=\$(gh auth token --user adolwyn) gh pr merge 99 --squash --delete-branch --match-head-commit $HEAD_SHA")"
repo_fence="$(mkrepo item/W-9-sensitive)"
mkdir -p "$repo_fence/.claude/run"
printf 'builder\titem/W-9-sensitive\t2026-12-04T20:00Z\n' >"$repo_fence/.claude/run/pr-openers.tsv"

# ---- the review fence: each branch of the merge guard ---------------------------
scenario docs/process/work-log.md docs/process/work-log/journal/2026-12.md
pr item/x "no records at all"
check "fence: a records-only PR passes with no record (D-61)" 0 guard-git.sh "$merge_cmd" "$repo_fence"

scenario docs/process/work-log.md src/app/page.tsx
pr item/x "Summary only."
refuses_with "fence: a code PR with no layer-1 record is refused" "$merge_cmd" "$repo_fence" "carries no layer-1 record"
pr item/x $'Summary.\n\n## '"$L1"$'\n\nPass 1: nothing.'
check "fence: a code PR passes once its description carries the layer-1 record" 0 guard-git.sh "$merge_cmd" "$repo_fence"
pr item/x "Summary." "$L1"
check "fence: a layer-1 record in a comment counts" 0 guard-git.sh "$merge_cmd" "$repo_fence"
pr item/x "The guard looks for $L1 as a whole line."
check "fence: a layer-1 record quoted inside a sentence does not count" 2 guard-git.sh "$merge_cmd" "$repo_fence"

scenario CLAUDE.md
pr item/x "Summary."
check "fence: Markdown outside docs/ is not a record (D-61)" 2 guard-git.sh "$merge_cmd" "$repo_fence"
scenario docs/process/session-protocol.md
pr item/x "Summary."
check "fence: a rulebook under docs/ is not a record (D-61)" 2 guard-git.sh "$merge_cmd" "$repo_fence"
scenario docs/process/build-plan.md docs/domain/threads.md
pr item/x "Summary."
check "fence: a brief or a domain fact is not a record (D-61)" 2 guard-git.sh "$merge_cmd" "$repo_fence"
scenario docs/process/maintenance-ledger.md docs/archive/old.md docs/process/work-log-archive.md docs/process/work-log/drift.md
pr item/x "Summary."
check "fence: the ledger, the archives and the work log's folder are records (D-61)" 0 guard-git.sh "$merge_cmd" "$repo_fence"

# Notes in D-69's meaning, as scripts/change-scope.sh answers it, take the checklist pass alone and
# carry its own record (D-91 ③); code keeps both passes and the record that says so.
scenario docs/process/session-protocol.md docs/process/build-plan.md
pr item/x "Summary." "$L1_NOTES"
check "fence: a notes-only PR passes with the checklist record (D-91)" 0 guard-git.sh "$merge_cmd" "$repo_fence"
pr item/x $'Summary.\n\n## '"$L1_NOTES"
check "fence: the checklist record counts in the description too" 0 guard-git.sh "$merge_cmd" "$repo_fence"
pr item/x "Summary." "$L1"
check "fence: a notes-only PR passes with both passes' record" 0 guard-git.sh "$merge_cmd" "$repo_fence"
pr item/x "Summary."
refuses_with "fence: a notes-only PR with no record is refused and told the checklist record" "$merge_cmd" "$repo_fence" "$L1_NOTES"
pr item/x "The fence looks for $L1_NOTES as a whole line."
check "fence: the checklist record quoted inside a sentence does not count" 2 guard-git.sh "$merge_cmd" "$repo_fence"
scenario CLAUDE.md
pr item/x "Summary." "$L1_NOTES"
check "fence: top-level Markdown is notes for the checklist record (D-69)" 0 guard-git.sh "$merge_cmd" "$repo_fence"

scenario docs/process/build-plan.md src/app/page.tsx
pr item/x "Summary." "$L1_NOTES"
refuses_with "fence: a code PR carrying only the checklist record is refused" "$merge_cmd" "$repo_fence" "$L1"
scenario $'docs/moved.md\tsrc/app/page.tsx'
pr item/x "Summary." "$L1_NOTES"
check "fence: code renamed into docs/ is still code for the checklist record" 2 guard-git.sh "$merge_cmd" "$repo_fence"
# change-scope.sh reads a doc a test names as code. A throwaway repo holding a copy of the fence, the
# script and one test that names GUIDE.md shows the fence takes that answer, not a copy of the rule.
own="$(mkrepo main)"
mkdir -p "$own/.claude/hooks" "$own/scripts" "$own/src"
cp "$HOOKS/merge_guard.py" "$HOOKS/review-gated-paths.txt" "$own/.claude/hooks/"
cp "$HOOKS/../../scripts/change-scope.sh" "$own/scripts/"
echo 'const guide = readFileSync("GUIDE.md", "utf8");' >"$own/src/reads.test.ts"
git -C "$own" add -A && git -C "$own" -c user.email=t@t -c user.name=t commit -qm fixture
scenario GUIDE.md
pr item/x "Summary." "$L1_NOTES"
said="$(/usr/bin/python3 "$own/.claude/hooks/merge_guard.py" 99 reviewer "$repo_fence" 2>&1)"
if [[ "$said" == *"$L1"* ]]; then pass; else fail "fence: a doc a test reads is code for the checklist record (said: $said)"; fi
scenario OTHER.md
pr item/x "Summary." "$L1_NOTES"
said="$(/usr/bin/python3 "$own/.claude/hooks/merge_guard.py" 99 reviewer "$repo_fence" 2>&1)"
if [ -z "$said" ]; then pass; else fail "fence: a doc no test reads is notes in the same repo (said: $said)"; fi
scenario prisma/schema.prisma
pr item/W-9-sensitive "$L1_NOTES" "$L3"
refuses_with "fence: a sensitive PR carrying only the checklist record is refused" "$reviewed_merge" "$repo_fence" "no layer-1 record"

# With no change-scope.sh to ask, the answer is code: both passes. A copy of the fence with no
# scripts/ folder beside it stands in for a classifier that cannot run.
lonely="$SCRATCH/lonely/.claude/hooks"
mkdir -p "$lonely"
cp "$HOOKS/merge_guard.py" "$HOOKS/review-gated-paths.txt" "$lonely/"
scenario docs/process/build-plan.md
pr item/x "Summary." "$L1_NOTES"
said="$(/usr/bin/python3 "$lonely/merge_guard.py" 99 reviewer "$repo_fence" 2>&1)"
if [[ "$said" == *"$L1"* ]]; then pass; else fail "fence: no classifier to ask means both passes (said: $said)"; fi
said="$(/usr/bin/python3 "$HOOKS/merge_guard.py" 99 reviewer "$repo_fence" 2>&1)"
if [ -z "$said" ]; then pass; else fail "fence: the same PR passes the real fence (said: $said)"; fi

scenario src/app/page.tsx
pr item/x $'Paste:\n\n```\n'"$L1"$'\n```'
check "fence: a layer-1 record inside a fenced code block does not count" 2 guard-git.sh "$merge_cmd" "$repo_fence"
pr item/x $'Paste:\n\n    '"$L1"
check "fence: a layer-1 record in an indented code block does not count" 2 guard-git.sh "$merge_cmd" "$repo_fence"

scenario prisma/schema.prisma docs/process/work-log.md
pr item/W-9-sensitive "$L1"
refuses_with "fence: a sensitive PR is refused for the session that opened it" "$merge_cmd" "$repo_fence" "this session opened the PR"
pr item/W-9-sensitive "$L1" "$L3"
refuses_with "fence: the opener stays refused even with the layer-3 record there" "$merge_cmd" "$repo_fence" "this session opened the PR"
pr item/W-9-sensitive "$L1"
refuses_with "fence: a sensitive PR is refused for a missing layer-3 record" "$reviewer_merge" "$repo_fence" "layer-3 record"
pr item/W-9-sensitive $'## '"$L3"
check "fence: a layer-3 record in the description does not count" 2 guard-git.sh "$reviewer_merge" "$repo_fence"
pr item/W-9-sensitive "$L1" "Findings first." "$L3"
check "fence: another session merges a sensitive PR once a comment carries the layer-3 record" 0 guard-git.sh "$reviewed_merge" "$repo_fence"
refuses_with "fence: a reviewed sensitive PR is refused when the merge does not name its commit" "$reviewer_merge" "$repo_fence" "--match-head-commit $HEAD_SHA"
refuses_with "fence: a reviewed sensitive PR is refused when the merge names another commit" \
  "$(session_payload reviewer "gh pr merge 99 --squash --match-head-commit $OLD_SHA")" "$repo_fence" "--match-head-commit $HEAD_SHA"
check "fence: --match-head-commit=<hash> is read too" 0 guard-git.sh \
  "$(session_payload reviewer "gh pr merge 99 --squash --match-head-commit=$HEAD_SHA")" "$repo_fence"
pr item/W-9-sensitive "Summary only." "$L3"
refuses_with "fence: a sensitive PR also needs its layer-1 record" "$reviewer_merge" "$repo_fence" "no layer-1 record"
pr item/W-9-sensitive "$L1" "$L3_BARE of commit $OLD_SHA"
refuses_with "fence: a layer-3 record naming an older commit does not count" "$reviewer_merge" "$repo_fence" "names commit $OLD_SHA"
pr item/W-9-sensitive "$L1" "$L3_BARE"
refuses_with "fence: a layer-3 record naming no commit does not count" "$reviewer_merge" "$repo_fence" "layer-3 record"
pr item/W-9-sensitive "$L1" "$L3_BARE of commit ${HEAD_SHA:0:7}"
check "fence: a layer-3 record naming the head by a short hash does not count" 2 guard-git.sh "$reviewer_merge" "$repo_fence"
pr item/W-9-sensitive "$L1" "$L3_BARE of commit $OLD_SHA" "$L3"
check "fence: a fresh layer-3 record after a stale one counts" 0 guard-git.sh "$reviewed_merge" "$repo_fence"

# A record counts only from an account with access to the repository, which is public.
scenario src/app/page.tsx
AS=NONE pr item/x "Summary." "$L1"
refuses_with "fence: a layer-1 record in an outside account's comment does not count" "$merge_cmd" "$repo_fence" "carries no layer-1 record"
AS=CONTRIBUTOR pr item/x "Summary." "$L1"
check "fence: a layer-1 record from a past contributor does not count" 2 guard-git.sh "$merge_cmd" "$repo_fence"
AS=COLLABORATOR pr item/x "Summary." "$L1"
check "fence: a layer-1 record from a collaborator counts" 0 guard-git.sh "$merge_cmd" "$repo_fence"
AS=OWNER pr item/x "Summary." "$L1"
check "fence: a layer-1 record from the owner counts" 0 guard-git.sh "$merge_cmd" "$repo_fence"
AS=ABSENT pr item/x "Summary." "$L1"
check "fence: a layer-1 record missing its author's standing does not count" 2 guard-git.sh "$merge_cmd" "$repo_fence"
PR_AS=NONE pr item/x "$L1"
refuses_with "fence: a layer-1 record in an outside author's description does not count" "$merge_cmd" "$repo_fence" "carries no layer-1 record"
PR_AS=CONTRIBUTOR pr item/x "$L1"
check "fence: a layer-1 record in a past contributor's description does not count" 2 guard-git.sh "$merge_cmd" "$repo_fence"
PR_AS=CONTRIBUTOR pr item/x "Bumps a dependency." "$L1"
check "fence: a member's layer-1 comment on a Dependabot PR counts" 0 guard-git.sh "$merge_cmd" "$repo_fence"
scenario docs/process/work-log.md
HEAD_SHA= pr item/x "no records at all"
refuses_with "fence: a PR answer naming no head commit refuses, notes-only included" "$merge_cmd" "$repo_fence" "named no head commit"
scenario prisma/schema.prisma
AS=NONE pr item/W-9-sensitive "$L1" "$L3"
refuses_with "fence: a layer-3 record in an outside account's comment does not count" "$reviewer_merge" "$repo_fence" "layer-3 record"
pr item/W-9-sensitive "$L1" "$L3"
check "fence: a PR from another machine has no opener note, so the record alone decides" 0 guard-git.sh \
  "$(session_payload builder "gh pr merge 99 --squash --match-head-commit $HEAD_SHA")" "$(mkrepo item/elsewhere)"

scenario $'src/lib/storage/moved.ts\tsrc/lib/r2.ts'
pr item/x "$L1"
check "fence: a file renamed out of a gated path is still sensitive" 2 guard-git.sh "$reviewer_merge" "$repo_fence"

for gated in .claude/hooks/guard-git.sh .claude/settings.json .github/workflows/ci.yml .husky/pre-push \
  scripts/change-scope.sh scripts/test-change-scope.sh scripts/check-test-removals.ts \
  src/lib/utils/test-removals.ts src/lib/utils/test-removals.test.ts \
  e2e/target.ts e2e/plain-reporter.ts e2e/click-through.spec.ts playwright.config.ts; do
  scenario "$gated"
  pr item/x "$L1"
  check "fence: the fence's own file $gated is sensitive (D-57, D-70, D-71, D-75)" 2 guard-git.sh "$reviewer_merge" "$repo_fence"
done
for gated in .claude/agents/checklist-reviewer.md next.config.ts src/lib/security-headers.ts \
  src/lib/canonical-host.ts prisma/check-migrations.ts prisma/check-migrations.config.ts \
  src/lib/utils/migration-check.ts .mcp.json src/proxy.ts scripts/check-proxy-build.ts \
  src/lib/utils/proxy-build-check.ts src/lib/utils/proxy-build-check.test.ts \
  src/__tests__/proxy-location.test.ts src/__tests__/click-through-target.test.ts; do
  scenario "$gated"
  pr item/x "$L1"
  check "fence: the listed file $gated is sensitive" 2 guard-git.sh "$reviewer_merge" "$repo_fence"
done

scenario src/app/page.tsx
touch "$STUB/fail"
refuses_with "fence: an unknown answer from GitHub refuses" "$merge_cmd" "$repo_fence" "could not tell what"
scenario src/app/page.tsx
pr item/x "$L1"
printf 'src/app/page.tsx\nsrc/app/other.tsx\n' >"$STUB/files.tsv"
check "fence: a file count that disagrees with the PR refuses" 2 guard-git.sh "$merge_cmd" "$repo_fence"
scenario docs/a.md
echo "not json" >"$STUB/view.json"
check "fence: an unreadable PR answer refuses" 2 guard-git.sh "$merge_cmd" "$repo_fence"
scenario
pr item/x "$L1"
check "fence: a PR listing no files refuses" 2 guard-git.sh "$merge_cmd" "$repo_fence"

# ---- the merge guard reads simple commands --------------------------------------
# Only a `gh pr merge` that is actually run reaches GitHub. The stub fails every question here,
# so a 0 proves the command was not read as a merge, and a 2 that one was.
scenario src/app/page.tsx
touch "$STUB/fail"
m() { session_payload reviewer "$1"; }
check "merge: allow a python heredoc writing a note that names the merge" 0 guard-git.sh "$(m "python3 - <<'PY'
with open('docs/process/work-log.md', 'a') as log:
    log.write('Merged with GH_TOKEN=\$(gh auth token --user adolwyn) gh pr merge 1001 --squash.\n')
PY")" "$repo_fence"
check "merge: allow a heredoc writing a brief that names it" 0 guard-git.sh "$(m "cat >> docs/process/build-plan.md <<'EOF'
- **Done-when:** the guard, fed gh pr merge 170 --squash by hand, refuses it.
EOF")" "$repo_fence"
check "merge: allow a commit message naming it" 0 guard-git.sh \
  "$(m 'git commit -m "Work log: W-3 merged (gh pr merge 1010 --squash)"')" "$repo_fence"
check "merge: allow a grep for it" 0 guard-git.sh "$(m 'grep -n "gh pr merge" docs/process/session-protocol.md')" "$repo_fence"
check "merge: allow single-quoted prose with a substitution in it" 0 guard-git.sh \
  "$(m "echo 'run GH_TOKEN=\$(gh auth token --user adolwyn) gh pr merge 5 --squash' >> /tmp/notes.md")" "$repo_fence"
check "merge: allow a comment naming it" 0 guard-git.sh "$(m 'gh pr view 99 --json state  # then gh pr merge 99')" "$repo_fence"
check "merge: allow gh pr view" 0 guard-git.sh "$(m 'gh pr view 99 --json mergeable')" "$repo_fence"
check "merge: deny the house form behind cd &&" 2 guard-git.sh \
  "$(m 'cd /tmp && GH_TOKEN=$(gh auth token --user adolwyn) gh pr merge 99 --squash')" "$repo_fence"
check "merge: deny a merge after checks" 2 guard-git.sh "$(m 'gh pr checks 99 --watch && gh pr merge 99 --squash')" "$repo_fence"
check "merge: deny a full path to gh" 2 guard-git.sh "$(m '/opt/homebrew/bin/gh pr merge 99 --squash')" "$repo_fence"
check "merge: deny a merge behind env" 2 guard-git.sh "$(m 'env GH_TOKEN=x gh pr merge 99 --squash')" "$repo_fence"
check "merge: deny a merge inside bash -c" 2 guard-git.sh "$(m 'bash -c "gh pr merge 99 --squash"')" "$repo_fence"
check "merge: deny a merge in a quoted substitution" 2 guard-git.sh "$(m 'echo "$(gh pr merge 99 --squash)"')" "$repo_fence"
check "merge: deny a merge in backticks" 2 guard-git.sh "$(m 'echo `gh pr merge 99 --squash`')" "$repo_fence"
check "merge: deny a merge a shell heredoc runs" 2 guard-git.sh "$(m "bash <<'EOF'
gh pr merge 99 --squash
EOF")" "$repo_fence"
check "merge: deny a merge on a later line" 2 guard-git.sh "$(m $'git status\ngh pr merge 99 --squash')" "$repo_fence"
check "merge: deny a line-continued merge" 2 guard-git.sh "$(m $'gh pr merge 99 \\\n  --squash')" "$repo_fence"
check "merge: deny a merge after a comment line" 2 guard-git.sh "$(m $'# don\'t forget\ngh pr merge 99 --squash')" "$repo_fence"

check "merge: deny a merge inside a process substitution" 2 guard-git.sh "$(m 'diff <(gh pr merge 99 --squash) x')" "$repo_fence"
check "merge: deny a merge after a separator glued to a redirect" 2 guard-git.sh "$(m 'true;>out gh pr merge 99')" "$repo_fence"
check "merge: deny a merge after a quoted <<EOF" 2 guard-git.sh "$(m $'git commit -m "x <<EOF"\ngh pr merge 99')" "$repo_fence"
check "merge: deny a merge in bash -o pipefail -c" 2 guard-git.sh "$(m 'bash -o pipefail -c "gh pr merge 99"')" "$repo_fence"
check "merge: deny a merge inside eval" 2 guard-git.sh "$(m 'eval gh pr merge 99')" "$repo_fence"
check "merge: deny a merge behind timeout" 2 guard-git.sh "$(m 'timeout 60 gh pr merge 99')" "$repo_fence"

# Every merge names its PR, so the PR checked is the PR merged; other routes are refused.
refuses_with "merge: deny a merge that names no PR" "$(m 'gh pr merge --squash')" "$repo_fence" "names no PR"
refuses_with "merge: deny a merge that names a commit but no PR" "$(m 'gh pr merge --match-head-commit abc1')" "$repo_fence" "names no PR"
refuses_with "merge: deny a merge fed its PR by xargs" "$(m 'echo 99 | xargs gh pr merge')" "$repo_fence" "names no PR"
refuses_with "merge: deny a merge naming another repo" "$(m 'gh pr merge 99 -R someone/else --squash')" "$repo_fence" "with -R"
refuses_with "merge: deny -R written before merge" "$(m 'gh pr -R someone/else merge 99')" "$repo_fence" "with -R"
check "merge: deny --admin with -R written before merge" 2 guard-git.sh "$(m 'gh pr -R someone/else merge 99 --admin')" "$repo_fence"
refuses_with "merge: deny a REST merge through gh api" \
  "$(m 'gh api -X PUT repos/{owner}/{repo}/pulls/99/merge -f merge_method=squash')" "$repo_fence" "through gh api"
refuses_with "merge: deny a GraphQL merge through gh api" \
  "$(m "gh api graphql -f query='mutation { mergePullRequest(input: {pullRequestId: \"x\"}) { clientMutationId } }'")" "$repo_fence" "through gh api"
refuses_with "merge: deny a GraphQL auto-merge through gh api" \
  "$(m "gh api graphql -f query='mutation { enablePullRequestAutoMerge(input: {pullRequestId: \"x\"}) { clientMutationId } }'")" "$repo_fence" "through gh api"
refuses_with "merge: deny --admin=true" "$(m 'gh pr merge 99 --squash --admin=true')" "$repo_fence" "--admin"
refuses_with "merge: deny --auto, which merges later whatever the head is then" "$(m 'gh pr merge 99 --auto --squash')" "$repo_fence" "--auto"
refuses_with "merge: deny --auto=true" "$(m 'gh pr merge 99 --squash --auto=true')" "$repo_fence" "--auto"
check "merge: allow gh api reading a PR's files" 0 guard-git.sh "$(m 'gh api repos/{owner}/{repo}/pulls/99/files')" "$repo_fence"

# Which PR a merge names: the first operand, skipping the values flags take.
# expect_lines <label> <query> <command> <expected lines>
expect_lines() {
  local got
  got="$(bash_payload "$3" | /usr/bin/python3 "$HOOKS/shell_commands.py" "$2")"
  if [ "$got" = "$4" ]; then pass; else fail "$1 (wanted '$4', got '$got')"; fi
}
expect_lines "refs: a number"                   merges 'gh pr merge 99 --squash' 'merge:99'
expect_lines "refs: past a --subject value"     merges 'gh pr merge --subject "Item 12: x" 99 --squash' 'merge:99'
expect_lines "refs: past -t and -b values"      merges 'gh pr merge -t x -b y 99' 'merge:99'
expect_lines "refs: a --flag=value is one word" merges 'gh pr merge --subject=x 99' 'merge:99'
expect_lines "refs: the commit a merge names"    merges 'gh pr merge 99 --match-head-commit abc1' $'merge:99\tabc1'
expect_lines "refs: a --match-head-commit=value" merges 'gh pr merge --match-head-commit=abc1 99' $'merge:99\tabc1'
expect_lines "refs: none means this branch"     merges 'gh pr merge --squash' 'merge:'
expect_lines "refs: a branch name"              merges 'gh pr merge item/1.1-x --squash' 'merge:item/1.1-x'
expect_lines "refs: two merges, two lines"      merges 'gh pr merge 98 --squash && gh pr merge 99 --squash' $'merge:98\nmerge:99'
expect_lines "refs: prose names none"           merges 'echo "gh pr merge 99"' ''
expect_lines "creates: the checked-out branch"  pr-creates 'gh pr create --title x --body-file /tmp/b' 'create:'
expect_lines "creates: a --head branch"         pr-creates 'gh pr create -H item/y --title x' 'create:item/y'
expect_lines "creates: a --head=branch"         pr-creates 'gh pr create --head=item/y' 'create:item/y'
expect_lines "creates: prose names none"        pr-creates 'echo "then gh pr create"' ''

# ---- the note of who opened a PR -------------------------------------------------
repo_open="$(mkrepo item/W-9-open)"
openers="$repo_open/.claude/run/pr-openers.tsv"
check "opener: gh pr create is allowed" 0 guard-git.sh \
  "$(session_payload s-one 'GH_TOKEN=$(gh auth token --user adolwyn) gh pr create --title x --body-file /tmp/b')" "$repo_open"
if grep -q $'^s-one\titem/W-9-open\t' "$openers" 2>/dev/null; then pass; else fail "opener: the session and the checked-out branch are noted"; fi
check "opener: a --head PR is allowed" 0 guard-git.sh "$(session_payload s-two 'gh pr create --head item/other')" "$repo_open"
if grep -q $'^s-two\titem/other\t' "$openers" 2>/dev/null; then pass; else fail "opener: a --head PR notes that branch"; fi
lines_before="$(wc -l <"$openers")"
check "opener: prose naming it is allowed" 0 guard-git.sh "$(session_payload s-three 'echo "gh pr create"')" "$repo_open"
if [ "$(wc -l <"$openers")" -eq "$lines_before" ]; then pass; else fail "opener: prose naming it notes nothing"; fi
refuses_with "opener: a call that switches branch and opens a PR is refused" \
  "$(session_payload s-four 'git checkout -b item/z && gh pr create --title x')" "$repo_open" "in its own"
refuses_with "opener: a call that changes folder and opens a PR is refused" \
  "$(session_payload s-four 'cd ../worktree && gh pr create --title x')" "$repo_open" "in its own"
check "opener: an owner:branch --head is allowed" 0 guard-git.sh "$(session_payload s-five 'gh pr create --head adolwyn:item/q')" "$repo_open"
if grep -q $'^s-five\titem/q\t' "$openers" 2>/dev/null; then pass; else fail "opener: an owner:branch --head notes the branch alone"; fi
repo_worktree="$(mkrepo item/W-9-worktree)"
check "opener: a PR opened from another folder is allowed" 0 guard-git.sh "$(cwd_payload s-six "$repo_worktree" 'gh pr create --title x')" "$repo_open"
if grep -q $'^s-six\titem/W-9-worktree\t' "$openers" 2>/dev/null; then pass; else fail "opener: the note names the branch of the folder the call runs in"; fi
if git -C "$HOOKS/../.." check-ignore -q .claude/run/pr-openers.tsv; then pass; else fail "opener: the note is git-ignored"; fi

# ---- the wiring and the gate ------------------------------------------------------
assert_wired "wiring: guard-git on Bash" PreToolUse Bash guard-git.sh
if grep -q '"gate": "[^"]*npm run check:guards' "$HOOKS/../../package.json" &&
  grep -q '"check:guards": "bash .claude/hooks/test-guards.sh"' "$HOOKS/../../package.json"; then
  pass
else
  fail "wiring: npm run gate runs this self-test"
fi

echo "----------------------------------------"
echo "guard self-test: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ] || exit 1
exit 0
