#!/usr/bin/env sh
set -eu

. /opt/dms/env.sh
export HOST="${HOST:-0.0.0.0}"
mkdir -p "$TMPDIR"

app=/workspace/app
if [ ! -d "$app/.git" ]; then
  if [ -e "$app" ]; then
    echo "$app exists but holds no git work tree; move or delete it to clone $ANTELOPE_CLOUD_REPOSITORY again" >&2
    exit 1
  fi
  rm -rf "$TMPDIR"/clone.*
  clone=$(mktemp -d "$TMPDIR/clone.XXXXXX")
  git clone "https://github.com/$ANTELOPE_CLOUD_REPOSITORY" "$clone/app"
  cp -a /opt/dms/seed "$clone/seed"
  for path in app/node_modules app/.antelope app/antelope-lock .pnpm-store home; do
    case $path in
      app/*) target=$clone/$path ;;
      *) target=/workspace/$path ;;
    esac
    [ ! -e "$clone/seed/$path" ] || [ -e "$target" ] || mv "$clone/seed/$path" "$target"
  done
  mv "$clone/app" "$app"
  rm -rf "$clone"
fi
mkdir -p "$HOME" "$npm_config_store_dir"

cd "$app"
exec "$@"
