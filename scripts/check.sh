#!/bin/sh
# Fresh-clone check: the one command an agent, the Stop hook and CI all run.
# Usage: sh scripts/check.sh
# Installs dependencies from the lockfile, then runs `pnpm quality:gate`
# (lint, test typecheck, Jest, content checks, CSP drift). The Next build and
# the Worker smoke test stay in CI because they are slower.
# No secrets, no live services; the only network use is the package install.
set -eu

cd "$(dirname "$0")/.."
start=$(date +%s)
export PYTHONUTF8=1

step() {
  echo "== $*"
  "$@"
}

# Use the pnpm version pinned in package.json. A different pnpm on PATH
# (such as pnpm 12) fails here with ERR_PNPM_VERIFY_DEPS_BEFORE_RUN, so fall
# back to npx with the pinned version.
pinned=$(sed -n 's/.*"packageManager": *"pnpm@\([0-9.]*\)".*/\1/p' package.json)
if command -v pnpm >/dev/null 2>&1 && [ "$(pnpm --version 2>/dev/null)" = "$pinned" ]; then
  pnpm_cmd="pnpm"
else
  pnpm_cmd="npx -y pnpm@$pinned"
fi

# Syntax-check the repo's shell scripts with the shell named in their shebang.
for f in scripts/*.sh .claude/hooks/*.sh; do
  [ -f "$f" ] || continue
  case $(head -n 1 "$f") in
    *bash*) step bash -n "$f" ;;
    *) step sh -n "$f" ;;
  esac
done

# $pnpm_cmd is unquoted on purpose so "npx -y pnpm@x" splits into words.
# shellcheck disable=SC2086
step $pnpm_cmd install --frozen-lockfile
# shellcheck disable=SC2086
step $pnpm_cmd quality:gate

elapsed=$(( $(date +%s) - start ))
echo "check.sh passed in ${elapsed}s"
[ "$elapsed" -le 120 ] || echo "check.sh took over 2 minutes; move slow suites to CI." >&2
