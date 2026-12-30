#!/usr/bin/env bash
# Use a private copy for each comparison. Never reset a native developer profile.
set -euo pipefail
plugin=$(cd "$(dirname "$0")/../../.." && pwd)
export ROOT=$(git -C "$plugin" rev-parse --show-toplevel)
export LOGSEQ_E2E_HOST_CACHE=${LOGSEQ_E2E_HOST_CACHE:-"$plugin/.cache/logseq-e2e/app"}
baseline=${1:?Supply the Git revision of the unmodified plugin}
case "$baseline" in -*) exit 2;; esac
revision=$(git -C "$ROOT" rev-parse --verify "$baseline^{commit}")
cd "$plugin"
node scripts/verify-build.mjs
test -n "$DISPLAY"
test -z "${LOGSEQ_E2E_PROFILE:-}"
scratch=$(mktemp -d)
echo "Editor comparison in $scratch"
for graph in plain mixed; do
  work=$scratch/$graph
  mkdir -p "$work/tests/e2e" "$work/baseline"
  cp -r src config package.json icon.svg dist "$work/"
  cp -r tests/e2e/{runtime.mjs,host.mjs,performance-probe.mjs,logseq-release.json,editor} "$work/tests/e2e/"
  modules="$ROOT/node_modules"
  if test -d tests/e2e/node_modules/@playwright/test; then modules="$plugin/tests/e2e/node_modules"; fi
  ln -s "$modules" "$work/node_modules"
  for file in index.js BUILD.json; do
    git -C "$ROOT" show "$revision:apps/lecturer-plugin/dist/$file" > "$work/baseline/$file"
  done
  (
    cd "$work"
    pwd -P > .editor-test-root
    if test "$graph" = mixed; then node tests/e2e/editor/init.mjs; fi
    node tests/e2e/editor/fixture.mjs "$graph"
    cp -a .cache/logseq-e2e/profile-* seed
    if test "$graph" = mixed; then
      node tests/e2e/editor/sidebar.mjs
      NAVIGATION_ONLY=1 OUT=navigation node tests/e2e/editor/stress.mjs off
    fi
    IDLE=1 OUT=counts node tests/e2e/editor/bench.mjs baseline-probe probe
    # Six permutations, each treatment in each position twice.
    IDLE=1 REOPEN=1 node tests/e2e/editor/bench.mjs off baseline on on baseline off baseline on off off on baseline on off baseline baseline off on
    node tests/e2e/editor/report.mjs samples-*.json
    if test "$graph" = plain; then
      node tests/e2e/editor/native.mjs
      node tests/e2e/editor/events.mjs
      node tests/e2e/editor/remote-schema.mjs
    else
      export PYTHON="$ROOT/apps/lecturer-app/.venv/bin/python"
      mkdir wheel-source
      cp -r "$ROOT"/apps/lecturer-app/{app,pyproject.toml,README.md,LICENSE} wheel-source/
      uv build --offline --wheel --out-dir wheels wheel-source
      unzip -q wheels/*.whl -d installed
      source tests/e2e/editor/deps.sh
      OBSERVATION_ONLY=1 OUT=observe node tests/e2e/editor/stress.mjs on auto
      COLD_NAVIGATION=1 OBSERVATION_ONLY=1 OUT=cold node tests/e2e/editor/stress.mjs auto
      SETTLED_MOVES=1 OUT=settled node tests/e2e/editor/stress.mjs auto
      node tests/e2e/editor/stress.mjs off baseline on auto
    fi
  )
done
