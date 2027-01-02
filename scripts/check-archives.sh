#!/bin/sh
set -eu
archives=$(cd "$1" && pwd -P)
version=$(node -p "require('./packages/asdtoon/package.json').version")
studio=$(node -p "require('./packages/asd2d/package.json').version")
work=$(mktemp -d "${TMPDIR:-/tmp}/asd2d-install-XXXXXX")
trap 'rm -rf "$work"' EXIT
(cd packages/asdtoon && sh docs/check-packed-release.sh "$work" "$archives/asdtoon-$version.tgz")
cd "$work"
cp "$archives/asdtoon-$version.tgz" sdk.tgz
cp "$archives/asd2d-$studio.tgz" studio.tgz
if tar -tf studio.tgz | grep -E "\.(cache|renders)/"; then exit 1; fi
tar -xOf studio.tgz package/package.json | node --input-type=module -e '
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
assert.equal(JSON.parse(readFileSync(0)).dependencies.asdtoon,process.argv[1])' "$version"
printf '%s\n' '{"private":true,"type":"module","dependencies":{"asd2d":"file:studio.tgz"}}' > package.json
printf '%s\n' 'overrides:' '  asdtoon: file:./sdk.tgz' 'allowBuilds:' '  esbuild: false' > pnpm-workspace.yaml
pnpm install --ignore-scripts
pnpm exec asd2d init Test.asd2d
pnpm exec asd2d render Test.asd2d --frames 1:2
pnpm exec asd2d verify Test.renders/*/manifest.json
pnpm exec asd2d skills --search scene
