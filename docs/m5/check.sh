#!/bin/sh
# Run from checkout root after pnpm install.
set -eu
. ./docs/packed-setup.sh
# Probe from the installed SDK, where an undeclared import would originate.
(cd node_modules/asdtoon && node --input-type=module -e 'import assert from "node:assert/strict"; assert.throws(() => import.meta.resolve("saxes"), {code: "ERR_MODULE_NOT_FOUND"})')
cp node_modules/asdtoon/docs/m5/check.mts .
"$root/node_modules/.bin/tsc" --strict --module NodeNext --target ES2022 --lib ES2022 --types node --outDir compiled check.mts
node compiled/check.mjs
