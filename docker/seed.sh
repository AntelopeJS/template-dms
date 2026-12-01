#!/usr/bin/env sh
set -eu

[ -n "${DMS_SEED_RUN:-}" ] || exec env DMS_SEED_RUN="$(cat /proc/sys/kernel/random/uuid)" sh "$0"

. /opt/dms/env.sh
mkdir -p "$HOME" "$TMPDIR" "$npm_config_store_dir"

answers() {
  node -e 'const s = require("node:net").connect(process.argv[1], "127.0.0.1", () => process.exit(0)); s.on("error", () => process.exit(1))' "$1"
}

dashboard_answers() {
  node -e 'const port = [...require("node:fs").readFileSync(process.argv[1], "utf8").matchAll(/Local:\s+http:\/\/\S+?:(\d+)\//g)].at(-1)?.[1]; if (!port) process.exit(1); fetch(`http://127.0.0.1:${port}/@vite/client`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))' "$TMPDIR/start.log"
}

env -u DMS_SEED_RUN setsid sh /opt/dms/seed-watch.sh "$DMS_SEED_RUN" "$$" "$(cut -d ' ' -f 22 /proc/$$/stat)" "$PPID" </dev/null >/dev/null 2>&1 &
watch=$!
stop() {
  env -u DMS_SEED_RUN sh /opt/dms/seed-reap.sh "$DMS_SEED_RUN" "$$"
}
trap stop EXIT
trap 'exit 1' INT TERM

serve() {
  set -- $(node -e 'const net = require("node:net"); Promise.all([0, 0].map(() => new Promise((listening) => { const server = net.createServer().listen(0, "127.0.0.1", () => listening(server)); }))).then((servers) => { console.log(servers.map((server) => server.address().port).join(" ")); servers.forEach((server) => server.close()); })')
  db=$1
  dashboard=$2
  deadline=$(($(date +%s) + 300))
  initdb --pgdata "$TMPDIR/db" --username postgres --auth trust >"$TMPDIR/postgres.log" 2>&1
  postgres -D "$TMPDIR/db" -h 127.0.0.1 -p "$db" -k "$TMPDIR" >>"$TMPDIR/postgres.log" 2>&1 &
  postgres=$!
  until answers "$db"; do
    if ! kill -0 "$postgres" 2>/dev/null || [ "$(date +%s)" -gt "$deadline" ]; then
      echo "seed.sh: postgres did not start, so the project starts without a database" >&2
      break
    fi
    sleep 1
  done
  ANTELOPE_CLOUD_SECRET_KEY=$(node -p 'require("node:crypto").randomBytes(32).toString("hex")') \
    DATABASE_URL="postgres://postgres@127.0.0.1:$db/postgres" PORT=$dashboard sh /opt/dms/start.sh >"$TMPDIR/start.log" 2>&1 &
  project=$!
  until dashboard_answers; do
    if ! kill -0 "$project" 2>/dev/null || [ "$(date +%s)" -gt "$deadline" ]; then
      cat "$TMPDIR/start.log" >&2
      return 1
    fi
    sleep 1
  done
  deadline=$(($(date +%s) + 30))
  until ls "$HOME"/.antelopejs/dms-frontend/*/node_modules/.vite/deps/_metadata.json \
    "$HOME"/.antelopejs/dms-frontend/*/dist/server/email-renderer.js >/dev/null 2>&1; do
    if [ "$(date +%s)" -gt "$deadline" ]; then
      echo "seed.sh: the dashboard did not finish its Vite cache and email bundle within 30 s, so the seed packs what it has" >&2
      break
    fi
    sleep 0.2
  done
}

cd /workspace/app
serve || echo "seed.sh: the project did not start, so the image seeds only what it installed before that" >&2
stop

find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .antelope -exec rm -rf {} +
[ ! -d .antelope ] || find .antelope -mindepth 1 -maxdepth 1 ! -name cache -exec rm -rf {} +
rm -rf .antelope/cache/.leases node_modules/.cache
find "$HOME" -mindepth 1 -maxdepth 1 ! -name .antelopejs ! -name .cache -exec rm -rf {} +
find "$XDG_CACHE_HOME" -mindepth 1 -maxdepth 1 ! -name node -exec rm -rf {} +
rm -f "$HOME"/.antelopejs/dms-frontend/*/.session-secret \
  "$HOME"/.antelopejs/dms-frontend/*/.manifest-cache.json \
  "$HOME"/.antelopejs/dms-frontend/*/generated-server-options.json
rm -rf "$TMPDIR" "$npm_config_store_dir"
sh /opt/dms/seed-pack.sh /workspace /seed
kill -TERM "$watch" 2>/dev/null || true
wait "$watch" || true
