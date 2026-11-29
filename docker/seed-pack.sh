#!/usr/bin/env sh
set -eu

root=$1
out=$2
max_bytes=$((64 * 1024 * 1024))
max_entries=4000

cd "$root"
[ ! -d app/.antelope/cache ] || hardlink -q -t app/.antelope/cache >/dev/null
mkdir -p "$out"
find app home -mindepth 1 -printf '%y %n %i %s\t%p\n' | awk -F '\t' -v out="$out" -v max_bytes="$max_bytes" -v max_entries="$max_entries" '
  {
    split($1, meta, " ")
    path = substr($0, index($0, "\t") + 1)
    linked = meta[1] == "f" && meta[2] > 1
    if (linked && (meta[3] in chunk_of)) {
      list = out "/" chunk_of[meta[3]] ".list"
      print path >> list
      if (list != current) close(list)
      next
    }
    if (entries > 0 && (bytes + meta[4] > max_bytes || entries >= max_entries)) {
      close(current)
      chunk++
      bytes = 0
      entries = 0
    }
    name = sprintf("%04d", chunk)
    current = out "/" name ".list"
    print path >> current
    bytes += meta[4]
    entries++
    if (linked) chunk_of[meta[3]] = name
  }
'
for list in "$out"/*.list; do
  tar -cf "${list%.list}.tar" --no-recursion --verbatim-files-from -T "$list"
  rm "$list"
done
