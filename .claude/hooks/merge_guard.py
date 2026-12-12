#!/usr/bin/env python3
"""The review fence: decide whether a `gh pr merge` may run.

guard-git.sh calls this once per merge the command runs, with the PR the merge names ("" for the
checked-out branch's), the session's id, the project root, and the commit the merge names with
--match-head-commit ("" for none). It prints nothing when the merge
may go ahead, and the refusal, ready for the session to relay, when it may not.

A PR's changed files put it in one of four classes:

  * sensitive — any file, or the old name of a renamed one, matches review-gated-paths.txt.
    Refused when this session opened the PR, while it lacks the layer-1 record, and while no
    comment carries the layer-3 record naming the PR's head commit, so a push after the review
    needs a fresh one; and while the merge does not name that commit with --match-head-commit, so
    that GitHub refuses it if the head moves before it runs. The builder never merges its own
    sensitive work (CLAUDE.md hard rule 3).
  * records — every file is a record: the work log and its folder, the maintenance ledger, the
    archives. Passes (D-61). Everything that steers a later session is not a record.
  * notes — scripts/change-scope.sh, the gate's fast-path classifier (D-69), reads every file,
    and the old name of a renamed one, as notes. Layer 1 is the checklist pass alone (D-91 ③), so
    it is refused while neither the description nor a comment carries the checklist record or the
    layer-1 record. A script that cannot answer reads as code. Its "does a test read this doc?"
    half greps the test files of this checkout, not the PR's merge with main, so a test main gained
    after this checkout was cut goes unseen; CI still runs that test, from the merge commit.
  * code — anything else. Refused while neither carries the layer-1 record, the one that says
    both passes ran; the checklist record does not count here.

When GitHub cannot say what changed, it refuses: a guard that guesses has stopped being one.

The records are whole lines (Markdown heading marks ignored) matched exactly, so a PR that quotes
a record inside a sentence or a code block does not carry it. The repository is public, so a
record counts only from an account with access to it (GitHub's author association OWNER, MEMBER
or COLLABORATOR; Claude's comments and PRs read MEMBER): a comment by its author, the description
by the PR's. The layer-3 record counts only as a comment,
because the builder writes the description. Builder and reviewer share one GitHub account, so this
makes a review impossible to forget, not impossible to fake (session-protocol §5).
"""

import json
import os
import re
import shutil
import subprocess
import sys

LAYER_1_RECORD = "Layer-1 review — `/code-review high` + checklist pass"
NOTES_RECORD = "Layer-1 review — checklist pass alone, notes only"
LAYER_3_RECORD = "Layer-3 review — passed in a fresh `/review` session of commit"
LAYER_3_LINE = re.compile(re.escape(LAYER_3_RECORD) + r" ([0-9a-fA-F]{40})")
COMMIT = re.compile(r"[0-9a-f]{40}")
WITH_ACCESS = {"OWNER", "MEMBER", "COLLABORATOR"}
NOTES = re.compile(
    r"^docs/process/(work-log(-archive)?\.md|work-log/.+\.md|maintenance-ledger\.md)$"
    r"|^docs/archive/.+\.md$"
)
GH_TIMEOUT = 12
SCOPE_TIMEOUT = 5
OPENERS_FILE = os.path.join(".claude", "run", "pr-openers.tsv")
HOOKS_DIR = os.path.dirname(os.path.abspath(__file__))
PATHS_FILE = os.path.join(HOOKS_DIR, "review-gated-paths.txt")
CHANGE_SCOPE = os.path.join(HOOKS_DIR, "..", "..", "scripts", "change-scope.sh")


class Unknown(Exception):
    """GitHub's answer was missing or could not be read."""


def gh_binary():
    return shutil.which("gh") or "/opt/homebrew/bin/gh"


def gh(args, root, token):
    env = dict(os.environ)
    if token:
        env["GH_TOKEN"] = token
    try:
        done = subprocess.run(
            [gh_binary(), *args], cwd=root, env=env, capture_output=True, text=True, timeout=GH_TIMEOUT
        )
    except (OSError, subprocess.TimeoutExpired) as error:
        raise Unknown(f"`gh {' '.join(args[:2])}` did not run ({error})") from error
    if done.returncode != 0:
        detail = (done.stderr or done.stdout).strip().splitlines()
        raise Unknown(f"`gh {' '.join(args[:2])}` failed: {detail[-1] if detail else 'no message'}")
    return done.stdout


def adolwyn_token(root):
    try:
        return gh(["auth", "token", "--user", "adolwyn"], root, None).strip()
    except Unknown:
        return ""


def patterns():
    with open(PATHS_FILE, encoding="utf-8") as handle:
        lines = [line.strip() for line in handle]
    return [re.compile(line) for line in lines if line and not line.startswith("#")]


def pr_facts(ref, root, token):
    view = ["pr", "view", "--json", "number,headRefName,headRefOid,body,comments,changedFiles"]
    if ref:
        view.insert(2, ref)
    try:
        pr = json.loads(gh(view, root, token))
        number = int(pr["number"])
        expected = int(pr["changedFiles"])
    except (ValueError, KeyError, TypeError) as error:
        raise Unknown(f"`gh pr view` gave an answer that could not be read ({error})") from error

    listing = gh(
        [
            "api",
            "--paginate",
            f"repos/{{owner}}/{{repo}}/pulls/{number}/files",
            "--jq",
            '.[] | [.filename, (.previous_filename // "")] | @tsv',
        ],
        root,
        token,
    )
    rows = [line.split("\t") for line in listing.splitlines() if line.strip()]
    if not rows or len(rows) != expected:
        raise Unknown(
            f"GitHub listed {len(rows)} changed file(s) for PR #{number}, which says it changes {expected}"
        )
    paths = [name for row in rows for name in row if name]
    author = gh(
        ["api", f"repos/{{owner}}/{{repo}}/pulls/{number}", "--jq", ".author_association"],
        root,
        token,
    ).strip()
    body = (pr.get("body") or "") if author in WITH_ACCESS else ""
    head = str(pr.get("headRefOid") or "").lower()
    if not COMMIT.fullmatch(head):
        raise Unknown(f"`gh pr view` named no head commit for PR #{number}")
    comments = [
        comment.get("body") or ""
        for comment in pr.get("comments") or []
        if comment.get("authorAssociation") in WITH_ACCESS
    ]
    return number, pr.get("headRefName") or "", head, body, comments, paths


def notes_only(paths):
    """Whether change-scope.sh reads every path as notes. Any other answer, or none, is code."""
    try:
        done = subprocess.run(
            ["bash", CHANGE_SCOPE, "--classify"],
            input="".join(f"{path}\n" for path in paths),
            capture_output=True,
            text=True,
            timeout=SCOPE_TIMEOUT,
        )
    except (OSError, subprocess.TimeoutExpired):
        return False
    return done.returncode == 0 and done.stdout.strip() == "code=false"


def record_lines(texts):
    """Each line of the texts that could be a record: outside code blocks, heading marks dropped."""
    for text in texts:
        fenced = False
        for line in text.splitlines():
            if line.lstrip().startswith(("```", "~~~")):
                fenced = not fenced
                continue
            if fenced or line.startswith(("    ", "\t")):
                continue
            yield line.strip().lstrip("#").strip()


def carries(record, texts):
    """Whether any text holds the record as a line of its own, outside code blocks."""
    return any(line == record for line in record_lines(texts))


def reviewed_commits(texts):
    """The commits the texts' layer-3 records name, lower-cased."""
    named = (LAYER_3_LINE.fullmatch(line) for line in record_lines(texts))
    return [match.group(1).lower() for match in named if match]


def opened_here(session, branch, root):
    if not session or not branch:
        return False
    try:
        with open(os.path.join(root, OPENERS_FILE), encoding="utf-8") as handle:
            rows = [line.rstrip("\n").split("\t") for line in handle]
    except OSError:
        return False
    return any(len(row) >= 2 and row[0] == session and row[1] == branch for row in rows)


def decide(ref, session, root, match=""):
    """The refusal for one merge, or "" when it may go ahead."""
    named = f"PR {ref}" if ref else "this branch's PR"
    try:
        number, branch, head, body, comments, paths = pr_facts(ref, root, adolwyn_token(root))
    except Unknown as error:
        return (
            f"could not tell what {named} changes: {error}. The fence refuses rather than guess. "
            "Next: check the network and that `gh auth token --user adolwyn` works, then retry."
        )

    gated = patterns()
    sensitive = sorted({path for path in paths if any(p.search(path) for p in gated)})
    if sensitive:
        shown = ", ".join(sensitive[:5]) + (" …" if len(sensitive) > 5 else "")
        if opened_here(session, branch, root):
            return (
                f"PR #{number} changes review-gated files ({shown}) and this session opened the PR. "
                "The session that builds sensitive work never merges it (hard rule 3). "
                "Next: set the item to `built, awaiting review` in the work log and stop; "
                "a fresh `/review` session merges it."
            )
        if not carries(LAYER_1_RECORD, [body, *comments]):
            return layer_1_refusal(number, "changes review-gated files")
        reviewed = reviewed_commits(comments)
        if head in reviewed:
            if match.lower() == head:
                return ""
            return (
                f"PR #{number} changes review-gated files ({shown}) and its review names commit "
                f"{head}, but the merge does not name it, so a push landing before it runs would "
                f"merge unreviewed. Next: gh pr merge {number} --squash --delete-branch "
                f"--match-head-commit {head}"
            )
        if reviewed:
            return (
                f"PR #{number} changes review-gated files ({shown}) and its layer-3 record names "
                f"commit {reviewed[-1]}, but the PR's head is {head}: a push after the review needs "
                "a fresh one. Next: a fresh `/review` session reviews the head and posts the record "
                "naming it (session-protocol §5)."
            )
        return (
            f"PR #{number} changes review-gated files ({shown}) and no comment carries the layer-3 "
            f"record, a line reading exactly: {LAYER_3_RECORD} {head}. "
            "Next: it waits for a fresh `/review` session, which posts that comment when its "
            "review of the head commit passes (session-protocol §5)."
        )

    if all(NOTES.match(path) for path in paths):
        return ""

    texts = [body, *comments]
    if carries(LAYER_1_RECORD, texts):
        return ""
    if notes_only(paths):
        if carries(NOTES_RECORD, texts):
            return ""
        return (
            f"PR #{number} changes only notes (D-69) and carries no layer-1 record. Its layer 1 is "
            "the checklist-reviewer pass alone (session-protocol §5). Next: run it and put a line "
            f"in the description or a comment reading exactly: {NOTES_RECORD}"
        )
    if carries(NOTES_RECORD, texts):
        return (
            f"PR #{number} changes code, not only notes as scripts/change-scope.sh reads them "
            "(D-69), and carries only the checklist pass's record. Code takes both passes. Next: "
            "run `/code-review high` too and put a line in the description or a comment reading "
            f"exactly: {LAYER_1_RECORD}"
        )
    return layer_1_refusal(number, "changes code")


def layer_1_refusal(number, what):
    return (
        f"PR #{number} {what} and carries no layer-1 record, a line in its description or a "
        f"comment reading exactly: {LAYER_1_RECORD}. "
        "Next: run layer 1's two passes (session-protocol §5) and put that record in the PR."
    )


def main(argv):
    if len(argv) not in (4, 5):
        print(
            "usage: merge_guard.py <pr ref or ''> <session id> <project root> [head it names]",
            file=sys.stderr,
        )
        return 2
    reason = decide(argv[1], argv[2], argv[3], argv[4] if len(argv) == 5 else "")
    if reason:
        print(reason)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
