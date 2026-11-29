#!/usr/bin/env sh
set -u

run=$1
seed=$2
born=$3
parent=$4

identity() {
  stat=$(cat "/proc/$1/stat" 2>/dev/null) || return 0
  set -- ${stat##*) }
  echo "$2 ${20}"
}

trap 'exit 0' TERM
while [ "$(identity "$seed")" = "$parent $born" ]; do sleep 1; done
trap '' INT TERM
exec sh "${0%/*}/seed-reap.sh" "$run"
