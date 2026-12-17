#!/bin/sh
# Run from the checkout root; rejection must precede project creation.
set -eu
tmp=$(mktemp -d "$(pwd -P)/.animator-path-XXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/empty"
ln -s "$tmp/empty" "$tmp/alias"
for path in . "$tmp/empty" "$tmp/alias"; do
  if msg=$(sh scripts/check-animator-install.sh "$path" 2>&1); then
    echo "Unexpectedly accepted $path" >&2
    exit 1
  fi
  test "$msg" = 'Scratch directory must be outside the checkout'
done
test -z "$(ls -A "$tmp/empty")"
