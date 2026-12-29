#!/usr/bin/env sh
set -eu

pnpm install --frozen-lockfile
rm -f .antelope/dev.json

./node_modules/.bin/ajs project run -w &
backend=$!
trap 'kill "$backend" 2>/dev/null || true; wait; exit 0' INT TERM

backend_ready() {
  node -e 'const [{ port }] = require("./.antelope/dev.json").servers.api.endpoints; fetch(`http://127.0.0.1:${port}/`).then((r) => process.exit(r.status === 503 ? 1 : 0), () => process.exit(1))'
}

until [ -f .antelope/dev.json ] && backend_ready; do
  kill -0 "$backend" 2>/dev/null || exit 1
  sleep 1
done
# The postinstall sync runs before the modules are in .antelope/cache.
./node_modules/.bin/agent-skills sync || echo "agent-skills sync failed: some skills are missing until dms restarts" >&2

./node_modules/.bin/ajs dms dev &
frontend=$!
trap 'kill "$backend" "$frontend" 2>/dev/null || true; wait; exit 0' INT TERM

while kill -0 "$backend" 2>/dev/null && kill -0 "$frontend" 2>/dev/null; do
  sleep 1
done
stopped=$frontend
kill -0 "$backend" 2>/dev/null || stopped=$backend
status=0
wait "$stopped" || status=$?
kill "$backend" "$frontend" 2>/dev/null || true
wait
exit "$status"
