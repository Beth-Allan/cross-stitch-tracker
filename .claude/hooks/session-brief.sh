#!/usr/bin/env bash
# SessionStart hook (W-2b): prints the start-of-session brief from scripts/session-brief.ts, which
# Claude Code adds to the session's context. It must never slow or stop a session, so it always
# exits 0 and says in one line what it could not do. Settings fire it on a new session, /clear and
# compaction, not on a resume, whose context already holds a brief.
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" 2>/dev/null || exit 0
if [ -x node_modules/.bin/tsx ]; then
    node_modules/.bin/tsx scripts/session-brief.ts 2>/dev/null ||
        echo "── start-of-session brief failed; read the Up-next queue in docs/process/work-log.md ──"
else
    echo "── no start-of-session brief here (no node_modules: run npm install); read the Up-next queue in docs/process/work-log.md ──"
fi
exit 0
