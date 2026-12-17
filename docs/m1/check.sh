#!/bin/sh
# Run from checkout root after pnpm install.
set -eu
. ./docs/packed-setup.sh
mkdir -p examples docs/m1
cp node_modules/asdtoon/examples/orb.ts examples/
cp node_modules/asdtoon/docs/m1/*.mts docs/m1/
node --input-type=module -e 'import assert from "node:assert/strict"; assert.throws(() => import.meta.resolve("saxes"), {code: "ERR_MODULE_NOT_FOUND"})'
"$root/node_modules/.bin/tsc" --strict --module NodeNext --target ES2022 --types node --outDir compiled examples/orb.ts docs/m1/*.mts
node compiled/docs/m1/check.mjs
