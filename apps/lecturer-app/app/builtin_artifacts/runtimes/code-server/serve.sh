#!/bin/bash
export CODE_SERVER_PORT=9911
export LIVE_SERVER_PORT=9090
export USE_NOTES_SERVER="${USE_NOTES_SERVER:-0}"
export SERVE_MODE="${SERVE_MODE:-live}"
set -euo pipefail

# Optional: start in a separate session so you can kill the whole process tree cleanly
setsid code-server --bind-addr 127.0.0.1:$CODE_SERVER_PORT --auth none  &
pid=$!

cleanup() {
  # Graceful stop
  kill -TERM "$pid" 2>/dev/null || true

  # If it spawned children, try to stop them too
  pkill -TERM -P "$pid" 2>/dev/null || true

  # Reap
  wait "$pid" 2>/dev/null || true
}

trap cleanup EXIT INT TERM HUP  # trap is the standard way to do cleanup on exit/signals :contentReference[oaicite:1]{index=1}

# Emit a side-effect-only config module that registers the vscode domain with
# browser-mounter. Pattern A from the plugin's config concept: each *.config.js
# is an ES module whose only effect is to call `addDomain(name, config)`.
# Order/visibility: this file lives next to the (auto-generated) presentation.html
# in the same directory the static server / live-server serves from, so the
# relative import resolves against that directory.
cat > browser.config.js <<JS
import { addDomain } from "./libs/browser-mounter/browser-mounter.js";

const vscodeBase = "http://localhost:${CODE_SERVER_PORT}/?folder=${PWD}/code";

addDomain("vscode", {
  base: vscodeBase,
  suffixTarget: "query:folder",
});
JS

if [ "$USE_NOTES_SERVER" = "1" ]; then
  node notes-server.js \
    --hostname=0.0.0.0 \
    --port="$LIVE_SERVER_PORT" \
    --presentationDir=. \
    --presentationIndex=/WebApps-Entwicklung_einer_reaktiven_Komponente_für_das_vue.js_Framework.html \
    --revealDir=. \
    --pluginDir=./notes-speaker-view
elif [ "$SERVE_MODE" = "static" ]; then
  python3 -m http.server "$LIVE_SERVER_PORT" --bind 0.0.0.0
else
  npx live-server --port="$LIVE_SERVER_PORT" --ignore='**/code/**'
fi
