#!/bin/sh
# Run from checkout root after pnpm install.
set -eu
work=$(mktemp -d /tmp/asdtoon-m5-XXXXXX)
trap 'rm -rf "$work"' EXIT
pnpm pack --pack-destination "$work" >/dev/null
tsc_version=$(node -p 'require("typescript/package.json").version')
node_types=$(node -p 'require("@types/node/package.json").version')
cd "$work"
printf '{"private":true,"type":"module"}\n' > package.json
pnpm add --offline --ignore-scripts ./*.tgz "typescript@$tsc_version" "@types/node@$node_types"
# Probe from the installed SDK, where an undeclared import would originate.
(cd node_modules/asdtoon && node --input-type=module -e 'import assert from "node:assert/strict"; assert.throws(() => import.meta.resolve("saxes"), {code: "ERR_MODULE_NOT_FOUND"})')
cp node_modules/asdtoon/docs/m5/check.mts .
./node_modules/.bin/tsc --strict --module NodeNext --target ES2022 --lib ES2022 --types node --outDir compiled check.mts
node compiled/check.mjs
