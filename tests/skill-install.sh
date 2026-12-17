#!/bin/sh
# Run from the checkout root with an existing external scratch directory.
set -eu
[ "$#" -eq 1 ] || { echo "Usage: sh tests/skill-install.sh EXTERNAL_SCRATCH_DIRECTORY" >&2; exit 2; }
root=$(pwd -P)
scratch=$(CDPATH='' cd -- "$1" && pwd -P)
case "$scratch/" in
  "$root/"*) echo 'Scratch directory must be outside the checkout' >&2; exit 2 ;;
esac
work=$(mktemp -d "$scratch/skill-check.XXXXXX")
trap 'rm -rf "$work"' EXIT
trap 'exit 1' HUP INT TERM
export DISABLE_TELEMETRY=1
sh scripts/check-animator-install.sh "$work"
