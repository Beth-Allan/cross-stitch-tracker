#!/usr/bin/env bash
# Self-test for scripts/change-scope.sh, the script that decides whether a change is notes only
# and may skip the full gate (item W-5b; Beth's rulings D-58, D-69, D-70). A wrong "notes only"
# answer would let code skip the gate, locally and in CI, so every rule it makes is pinned here.
# `npm run gate` runs this as `check:scope`, and CI runs it again as its own step:
#   bash scripts/test-change-scope.sh
# Ported from ffh-horse-database's scripts/test-change-scope.sh and rewritten for this repo's
# definition of notes, its Vitest layout and the fast path's own tests.
set -u
cd "$(dirname "$0")/.." || exit 1
ROOT="$(pwd)"
PASS=0
FAIL=0
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT

pass() { PASS=$((PASS + 1)); }
fail() {
  FAIL=$((FAIL + 1))
  echo "FAIL: $1"
}

# expect <label> <files, \n-separated> <want> [folder] — classifies the list as given.
expect() {
  local label="$1" files="$2" want="$3" dir="${4:-$ROOT}" got
  got=$(printf '%b' "$files" | (cd "$dir" && bash scripts/change-scope.sh --classify))
  if [ "$got" = "$want" ]; then pass; else fail "$label — wanted '$want', got '$got'"; fi
}

# expect_run <label> <want> <folder> <args...> — runs the script with the given arguments.
expect_run() {
  local label="$1" want="$2" dir="$3" got
  shift 3
  got=$(cd "$dir" && bash scripts/change-scope.sh "$@" </dev/null)
  if [ "$got" = "$want" ]; then pass; else fail "$label — wanted '$want', got '$got'"; fi
}

# ---- what counts as notes, against this repo's own tests (D-69) ---------------------------
expect "the work log is notes: the one test that reads it runs in the fast path" \
  'docs/process/work-log.md\n' "code=false"
expect "a journal note is notes, though the work-log test names a journal file" \
  'docs/process/work-log/journal/2026-12.md\n' "code=false"
expect "the drift file, the ledger and the archive are notes" \
  'docs/process/work-log/drift.md\ndocs/process/maintenance-ledger.md\ndocs/archive/old.md\n' "code=false"
expect "the build plan and the protocol are notes for the gate (D-69), though not for the fence" \
  'docs/process/build-plan.md\ndocs/process/session-protocol.md\n' "code=false"
expect "domain, design and codebase docs are notes" \
  'docs/domain/threads.md\ndocs/design/DESIGN-REFERENCE.md\ndocs/TESTING.md\n' "code=false"
expect "top-level Markdown is notes" 'CLAUDE.md\nWORKFLOW-REFERENCE.md\n' "code=false"
expect "a code file beside notes is code" 'docs/process/work-log.md\nsrc/app/page.tsx\n' "code=true"
expect "Markdown under .claude/ is code: it steers every session" '.claude/skills/review/SKILL.md\n' "code=true"
expect "nested Markdown outside docs/ is code" 'scripts/README.md\n' "code=true"
expect "a file in docs/ that is not Markdown is code" 'docs/archive/planning/config.json\n' "code=true"
expect "the CI workflow is code" '.github/workflows/ci.yml\n' "code=true"
expect "the git hooks are code" '.husky/pre-push\n' "code=true"
expect "the lockfile is code" 'package-lock.json\n' "code=true"
expect "this script is code" 'scripts/change-scope.sh\n' "code=true"
expect "an empty list runs everything" '' "code=true"

# ---- a doc a test reads, in throwaway repos whose tests are the cases' own ----------------
# commit_in <repo> <message> — prints the new commit. The machine's own git settings are kept out,
# so a global signing or hooks setting cannot fail a commit here.
commit_in() {
  git -C "$1" add -A
  git -C "$1" -c user.email=t@t -c user.name=t -c commit.gpgsign=false -c core.hooksPath=/dev/null \
    commit -qm "$2"
  git -C "$1" rev-parse HEAD
}
newrepo() {
  mkdir -p "$1/scripts" "$1/docs/domain" "$1/src/lib/utils" "$1/src/app"
  cp scripts/change-scope.sh "$1/scripts/"
  git -C "$1" init -qb main
}

repo="$SCRATCH/repo"
newrepo "$repo"
commit() { commit_in "$repo" "$1"; }
echo "# named" >"$repo/docs/domain/named.md"
echo "# commented" >"$repo/docs/commented.md"
echo "# fast" >"$repo/docs/fast.md"
echo "# other" >"$repo/docs/other.md"
echo "export const page = 1;" >"$repo/src/app/page.ts"
cat >"$repo/src/app/reads.test.ts" <<'EOF'
// docs/commented.md is only mentioned in this comment
const text = readFileSync(join(root, folder, "named.md"), "utf8");
EOF
echo 'const live = readFileSync("docs/fast.md", "utf8");' >"$repo/src/lib/utils/work-log.test.ts"
base=$(commit "first")

expect "a doc a test reaches by its file name, the path built from parts, is code" \
  'docs/domain/named.md\n' "code=true" "$repo"
expect "a doc no test names stays notes" 'docs/other.md\n' "code=false" "$repo"
expect "Markdown in a folder named docs that is not the top-level one is code" \
  'src/docs/other.md\n' "code=true" "$repo"
expect "a name that only begins like Markdown is code, under docs/" 'docs/other.mdx\n' "code=true" "$repo"
expect "a name that only begins like Markdown is code, at the top level" 'other.md.bak\n' "code=true" "$repo"
expect "a doc named only in a test's comment stays notes" 'docs/commented.md\n' "code=false" "$repo"
expect "a doc named only by a test the fast path runs stays notes" 'docs/fast.md\n' "code=false" "$repo"
git -C "$repo" rm -q --cached src/app/reads.test.ts
expect "an untracked test file is not read (the search is over tracked files)" \
  'docs/domain/named.md\n' "code=false" "$repo"
git -C "$repo" add src/app/reads.test.ts

folder="$SCRATCH/folder"
newrepo "$folder"
echo "# a" >"$folder/docs/domain/a.md"
echo "# top" >"$folder/TOP.md"
echo 'const all = readdirSync(join(root, "docs", "domain"));' >"$folder/src/app/all.test.ts"
commit_in "$folder" "first" >/dev/null
expect "every doc is code once a test reads the docs folder" 'docs/domain/a.md\n' "code=true" "$folder"
expect "top-level Markdown is not inside the docs folder a test reads" 'TOP.md\n' "code=false" "$folder"
echo 'const all = readdirSync("../../docs/domain");' >"$folder/src/app/all.test.ts"
commit_in "$folder" "a relative path" >/dev/null
expect "a relative path to the docs folder counts too" 'docs/domain/a.md\n' "code=true" "$folder"
echo 'const top = readFileSync(join(root, "TOP.md"), "utf8");' >"$folder/src/app/view.test.tsx"
commit_in "$folder" "a tsx test" >/dev/null
expect "a .test.tsx file that names a doc counts as much as a .test.ts" 'TOP.md\n' "code=true" "$folder"

# ---- --range: the files a CI merge commit changes -----------------------------------------
echo "more" >>"$repo/docs/commented.md"
notes=$(commit "notes only")
expect_run "--range: a notes-only commit is notes" "code=false" "$repo" --range "$base" "$notes"
echo "export const page = 2;" >>"$repo/src/app/page.ts"
code=$(commit "code")
expect_run "--range: a code commit is code" "code=true" "$repo" --range "$notes" "$code"
git -C "$repo" mv src/app/page.ts docs/page.md
moved=$(commit "code moved into docs")
expect_run "--range: code moved into docs/ is code (the old name counts)" "code=true" "$repo" --range "$code" "$moved"
expect_run "--range: a commit git cannot find runs everything" "code=true" "$repo" --range "$base" deadbeef
expect_run "--range: a missing argument runs everything" "code=true" "$repo" --range "$base"
expect_run "an unknown argument runs everything" "code=true" "$repo" --everything

# ---- no arguments: the branch against origin/main, plus what is not committed yet ---------
expect_run "local: with no origin/main to compare, everything runs" "code=true" "$repo"
git -C "$repo" update-ref refs/remotes/origin/main "$moved"
echo "a note" >>"$repo/docs/commented.md"
commit "a notes-only branch" >/dev/null
expect_run "local: a notes-only branch is notes" "code=false" "$repo"
echo "export const extra = 1;" >"$repo/src/app/extra.ts"
expect_run "local: an untracked code file on a notes-only branch is code" "code=true" "$repo"
rm "$repo/src/app/extra.ts"
echo "// edit" >>"$repo/src/app/reads.test.ts"
expect_run "local: an uncommitted code edit on a notes-only branch is code" "code=true" "$repo"
git -C "$repo" checkout -q -- src/app/reads.test.ts
expect_run "local: back to notes once the edit is gone" "code=false" "$repo"
git -C "$repo" update-ref refs/remotes/origin/main HEAD
git -C "$repo" mv src/app/reads.test.ts docs/moved.md
commit "code moved into docs on the branch" >/dev/null
expect_run "local: code moved into docs/ on the branch is code (the old name counts)" "code=true" "$repo"
mkdir -p "$SCRATCH/plain/scripts"
cp scripts/change-scope.sh "$SCRATCH/plain/scripts/"
expect_run "outside a git repository, everything runs" "code=true" "$SCRATCH/plain"
expect "outside a git repository, a doc cannot be checked against the tests, so it is code" \
  'docs/fixture.md\n' "code=true" "$SCRATCH/plain"

# ---- pre-push runs the gate only on the Node .nvmrc names ------------------------------
# The hook's own copy, run as Husky runs it (`sh -e`), in a folder with no change-scope.sh, so
# whatever passes the Node check ends at the stubbed npm's "gate". The match is checkNode's
# (src/lib/utils/work-log.ts, tested there): a bare major takes any release of it, a full version
# only itself, and a missing node or .nvmrc is refused with the hook's own message.
hook="$SCRATCH/hook"
mkdir -p "$hook/bin"
cp .husky/pre-push "$hook/"
printf '#!/bin/sh\n[ -n "$FAKE_NODE" ] || exit 127\necho "$FAKE_NODE"\n' >"$hook/bin/node"
printf '#!/bin/sh\necho "npm $*"\n' >"$hook/bin/npm"
chmod +x "$hook/bin/node" "$hook/bin/npm"
git -C "$hook" init -qb main
commit_in "$hook" "the hook" >/dev/null
# expect_node <label> <.nvmrc, or - for none> <node version, or "" for none> <want: gate|refused>
expect_node() {
  local got
  rm -f "$hook/.nvmrc"
  [ "$2" = - ] || printf '%s\n' "$2" >"$hook/.nvmrc"
  got=$(cd "$hook" && FAKE_NODE="$3" PATH="$hook/bin:$PATH" sh -e ./pre-push </dev/null 2>&1)
  case "$got" in
    *"npm run gate"*) got=gate ;;
    *"pre-push: Node "*"The gate runs only on that version."*) got=refused ;;
  esac
  if [ "$got" = "$4" ]; then pass; else fail "pre-push Node: $1 — wanted $4, got: $got"; fi
}
expect_node "26.14.0 under .nvmrc 26 runs the gate" 26 26.14.0 gate
expect_node "a v-prefixed full version matches itself" v26.14.0 26.14.0 gate
expect_node "24.22.3 under .nvmrc 26 is refused" 26 24.22.3 refused
expect_node "260.1.0 is not a release of 26" 26 260.1.0 refused
expect_node "another release under a full version is refused" 26.14.0 26.15.0 refused
expect_node "no node on PATH is refused with the message" 26 "" refused
expect_node "no .nvmrc is refused with the message" - 26.14.0 refused

# ---- the wiring: the gate runs this self-test, and the fast path runs the tests it trusts --
if grep -q '"gate": "[^"]*npm run check:scope' package.json &&
  grep -q '"check:scope": "bash scripts/test-change-scope.sh"' package.json; then
  pass
else
  fail "wiring: npm run gate runs this self-test as check:scope"
fi
fast=$(sed -n 's/^FAST_TESTS="\(.*\)"$/\1/p' scripts/change-scope.sh)
want="\"gate:notes\": \"npm run check:work-log && npm run format:check && vitest run $fast\","
if [ -n "$fast" ] && grep -qxF "    $want" package.json; then
  pass
else
  fail "wiring: npm run gate:notes is exactly the size check, formatting and the tests FAST_TESTS names"
fi
for t in $fast; do
  if [ -f "$t" ]; then pass; else fail "wiring: the fast-path test $t exists"; fi
done
# What counts as a test file is written twice: Vitest's `include` runs it, and the script searches
# it for a doc's readers. Every file pattern Vitest runs must be one the script searches, or a doc
# read only by a test of a new kind (a .spec.ts, say) would take the fast path unseen.
searched=$(sed -n "s/.*git grep -hF .* -- \(.*\) \${excludes.*/\1/p" scripts/change-scope.sh | tr -d "'")
included=$(sed -n '/^    include: \[/s/.*\[\(.*\)\].*/\1/p' vitest.config.ts | tr -d '" ' | tr ',' '\n')
if [ -z "$searched" ] || [ -z "$included" ]; then
  fail "wiring: read the test-file patterns of change-scope.sh ('$searched') and vitest.config.ts ('$included')"
else
  set -f # the patterns are words here, not globs for the shell to expand
  for glob in $included; do
    case " $searched " in
      *" ${glob##*/} "*) pass ;;
      *) fail "wiring: vitest.config.ts runs $glob, which change-scope.sh does not search ($searched)" ;;
    esac
  done
  set +f
fi

echo "----------------------------------------"
echo "change-scope self-test: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ] || exit 1
exit 0
