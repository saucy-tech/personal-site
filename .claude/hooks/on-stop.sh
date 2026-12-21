#!/bin/sh
# Claude Code Stop hook: run the repo's fresh-clone check before the agent stops.
# Install as .claude/hooks/on-stop.sh and wire it in .claude/settings.json.
#
# Contract
#   exit 0  checks passed, checks are off here, or they failed again after 3 retries:
#           let the agent stop (the last case prints a systemMessage for the person).
#   exit 2  checks failed: Claude Code blocks the stop and feeds stderr back to the agent.
#
# It runs only in Claude Cloud (CLAUDE_CODE_REMOTE=true) or where someone opted in
# with CLAUDE_RUN_STOP_CHECKS=1, such as a sandboxed T3 worktree. Native Windows has
# no sandbox, so an unset variable keeps the check from running there unasked.
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || [ "${CLAUDE_RUN_STOP_CHECKS:-}" = "1" ] || exit 0

max_tries=3
tail_lines=80
tail_bytes=8000

root=${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}
cd "$root" || exit 0
check=${CLAUDE_STOP_CHECK:-scripts/check.sh}
[ -f "$check" ] || exit 0

# The hook's stdin is JSON; key the try counter by session so sessions don't share it.
session=$(cat 2>/dev/null | sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([A-Za-z0-9_-]*\)".*/\1/p' | head -n 1)
state_dir=$(git rev-parse --git-dir 2>/dev/null || echo "${TMPDIR:-/tmp}")
counter="$state_dir/claude-stop-tries-${session:-default}"

log=$(mktemp "${TMPDIR:-/tmp}/claude-stop-check.XXXXXX") || exit 0
if sh "$check" >"$log" 2>&1 </dev/null; then
  rm -f "$log" "$counter"
  exit 0
fi

tries=0
[ -f "$counter" ] && tries=$(cat "$counter" 2>/dev/null)
case $tries in '' | *[!0-9]*) tries=0 ;; esac
next=$((tries + 1))
if [ "$next" -gt "$max_tries" ]; then
  # Failed again after the agent spent its retries: let it stop and tell the person.
  rm -f "$log" "$counter"
  printf '{"systemMessage": "%s is still failing after %s tries"}\n' "$check" "$max_tries"
  exit 0
fi

echo "$next" >"$counter"
{
  echo "$check failed (try $next of $max_tries). Last output:"
  tail -n "$tail_lines" "$log" | tail -c "$tail_bytes"
} >&2
rm -f "$log"
echo "Checks failed"
exit 2
