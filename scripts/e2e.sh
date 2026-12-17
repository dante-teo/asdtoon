#!/bin/sh
# One owned directory and one pack (prepack builds both TS projects).
set -eu
[ "$#" -eq 1 ] || { echo 'Usage: pnpm test:e2e EXTERNAL_SCRATCH_PARENT' >&2; exit 2; }
parent=$(CDPATH='' cd -- "$1" && pwd -P)
case "$parent/" in
  "$(pwd -P)/"*) echo 'Scratch directory must be outside the checkout' >&2; exit 2 ;;
esac
work=$(mktemp -d "$parent/asdtoon-e2e-XXXXXX")
trap 'rm -rf "$work"' EXIT
trap 'exit 1' HUP INT TERM
pnpm pack --pack-destination "$work"
version=$(node -p 'require("./package.json").version')
sh docs/check-packed-release.sh "$work" "$work/asdtoon-$version.tgz"
ASDTOON_OUTPUT_DIR="$work/png" pnpm regression
node docs/m2/baseline.mjs > "$work/baseline.json"
ASDTOON_OUTPUT_DIR="$work/forward" pnpm exec tsx docs/m2/generate.mjs
ASDTOON_OUTPUT_DIR="$work/reverse" pnpm exec tsx docs/m2/generate.mjs --reverse
node --input-type=module - "$work" <<'JS'
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const frames = (direction) => JSON.parse(
  readFileSync(`${process.argv[2]}/${direction}/samples.json`, "utf8"),
).cellFrames;
const orb = [0, 59, 60, 61, 90, 119, 120, 121, 179, 180, 181];
const contact = [14, 15, 16, 44, 45, 46, 59, 60, 61];
assert.deepEqual(frames("forward"), { orb, contact });
assert.deepEqual(frames("reverse"), {
  orb: orb.toReversed(), contact: contact.toReversed(),
});
JS
sh scripts/test-animator-install-path.sh
sh tests/skill-install.sh "$work"
