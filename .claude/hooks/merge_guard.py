#!/usr/bin/env python3
"""The review fence: decide whether a `gh pr merge` may run (item W-3; Beth's rulings D-55 ③, D-57).

guard-git.sh calls this once per merge the command runs, with the PR the merge names ("" for the
checked-out branch's), the session's id, and the project root. It prints nothing when the merge
may go ahead, and the refusal, ready for the session to relay, when it may not.

A PR's changed files put it in one of three classes:

  * sensitive — any file, or the old name of a renamed one, matches review-gated-paths.txt.
    Refused when this session opened the PR, while it lacks the layer-1 record, and while no
    comment posted after its latest commit carries the layer-3 record. The builder never merges
    its own sensitive work (CLAUDE.md hard rule 3).
  * notes — every file is a record: the work log and its folder, the maintenance ledger, the
    archives (Beth's ruling D-61). Passes. Everything that steers a later session is not notes.
  * code — anything else. Refused while neither the description nor a comment carries the
    layer-1 record.

When GitHub cannot say what changed, it refuses: a guard that guesses has stopped being one.

The records are whole lines (Markdown heading marks ignored) matched exactly, so a PR that quotes
a record inside a sentence or a code block does not carry it. The layer-3 record counts only as a comment, because
the builder writes the description. Builder and reviewer share one GitHub account and anyone can
write a comment, so this makes a review impossible to forget, not impossible to fake
(session-protocol §5).
"""

import json
import os
import re
import shutil
import subprocess
import sys

LAYER_1_RECORD = "Layer-1 review — `/code-review high` + checklist pass"
LAYER_3_RECORD = "Layer-3 review — passed in a fresh `/review` session"
NOTES = re.compile(
    r"^docs/process/(work-log(-archive)?\.md|work-log/.+\.md|maintenance-ledger\.md)$"
    r"|^docs/archive/.+\.md$"
)
GH_TIMEOUT = 12
OPENERS_FILE = os.path.join(".claude", "run", "pr-openers.tsv")
PATHS_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "review-gated-paths.txt")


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
    view = ["pr", "view", "--json", "number,headRefName,body,comments,commits,changedFiles"]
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
    commits = pr.get("commits") or []
    latest = max((commit.get("committedDate") or "" for commit in commits), default="")
    comments = [
        (comment.get("createdAt") or "", comment.get("body") or "")
        for comment in pr.get("comments") or []
    ]
    return number, pr.get("headRefName") or "", pr.get("body") or "", comments, latest, paths


def carries(record, texts):
    """Whether any text holds the record as a line of its own, outside code blocks."""
    for text in texts:
        fenced = False
        for line in text.splitlines():
            if line.lstrip().startswith(("```", "~~~")):
                fenced = not fenced
                continue
            if fenced or line.startswith(("    ", "\t")):
                continue
            if line.strip().lstrip("#").strip() == record:
                return True
    return False


def opened_here(session, branch, root):
    if not session or not branch:
        return False
    try:
        with open(os.path.join(root, OPENERS_FILE), encoding="utf-8") as handle:
            rows = [line.rstrip("\n").split("\t") for line in handle]
    except OSError:
        return False
    return any(len(row) >= 2 and row[0] == session and row[1] == branch for row in rows)


def decide(ref, session, root):
    """The refusal for one merge, or "" when it may go ahead."""
    named = f"PR {ref}" if ref else "this branch's PR"
    try:
        number, branch, body, comments, latest, paths = pr_facts(ref, root, adolwyn_token(root))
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
        if not carries(LAYER_1_RECORD, [body, *(text for _, text in comments)]):
            return layer_1_refusal(number, "changes review-gated files")
        if not carries(LAYER_3_RECORD, [text for posted, text in comments if posted >= latest]):
            return (
                f"PR #{number} changes review-gated files ({shown}) and no comment posted since its "
                f"latest commit carries the layer-3 record, a line reading exactly: {LAYER_3_RECORD}. "
                "Next: it waits for a fresh `/review` session, which posts that comment when its "
                "review of the latest commit passes (session-protocol §5)."
            )
        return ""

    if all(NOTES.match(path) for path in paths):
        return ""

    if not carries(LAYER_1_RECORD, [body, *(text for _, text in comments)]):
        return layer_1_refusal(number, "changes code")
    return ""


def layer_1_refusal(number, what):
    return (
        f"PR #{number} {what} and carries no layer-1 record, a line in its description or a "
        f"comment reading exactly: {LAYER_1_RECORD}. "
        "Next: run layer 1's two passes (session-protocol §5) and put that record in the PR."
    )


def main(argv):
    if len(argv) != 4:
        print("usage: merge_guard.py <pr ref or ''> <session id> <project root>", file=sys.stderr)
        return 2
    reason = decide(argv[1], argv[2], argv[3])
    if reason:
        print(reason)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
