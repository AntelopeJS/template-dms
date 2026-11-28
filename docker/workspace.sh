#!/usr/bin/env sh
set -eu

. /opt/dms/env.sh
export HOST="${HOST:-0.0.0.0}"
mkdir -p "$TMPDIR"

export DMS_BOOT_STEP_FILE="$TMPDIR/boot-step"
step() {
  printf '%s\n' "$1" >"$DMS_BOOT_STEP_FILE"
  echo "workspace.sh: $1"
}
step "Starting"
node /opt/dms/placeholder.mjs "$DMS_BOOT_STEP_FILE" &
export DMS_PLACEHOLDER_PID=$!

app=/workspace/app
progress=/workspace/.seed
if [ ! -d "$app/.git" ]; then
  if [ -e "$app" ]; then
    echo "$app exists but holds no git work tree; move or delete it to clone $ANTELOPE_CLOUD_REPOSITORY again" >&2
    exit 1
  fi
  rm -rf "$TMPDIR"/clone.*
  mkdir -p "$progress"
  if [ -e "$progress/clone" ]; then
    echo "workspace.sh: a restart interrupted the clone, so it starts again"
    rm -rf "$progress/clone"
  fi
  step "Cloning $ANTELOPE_CLOUD_REPOSITORY"
  git clone "https://github.com/$ANTELOPE_CLOUD_REPOSITORY" "$progress/clone"
  mv "$progress/clone" "$app"
fi

if [ -d "$progress" ]; then
  total=$(find /opt/dms/seed -name '*.tar' 2>/dev/null | wc -l)
  restored=$(find "$progress" -name '*.tar' | wc -l)
  [ "$restored" = 0 ] || echo "workspace.sh: resuming the restore, $restored of $total parts restored by an earlier start"
  n=0
  for part in /opt/dms/seed/*.tar; do
    [ -e "$part" ] || continue
    n=$((n + 1))
    [ ! -e "$progress/${part##*/}" ] || continue
    step "Restoring the cached dependencies, part $n of $total"
    tar -xf "$part" -C /workspace
    : >"$progress/${part##*/}"
  done
  rm -rf "$progress"
fi
mkdir -p "$HOME" "$npm_config_store_dir"

cd "$app"
exec "$@"
