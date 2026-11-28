#!/usr/bin/env sh
set -eu

export HOME=/workspace/home
export TMPDIR=/workspace/tmp
export npm_config_store_dir=/workspace/.pnpm-store
export HOST="${HOST:-0.0.0.0}"
mkdir -p "$HOME" "$TMPDIR" "$npm_config_store_dir"

app=/workspace/app
if [ ! -d "$app/.git" ]; then
  if [ -e "$app" ]; then
    echo "$app exists but holds no git work tree; move or delete it to clone $ANTELOPE_CLOUD_REPOSITORY again" >&2
    exit 1
  fi
  rm -rf "$TMPDIR"/clone.*
  clone=$(mktemp -d "$TMPDIR/clone.XXXXXX")
  git clone "https://github.com/$ANTELOPE_CLOUD_REPOSITORY" "$clone/app"
  mv "$clone/app" "$app"
  rm -rf "$clone"
fi

cd "$app"
exec "$@"
