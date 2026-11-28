#!/usr/bin/env sh
set -eu

. /opt/dms/env.sh
mkdir -p "$HOME" "$TMPDIR/db" "$npm_config_store_dir"

answers() {
  node -e 'const s = require("node:net").connect(process.argv[1], "127.0.0.1", () => process.exit(0)); s.on("error", () => process.exit(1))' "$1"
}
for port in 27017 5010 3001; do
  if answers "$port"; then
    echo "seed.sh: port $port is already in use, so the build cannot start the project" >&2
    exit 1
  fi
done

group=
stop() {
  if [ -n "$group" ]; then
    kill -TERM "-$group" 2>/dev/null || true
    waited=0
    while kill -0 "-$group" 2>/dev/null && [ "$waited" -lt 30 ]; do sleep 1; waited=$((waited + 1)); done
    kill -KILL "-$group" 2>/dev/null || true
    group=
  fi
  mongod --dbpath "$TMPDIR/db" --shutdown >/dev/null 2>&1 || true
}
trap stop EXIT
trap 'exit 1' INT TERM

serve() {
  mongod --quiet --bind_ip 127.0.0.1 --dbpath "$TMPDIR/db" --fork --logpath "$TMPDIR/mongod.log" >/dev/null \
    || echo "seed.sh: mongod did not start, so the project starts without a database" >&2
  ANTELOPE_CLOUD_SECRET_KEY=$(node -p 'require("node:crypto").randomBytes(32).toString("hex")') \
    MONGODB_URL=mongodb://127.0.0.1:27017 setsid sh /opt/dms/start.sh >"$TMPDIR/start.log" 2>&1 &
  group=$!
  deadline=$(($(date +%s) + 900))
  until node -e 'fetch("http://127.0.0.1:3001/@vite/client").then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))'; do
    if ! kill -0 "$group" 2>/dev/null || [ "$(date +%s)" -gt "$deadline" ]; then
      cat "$TMPDIR/start.log" >&2
      return 1
    fi
    sleep 1
  done
}

cd /workspace/app
serve || echo "seed.sh: the project did not start, so the image seeds only what it installed before that" >&2
stop

find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .antelope ! -name antelope-lock -exec rm -rf {} +
[ ! -d .antelope ] || find .antelope -mindepth 1 -maxdepth 1 ! -name cache -exec rm -rf {} +
rm -rf .antelope/cache/.leases node_modules/.cache
find "$HOME" -mindepth 1 -maxdepth 1 ! -name .antelopejs ! -name .cache -exec rm -rf {} +
find "$XDG_CACHE_HOME" -mindepth 1 -maxdepth 1 ! -name node -exec rm -rf {} +
rm -f "$HOME"/.antelopejs/dms-frontend/*/.session-secret \
  "$HOME"/.antelopejs/dms-frontend/*/.manifest-cache.json \
  "$HOME"/.antelopejs/dms-frontend/*/generated-server-options.json
rm -rf "$TMPDIR" "$npm_config_store_dir"
sh /opt/dms/seed-pack.sh /workspace /seed
