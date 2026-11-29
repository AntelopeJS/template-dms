#!/usr/bin/env sh
set -u

mark="DMS_SEED_RUN=$1"
spare=${2:-}

marked() {
  for environ in /proc/[0-9]*/environ; do
    pid=${environ#/proc/}
    pid=${pid%/environ}
    [ "$pid" = "$spare" ] || ! grep -qxzF "$mark" "$environ" 2>/dev/null || echo "$pid"
  done
}

trap '' INT TERM
deadline=$(($(date +%s) + 10))
pids=$(marked)
while [ -n "$pids" ] && [ "$(date +%s)" -lt "$deadline" ]; do
  kill -TERM $pids 2>/dev/null
  sleep 1
  pids=$(marked)
done
[ -z "$pids" ] || kill -KILL $pids 2>/dev/null
exit 0
