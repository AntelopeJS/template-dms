#!/usr/bin/env sh
set -u

parent=$1
mark="DMS_SEED_RUN=$2"

marked() {
  for environ in /proc/[0-9]*/environ; do
    if grep -qxzF "$mark" "$environ" 2>/dev/null; then
      pid=${environ#/proc/}
      echo "${pid%/environ}"
    fi
  done
}

trap 'parent=' TERM
while [ -n "$parent" ] && kill -0 "$parent" 2>/dev/null; do sleep 1; done

pids=$(marked)
[ -z "$pids" ] || kill -TERM $pids 2>/dev/null
deadline=$(($(date +%s) + 30))
while [ -n "$pids" ] && [ "$(date +%s)" -lt "$deadline" ]; do
  sleep 1
  pids=$(marked)
done
[ -z "$pids" ] || kill -KILL $pids 2>/dev/null
exit 0
