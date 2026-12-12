#!/usr/bin/env python3
"""Read a Bash tool call the way the shell will run it: as a list of simple commands.

Ported from another project's guard, without its release-tag exemption (no session here pushes
from main) and with `pr-creates` added, for the record of which session opened a PR. The guards
used to search a command's whole text, so a commit message or a heredoc that merely *named* a
bypass was refused. Now they act only on a command that is actually being run:

  * the line is split into simple commands on `;` `&&` `||` `|` `&`, newlines and subshell
    parentheses, after backslash-newline continuations are joined and `#` comments dropped;
  * heredoc bodies are dropped — they are data — unless a shell is the one reading them
    (`bash <<EOF`), when the body is read as more commands;
  * leading environment assignments (`GH_TOKEN=… gh …`), redirections and wrappers (`env`,
    `command`, `exec`, `time`, `nohup`, `sudo`, `{`, `!`, `then`, `do`, …) are skipped, so the
    program a simple command runs is its first word; the assignments are kept beside it, since
    `HUSKY=0` switches the hooks off;
  * code a shell is handed — `bash -c "…"`, a `$(…)` inside double quotes, a backtick
    substitution — is read again as commands. An unquoted `$(…)` needs no second read: its
    parentheses already split it into a simple command of its own.

Anything else that runs a program — a python script calling `subprocess`, an alias, a wrapper
not listed below (`gtimeout`, zsh's `noglob`, `find … -exec`), a function body — is out of reach
by design, and so is a `HUSKY=0` written some other way (`$'0'`, `${X:-0}`, `printf -v`, a line in
Husky's own `~/.config/husky/init.sh`). So is one quoting trap: a ` #` after a quote inside
`"$(… ')' …)"` is read as a comment, and the rest of its line is dropped. The guards' threat model is a session drifting into
a move it should have taken to Beth, not one working to get around her (`.claude/rules/
git-workflow.md`, and session-protocol §5 for the review fence).

Usage, reading the hook payload on stdin:
  shell_commands.py pr-creates        one line per `gh pr create` run — `create:<its --head
                                      branch>`, or a bare `create:` for the checked-out branch;
                                      `switch:` too when the same call also changes branch
  shell_commands.py merges            one line per `gh pr merge` run — `merge:<its PR argument>`,
                                      a bare `merge:` for the checked-out branch's PR, or
                                      `merge-elsewhere:` when it names a repository with -R; a
                                      tab and the commit it names follow when it has
                                      --match-head-commit
  shell_commands.py git-guard BRANCH  guard-git's refusal reason, or nothing when allowed
  shell_commands.py commands          each simple command as a JSON list (for checking by hand)
"""

import json
import re
import shlex
import sys

SHELLS = {"sh", "bash", "zsh", "dash", "ksh"}
WRAPPERS = {"command", "exec", "time", "nohup", "builtin", "nice", "timeout", "xargs", "watch",
            "caffeinate", "stdbuf"}
WRAPPER_VALUE_FLAGS = {
    "timeout": {"-s", "--signal", "-k", "--kill-after"},
    "xargs": {"-I", "-n", "-L", "-P", "-s", "-d", "-E", "-a", "--max-args", "--max-procs",
              "--delimiter", "--arg-file", "--max-chars", "--max-lines", "--replace"},
    "watch": {"-n", "--interval"},
    "caffeinate": {"-t", "-w"},
    "stdbuf": {"-i", "-o", "-e"},
}
KEYWORDS = {"{", "}", "!", "if", "then", "else", "elif", "fi", "do", "done", "while", "until"}
PUNCTUATION = set("();<>|&\n")
ENV_ASSIGNMENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*=")
HEREDOC = re.compile(r"(?<!<)<<-?(?!<)\s*(?P<q>['\"]?)(?P<tag>[A-Za-z_][^\s;&|<>()'\"`\\$]*)(?P=q)")
SHELL_OWNER = re.compile(r"(?:^|[\s;&|(])(?:bash|sh|zsh|dash|ksh)\b(?![-.\w])")
MAX_DEPTH = 4


def program(word):
    return word.rsplit("/", 1)[-1]


def quote_state(line, quote):
    """The quote open at each position of a line, given the one open at its start.

    Returns (a list of the quote before each character, the quote open after the line)."""
    before = []
    position = 0
    while position < len(line):
        char = line[position]
        before.append(quote)
        if quote == "'":
            if char == "'":
                quote = ""
        elif char == "\\" and position + 1 < len(line):
            before.append(quote)
            position += 1
        elif quote == '"':
            if char == '"':
                quote = ""
        elif char in "'\"":
            quote = char
        position += 1
    return before, quote


def split_heredocs(command):
    """The command with every heredoc body removed, plus the bodies a shell will run.

    A `<<WORD` inside quotes is text, not a heredoc: a commit message naming one must not swallow
    the lines after it."""
    lines = command.split("\n")
    skeleton = []
    shell_bodies = []
    quote = ""
    index = 0
    while index < len(lines):
        line = lines[index]
        skeleton.append(line)
        index += 1
        before, quote = quote_state(line, quote)
        starts = [start for start in HEREDOC.finditer(line) if not before[start.start()]]
        if not starts:
            continue
        owner_is_shell = bool(SHELL_OWNER.search(line[: starts[0].start()]))
        for start in starts:
            tag = start.group("tag")
            body = []
            while index < len(lines) and lines[index].strip() != tag:
                body.append(lines[index])
                index += 1
            index += 1
            if owner_is_shell:
                shell_bodies.append("\n".join(body))
    return "\n".join(skeleton), shell_bodies


def after_bodies(text, position, tags):
    """Where the text resumes after the heredoc bodies that start at position, one per tag.

    Unchanged when a body has no end line: its lines are then read as text, never skipped."""
    lines = text[position:].split("\n")
    line = 0
    for tag in tags:
        while line < len(lines) and lines[line].strip() != tag:
            line += 1
        if line == len(lines):
            return position
        line += 1
    return position + sum(len(skipped) + 1 for skipped in lines[:line])


def closing_paren(text, start):
    """The `)` that closes the `$(` before start. A heredoc body is data, so a `)` in one, or in a
    message written as `"$(cat <<'EOF' … EOF)"`, closes nothing."""
    depth = 1
    position = start
    tags = []
    while position < len(text):
        char = text[position]
        heredoc = HEREDOC.match(text, position) if char == "<" else None
        if heredoc:
            tags.append(heredoc.group("tag"))
            position = heredoc.end()
            continue
        if char == "\n" and tags:
            position = after_bodies(text, position + 1, tags)
            tags = []
            continue
        if char == "(":
            depth += 1
        elif char == ")":
            depth -= 1
            if depth == 0:
                return position
        position += 1
    return len(text)


def prepare(text):
    """Join continuations, drop comments, and lift out the substitutions that need a second read.

    Quote-aware: a `#` or a backtick inside single quotes is text, and so is everything else
    a single-quoted string holds.
    """
    text = text.replace("\\\n", " ")
    out = []
    substitutions = []
    quote = ""
    position = 0
    while position < len(text):
        char = text[position]
        if quote == "'":
            out.append(char)
            if char == "'":
                quote = ""
            position += 1
            continue
        if char == "\\" and position + 1 < len(text):
            out.append(text[position : position + 2])
            position += 2
            continue
        if char == "`":
            end = text.find("`", position + 1)
            end = len(text) if end == -1 else end
            substitutions.append(text[position + 1 : end])
            out.append(text[position : end + 1])
            position = end + 1
            continue
        if quote == '"':
            if char == '"':
                quote = ""
            elif text.startswith("$(", position):
                end = closing_paren(text, position + 2)
                substitutions.append(text[position + 2 : end])
                out.append(text[position : end + 1])
                position = end + 1
                continue
            out.append(char)
            position += 1
            continue
        if char in "'\"":
            quote = char
        elif char == "#" and (position == 0 or text[position - 1] in " \t\n;&|("):
            end = text.find("\n", position)
            position = len(text) if end == -1 else end
            continue
        out.append(char)
        position += 1
    return "".join(out), substitutions


def tokenize(text):
    lexer = shlex.shlex(text, posix=True, punctuation_chars="();<>|&\n")
    lexer.whitespace_split = True
    lexer.whitespace = " \t\r"
    lexer.commenters = ""
    try:
        return list(lexer)
    except ValueError:
        # Unbalanced quotes — a line the shell would refuse to run too. Read it as plain words,
        # still split into commands, rather than pretend to know more.
        return re.findall(r"[();<>|&\n]+|[^\s();<>|&]+", text)


def is_punctuation(token):
    return bool(token) and set(token) <= PUNCTUATION


PUNCTUATION_PIECE = re.compile(r"&>>?|[<>]+&?|&&|\|\||[;|()\n&]")


def split_punctuation(tokens):
    """Split the runs shlex glues together, so a separator beside a redirect still ends a command.

    `<(` and `>(` open a process substitution, which runs a command of its own: each becomes a
    plain `(`. Without this, `diff <(gh pr merge 1)` and `true;>out gh pr merge 1` hid the merge."""
    out = []
    for token in tokens:
        if not is_punctuation(token) or len(token) == 1:
            out.append(token)
            continue
        out.extend(PUNCTUATION_PIECE.findall(token.replace("<(", "(").replace(">(", "(")))
    return out


class Command(list):
    """A simple command's words from its program on, with the assignments written before it.

    Empty when the command is assignments alone (`HUSKY=0` on a line of its own)."""

    def __init__(self, words, assignments=()):
        super().__init__(words)
        self.assignments = list(assignments)


def strip_prefix(words):
    """Drop what comes before the program: assignments, wrappers and shell keywords."""
    assignments = []
    while words:
        head = words[0]
        if ENV_ASSIGNMENT.match(head):
            assignments.append(head)
            words = words[1:]
        elif head in KEYWORDS:
            words = words[1:]
        elif program(head) == "env":
            words = words[1:]
            while words and (words[0].startswith("-") or ENV_ASSIGNMENT.match(words[0])):
                if ENV_ASSIGNMENT.match(words[0]):
                    assignments.append(words[0])
                takes_value = words[0] in ("-u", "--unset", "-C", "--chdir", "-S", "--split-string")
                words = words[2:] if takes_value else words[1:]
        elif program(head) == "sudo":
            words = words[1:]
            while words and words[0].startswith("-"):
                takes_value = words[0] in ("-u", "-g", "-C", "-h", "-p", "-U", "-r", "-t")
                words = words[2:] if takes_value else words[1:]
        elif program(head) in WRAPPERS:
            name = program(head)
            words = words[1:]
            if name == "nice" and words[:1] == ["-n"]:
                words = words[2:]
            value_flags = WRAPPER_VALUE_FLAGS.get(name, set())
            while words and words[0].startswith("-"):
                words = words[2:] if words[0] in value_flags else words[1:]
            if name == "timeout" and words:
                words = words[1:]
        else:
            break
    return Command(words, assignments)


def shell_code(args):
    """The `-c` operand a shell is handed, if any (`bash -c '…'`, `bash -lc '…'`)."""
    position = 0
    while position < len(args):
        arg = args[position]
        if arg in ("-o", "+o", "-O", "+O"):
            position += 2
            continue
        if not arg.startswith(("-", "+")):
            return None
        if not arg.startswith("--") and "c" in arg[1:]:
            return args[position + 1] if position + 1 < len(args) else None
        position += 1
    return None


def simple_commands(command, depth=0):
    if depth > MAX_DEPTH:
        return []
    skeleton, shell_bodies = split_heredocs(command)
    text, substitutions = prepare(skeleton)

    found = []
    for body in shell_bodies:
        found.extend(simple_commands(body, depth + 1))
    for inner in substitutions:
        found.extend(simple_commands(inner, depth + 1))

    words = []
    tokens = split_punctuation(tokenize(text)) + ["\n"]
    position = 0
    while position < len(tokens):
        token = tokens[position]
        if is_punctuation(token) and (">" in token or "<" in token):
            if words and words[-1].isdigit():
                words.pop()
            position += 2
            continue
        if is_punctuation(token):
            words = strip_prefix(words)
            if words or words.assignments:
                found.append(words)
            if words:
                if program(words[0]) in SHELLS:
                    code = shell_code(words[1:])
                    if code is not None:
                        found.extend(simple_commands(code, depth + 1))
                elif program(words[0]) == "eval":
                    found.extend(simple_commands(" ".join(words[1:]), depth + 1))
            words = []
        else:
            words.append(token)
        position += 1
    return found


# ---- gh pr merge -----------------------------------------------------------------------------

MERGE_VALUE_FLAGS = {
    "-b", "--body", "-F", "--body-file", "-t", "--subject", "--match-head-commit",
    "-A", "--author-email", "-R", "--repo",
}


REPO_FLAGS = ("-R", "--repo")


def merge_args(words):
    """The arguments after `gh pr merge`, or None when the command is something else.

    A `-R <repo>` written between `pr` and `merge` is kept among the arguments it returns."""
    if program(words[0]) != "gh" or words[1:2] != ["pr"]:
        return None
    rest = words[2:]
    moved = []
    while rest and (rest[0] in REPO_FLAGS or rest[0].startswith("--repo=")):
        take = 1 if "=" in rest[0] else 2
        moved, rest = moved + rest[:take], rest[take:]
    if rest[:1] != ["merge"]:
        return None
    return rest[1:] + moved


def names_other_repo(args):
    return any(arg in REPO_FLAGS or arg.startswith(("--repo=", "-R")) for arg in args)


API_MERGE = re.compile(r"pulls/[^/\s]+/merge\b|mergePullRequest|enablePullRequestAutoMerge")


def api_merges(words):
    """Whether a `gh api` call merges a PR (REST `pulls/<n>/merge`, or a GraphQL mutation that
    merges one now or turns on its auto-merge)."""
    return program(words[0]) == "gh" and words[1:2] == ["api"] and any(
        API_MERGE.search(arg) for arg in words[2:]
    )


def match_head(args):
    """The commit a merge names with --match-head-commit, or "" when it names none."""
    for position, arg in enumerate(args):
        if arg == "--match-head-commit":
            return args[position + 1] if position + 1 < len(args) else ""
        if arg.startswith("--match-head-commit="):
            return arg.split("=", 1)[1]
    return ""


def merge_ref(args):
    """The PR a merge names — a number, branch or URL — or "" for the checked-out branch's."""
    position = 0
    while position < len(args):
        arg = args[position]
        if arg == "--":
            return args[position + 1] if position + 1 < len(args) else ""
        if arg.startswith("-"):
            position += 2 if arg in MERGE_VALUE_FLAGS else 1
            continue
        return arg
    return ""


# ---- gh pr create -----------------------------------------------------------------------------

CREATE_HEAD_FLAGS = {"-H", "--head"}


def create_head(words):
    """The branch a `gh pr create` opens a PR from: its --head, or "" for the checked-out one.

    None when the command is something else."""
    if program(words[0]) != "gh" or words[1:3] != ["pr", "create"]:
        return None
    args = words[3:]
    for position, arg in enumerate(args):
        if arg in CREATE_HEAD_FLAGS:
            return args[position + 1] if position + 1 < len(args) else ""
        for flag in CREATE_HEAD_FLAGS:
            if arg.startswith(flag + "="):
                return arg.split("=", 1)[1]
    return ""


def changes_branch(words):
    """A command after which the checked-out branch may not be the one the hook read: a branch
    switch, or a move to another folder (a worktree, say)."""
    if program(words[0]) in ("cd", "pushd", "popd"):
        return True
    git = git_parts(words)
    return git is not None and git[0] in ("checkout", "switch")


# ---- git --------------------------------------------------------------------------------------

GIT_GLOBAL_VALUE_FLAGS = {"-C", "-c", "--git-dir", "--work-tree", "--namespace", "--config-env",
                          "--exec-path", "--super-prefix"}
COMMIT_VALUE_SHORT = set("mFcCt")
COMMIT_ATTACHED_SHORT = set("Su")
COMMIT_VALUE_LONG = {
    "--message", "--file", "--author", "--date", "--template", "--reuse-message",
    "--reedit-message", "--fixup", "--squash", "--cleanup", "--trailer", "--pathspec-from-file",
    "--gpg-sign", "--untracked-files",
}
PUSH_VALUE_FLAGS = {"-o", "--push-option", "--repo", "--receive-pack", "--exec"}


def git_parts(words):
    """(subcommand, its arguments, the -c settings) of a git command, or None."""
    if program(words[0]) != "git":
        return None
    args = words[1:]
    settings = []
    while args and args[0].startswith("-"):
        flag = args[0]
        if flag in GIT_GLOBAL_VALUE_FLAGS and len(args) > 1:
            if flag in ("-c", "--config-env"):
                settings.append(args[1])
            args = args[2:]
        else:
            if flag.startswith("--config-env="):
                settings.append(flag.split("=", 1)[1])
            args = args[1:]
    if not args:
        return None
    return args[0], args[1:], settings


def switches_hooks_off(settings):
    return any(setting.lower().startswith("core.hookspath") for setting in settings)


CONFIG_READS = {"--get", "--get-all", "--get-regexp", "--get-urlmatch", "-l", "--list"}
CONFIG_READ_SUBCOMMANDS = {"get", "list"}
CONFIG_UNSETS = {"--unset", "--unset-all"}
CONFIG_SECTION_MOVES = {"--remove-section", "--rename-section"}
CONFIG_SECTION_SUBCOMMANDS = {"remove-section", "rename-section"}
HUSKY_HOOKS = ".husky/_"


def config_switches_hooks_off(args):
    """Whether `git config` moves core.hooksPath off Husky's folder, the only place this repo's
    hooks live: a write of any other value, an unset, or the `core` section removed or renamed,
    each of which leaves git running the empty .git/hooks. Writing `.husky/_` turns them back on."""
    lowered = [arg.lower() for arg in args]
    moves_section = args[:1] and args[0] in CONFIG_SECTION_SUBCOMMANDS
    if "core" in lowered and (moves_section or any(arg in CONFIG_SECTION_MOVES for arg in lowered)):
        return True
    if "core.hookspath" not in lowered:
        return False
    if args[0] in CONFIG_READ_SUBCOMMANDS or any(arg in CONFIG_READS for arg in args):
        return False
    if args[0] == "unset" or any(arg in CONFIG_UNSETS for arg in args):
        return True
    values = [arg for arg in args[lowered.index("core.hookspath") + 1 :] if not arg.startswith("-")]
    return bool(values) and values[0] != HUSKY_HOOKS


SHELL_EXPORTS = {"export", "declare", "typeset", "readonly"}


def sets_husky_off(words):
    """Whether a command sets HUSKY to 0, which makes Husky skip every hook: as an assignment
    before it (`HUSKY=0 git push`, `env HUSKY=0 …`, a line of its own) or by `export HUSKY=0`."""
    if "HUSKY=0" in words.assignments:
        return True
    return bool(words) and program(words[0]) in SHELL_EXPORTS and "HUSKY=0" in words[1:]


def skips_verify(arg):
    """`--no-verify`, or a shortening git accepts for it (`--no-verif`, `--no-veri`)."""
    return len(arg) >= len("--no-veri") and "--no-verify".startswith(arg)


def commit_skips_hooks(args):
    position = 0
    while position < len(args):
        arg = args[position]
        position += 1
        if arg == "--":
            return False
        if skips_verify(arg):
            return True
        if arg.startswith("--"):
            if arg in COMMIT_VALUE_LONG:
                position += 1
            continue
        if not arg.startswith("-") or arg == "-":
            continue
        cluster = arg[1:]
        for offset, flag in enumerate(cluster):
            if flag == "n":
                return True
            if flag in COMMIT_ATTACHED_SHORT:
                break
            if flag in COMMIT_VALUE_SHORT:
                if offset == len(cluster) - 1:
                    position += 1
                break
    return False


def push_parts(args):
    """(flags, operands) of `git push` — operands are the remote and the refspecs."""
    flags = []
    operands = []
    position = 0
    while position < len(args):
        arg = args[position]
        position += 1
        if arg == "--":
            operands.extend(args[position:])
            break
        if arg.startswith("-"):
            flags.append(arg)
            if arg in PUSH_VALUE_FLAGS:
                position += 1
            continue
        operands.append(arg)
    return flags, operands


def push_forces(flags, operands):
    for flag in flags:
        if flag in ("--force", "--force-with-lease", "--force-if-includes") or flag.startswith(
            "--force-with-lease="
        ):
            return True
        if not flag.startswith("--") and "f" in flag[1:]:
            return True
    return any(operand.startswith("+") for operand in operands[1:])


def names_main(operand):
    destination = operand.rsplit(":", 1)[-1].lstrip("+")
    return destination in ("main", "refs/heads/main")


def git_guard(commands, branch):
    for words in commands:
        if sets_husky_off(words):
            return ("HUSKY=0 / export HUSKY=0 — Husky reads it as 'skip every hook', so no call "
                    "sets it, whatever the command")
        if not words:
            continue
        git = git_parts(words)
        if git is not None:
            subcommand, args, settings = git
            if subcommand in ("commit", "push", "merge") and switches_hooks_off(settings):
                return "git -c core.hooksPath=… — it switches the repo's hooks off"
            if subcommand == "config" and config_switches_hooks_off(args):
                return "git config core.hooksPath — anything but .husky/_ switches the repo's hooks off"
            if subcommand == "commit" and commit_skips_hooks(args):
                return "git commit --no-verify / -n"
            if subcommand == "push":
                flags, operands = push_parts(args)
                if any(skips_verify(flag) for flag in flags):
                    return "git push --no-verify"
                if push_forces(flags, operands):
                    return "git push --force / -f / --force-with-lease / +refspec"
                if any(names_main(operand) for operand in operands):
                    return "git push targeting main — main moves only by squash-merged PR"
                if branch == "main":
                    return "git push while checked out on main — branch first (hard rule 1), then push the branch"
        merge = merge_args(words)
        if merge is not None and any(arg == "--admin" or arg.startswith("--admin=") for arg in merge):
            return "gh pr merge --admin — it bypasses the required status checks; nothing merges red"
        if merge is not None and any(arg == "--auto" or arg.startswith("--auto=") for arg in merge):
            return ("gh pr merge --auto — GitHub would merge later whatever the head is then, past "
                    "the review fence; nothing auto-merges, because merging deploys")
        if api_merges(words):
            return "a merge through gh api — merge with gh pr merge <number>, which the review fence can check"
    return ""


def main(argv):
    try:
        payload = json.load(sys.stdin)
        command = (payload.get("tool_input") or {}).get("command") or ""
    except Exception:
        return 0
    found = simple_commands(command) if command else []
    commands = [words for words in found if words]
    query = argv[1] if len(argv) > 1 else ""

    if query == "pr-creates":
        heads = [head for head in (create_head(words) for words in commands) if head is not None]
        for head in heads:
            print("create:" + head)
        if heads and any(changes_branch(words) for words in commands):
            print("switch:")
    elif query == "merges":
        for words in commands:
            args = merge_args(words)
            if args is None:
                continue
            if names_other_repo(args):
                print("merge-elsewhere:")
                continue
            match = match_head(args)
            print("merge:" + merge_ref(args) + ("\t" + match if match else ""))
    elif query == "git-guard":
        reason = git_guard(found, argv[2] if len(argv) > 2 else "")
        if reason:
            print(reason)
    elif query == "commands":
        for words in commands:
            print(json.dumps(words))
    else:
        print("usage: shell_commands.py pr-creates | merges | git-guard BRANCH | commands", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
