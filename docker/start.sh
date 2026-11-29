#!/usr/bin/env sh
set -eu

step() {
  [ -z "${DMS_BOOT_STEP_FILE:-}" ] || printf '%s\n' "$1" >"$DMS_BOOT_STEP_FILE"
}

step "Installing the dependencies"
pnpm install --frozen-lockfile
rm -f .antelope/dev.json

step "Starting the backend"
./node_modules/.bin/ajs project run -w &
backend=$!
trap 'kill "$backend" 2>/dev/null; exit 0' INT TERM

backend_ready() {
  node -e 'const [{ port }] = require("./.antelope/dev.json").servers.api.endpoints; fetch(`http://127.0.0.1:${port}/`).then((r) => process.exit(r.status === 503 ? 1 : 0), () => process.exit(1))'
}

until [ -f .antelope/dev.json ] && backend_ready; do
  kill -0 "$backend" 2>/dev/null || exit 1
  sleep 1
done

if [ -n "${DMS_PLACEHOLDER_PID:-}" ]; then
  kill "$DMS_PLACEHOLDER_PID" 2>/dev/null || true
  while kill -0 "$DMS_PLACEHOLDER_PID" 2>/dev/null; do sleep 0.1; done
fi
./node_modules/.bin/ajs dms dev &
frontend=$!
trap 'kill "$backend" "$frontend" 2>/dev/null; exit 0' INT TERM
wait "$frontend"
