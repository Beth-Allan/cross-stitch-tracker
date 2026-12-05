#!/usr/bin/env bash
# Is this change notes only? Prints one line, for CI ($GITHUB_OUTPUT) and the pre-push hook:
#   code=true    run the whole gate (`npm run gate`)
#   code=false   every changed file is notes: run the fast path (`npm run gate:notes`)
# Item W-5b. Beth's rulings: D-58 (a notes-only change skips the gate), D-69 (what notes are),
# D-70 (this file and its self-test are review-gated, because a wrong answer here switches the
# gate off). Self-tested by scripts/test-change-scope.sh.
#
# Notes are Markdown under docs/ or at the top level (D-69), unless a tracked test file names the
# path outside a comment: that test reads it as a fixture, and only the full gate runs it. The
# fast path's own tests, FAST_TESTS, are the exception, because `gate:notes` runs them; the
# self-test holds that list and `gate:notes` to the same files. This is a question about what the
# gate can find, not about review: the merge fence's "notes only" is narrower (D-61).
#
# Usage:
#   change-scope.sh                local: the branch against origin/main, plus uncommitted files
#   change-scope.sh --range A B    the files `git diff A B` names (CI: the PR's merge commit)
#   change-scope.sh --classify     the file list read from stdin (the self-test uses this)
#
# Fails safe: a file list that cannot be worked out, or is empty, prints code=true. Renames are
# read as a delete and an add, so code moved into docs/ still counts as code.
set -u

FAST_TESTS="src/lib/utils/work-log.test.ts"

all_code() {
  echo "code=true"
  exit 0
}

cd "$(dirname "$0")/.." || all_code

# Whether a tracked test file, other than the fast path's own, names the path outside a comment.
# Exit 0 named, 1 not named, 2 when git cannot answer. The `+` form of the excludes is for macOS's
# bash 3.2, where an empty array is unbound under `set -u`: the search would die with status 1 and
# read as "not named", the unsafe answer.
named_by_a_test() {
  local excludes=() t hits status
  for t in $FAST_TESTS; do excludes+=(":(exclude)$t"); done
  hits=$(git grep -hF -e "$1" -- '*.test.ts' '*.test.tsx' ${excludes[@]+"${excludes[@]}"} 2>/dev/null)
  status=$?
  [ "$status" -gt 1 ] && return 2
  printf '%s\n' "$hits" | grep -vE '^[[:space:]]*(\*|/\*|//)' | grep -q .
}

classify() {
  local file seen=false
  while IFS= read -r file; do
    [ -z "$file" ] && continue
    seen=true
    [[ "$file" =~ ^docs/.+\.md$ || "$file" =~ ^[^/]+\.md$ ]] || all_code
    named_by_a_test "$file"
    [ $? -eq 1 ] || all_code
  done
  [ "$seen" = true ] || all_code
  echo "code=false"
}

case "${1:-}" in
  --classify)
    classify
    ;;
  --range)
    [ $# -eq 3 ] || all_code
    files=$(git diff --no-renames --name-only "$2" "$3" 2>/dev/null) || all_code
    printf '%s\n' "$files" | classify
    ;;
  "")
    committed=$(git diff --no-renames --name-only origin/main...HEAD 2>/dev/null) || all_code
    uncommitted=$(git status --porcelain --no-renames 2>/dev/null | cut -c4-) || all_code
    printf '%s\n%s\n' "$committed" "$uncommitted" | classify
    ;;
  *)
    all_code
    ;;
esac
