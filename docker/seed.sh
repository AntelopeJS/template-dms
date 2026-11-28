#!/usr/bin/env sh
set -eu

. /opt/dms/env.sh
mkdir -p "$HOME" "$TMPDIR/db" "$npm_config_store_dir"
mongod --quiet --bind_ip 127.0.0.1 --dbpath "$TMPDIR/db" --fork --logpath "$TMPDIR/mongod.log" >/dev/null

serve() {
  MONGODB_URL=mongodb://127.0.0.1:27017 sh /opt/dms/start.sh >"$TMPDIR/start.log" 2>&1 &
  start=$!
  deadline=$(($(date +%s) + 900))
  until node -e 'fetch("http://127.0.0.1:3001/@vite/client").then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))'; do
    if ! kill -0 "$start" 2>/dev/null || [ "$(date +%s)" -gt "$deadline" ]; then
      kill "$start" 2>/dev/null || true
      cat "$TMPDIR/start.log" >&2
      return 1
    fi
    sleep 1
  done
  kill "$start"
  wait "$start"
}

cd /workspace/app
serve || echo "seed.sh: the project did not start, so the image seeds only what it installed before that" >&2
mongod --dbpath "$TMPDIR/db" --shutdown >/dev/null

find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .antelope ! -name antelope-lock -exec rm -rf {} +
[ ! -d .antelope ] || find .antelope -mindepth 1 -maxdepth 1 ! -name cache -exec rm -rf {} +
find "$HOME" -mindepth 1 -maxdepth 1 ! -name .antelopejs ! -name .cache -exec rm -rf {} +
find "$XDG_CACHE_HOME" -mindepth 1 -maxdepth 1 ! -name node -exec rm -rf {} +
rm -f "$HOME"/.antelopejs/dms-frontend/*/.session-secret "$HOME"/.antelopejs/dms-frontend/*/.manifest-cache.json
rm -rf "$TMPDIR"
