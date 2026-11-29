#!/usr/bin/env sh
set -u

mark="DMS_SEED_RUN=$1"
spare=${2:-}

marked() {
  grep -lxzF -- "$mark" /proc/[0-9]*/environ 2>/dev/null | while IFS=/ read -r _ _ pid _; do
    [ "$pid" = "$spare" ] || echo "$pid"
  done
}

trap '' INT TERM
deadline=$(($(date +%s) + 10))
signalled=" "
pids=$(marked)
while [ -n "$pids" ] && [ "$(date +%s)" -lt "$deadline" ]; do
  for pid in $pids; do
    case "$signalled" in
      *" $pid "*) ;;
      *)
        kill -TERM "$pid" 2>/dev/null
        signalled="$signalled$pid "
        ;;
    esac
  done
  sleep 1
  pids=$(marked)
done
[ -z "$pids" ] || kill -KILL $pids 2>/dev/null
exit 0
