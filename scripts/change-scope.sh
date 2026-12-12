#!/usr/bin/env bash
# Is this change notes only? Prints one line, for CI ($GITHUB_OUTPUT), the pre-push hook and the
# merge fence (.claude/hooks/merge_guard.py, which sends a PR's files to --classify, D-91 ③):
#   code=true    run the whole gate (`npm run gate`)
#   code=false   every changed file is notes: run the fast path (`npm run gate:notes`)
# Item W-5b. Beth's rulings: D-58 (a notes-only change skips the gate), D-69 (what notes are),
# D-70 (this file and its self-test are review-gated, because a wrong answer here switches the
# gate off). Self-tested by scripts/test-change-scope.sh.
#
# Notes are Markdown under docs/ or at the top level (D-69), unless a tracked test file may read
# it: that test is a fixture's reader, and only the full gate runs it. A test may read a doc when,
# outside a comment, it names the file (its name alone is enough, so a path built from parts
# counts) or, for a doc under docs/, the docs folder itself as a quoted or relative path. The
# fast path's own tests, FAST_TESTS, are the exception, because `gate:notes` runs them; the
# self-test holds that list and `gate:notes` to the same files. The merge fence asks this script the
# same question, about a PR's files, to decide whether layer 1 is the checklist pass alone (D-91 ③);
# its records-only class, which needs no record, is narrower (D-61).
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

# Whether a tracked test file, other than the fast path's own, may read the file (see above).
# Exit 0 named, 1 not named, 2 when git cannot answer. The `+` form of the excludes is for macOS's
# bash 3.2, where an empty array is unbound under `set -u`: the search would die with status 1 and
# read as "not named", the unsafe answer.
named_by_a_test() {
  local excludes=() patterns=(-e "${1##*/}") t q hits status
  for t in $FAST_TESTS; do excludes+=(":(exclude)$t"); done
  if [[ "$1" == docs/* ]]; then
    for q in '"' "'" '`' '/'; do patterns+=(-e "${q}docs/" -e "${q}docs${q}"); done
    patterns+=(-e '/docs"' -e "/docs'" -e '/docs`')
  fi
  hits=$(git grep -hF "${patterns[@]}" -- '*.test.ts' '*.test.tsx' ${excludes[@]+"${excludes[@]}"} 2>/dev/null)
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
    uncommitted=$(git status --porcelain --no-renames 2>/dev/null) || all_code
    printf '%s\n%s\n' "$committed" "$(printf '%s\n' "$uncommitted" | cut -c4-)" | classify
    ;;
  *)
    all_code
    ;;
esac
