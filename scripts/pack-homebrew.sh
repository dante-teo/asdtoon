#!/bin/sh
set -eu
archives=$(cd "$1" && pwd -P)
version=$2
test "$(uname -sm)" = "Darwin arm64"
work=$(mktemp -d "${TMPDIR:-/tmp}/asd2d-brew-XXXXXX")
trap 'rm -rf "$work"' EXIT
cd "$work"
mkdir asd2d
tar -xzf "$archives/asd2d-$version.tgz" -C asd2d --strip-components=1
cp "$archives/asdtoon-$version.tgz" sdk.tgz
cd asd2d
printf '%s\n' 'nodeLinker: hoisted' 'overrides:' '  asdtoon: file:../sdk.tgz' > pnpm-workspace.yaml
pnpm install --prod --ignore-scripts
node --input-type=module - "$version" <<'JS'
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
for (const file of ["package.json","node_modules/asdtoon/package.json"])
  assert.equal(JSON.parse(readFileSync(file)).version,process.argv[2])
JS
cd ..
file="asd2d-$version-macos-arm64.tar.gz"
export COPYFILE_DISABLE=1
tar -czf "$archives/$file" asd2d/dist asd2d/node_modules/* asd2d/examples asd2d/skills asd2d/web asd2d/package.json asd2d/LICENSE asd2d/README.md
mkdir test
cd test
tar -xzf "$archives/$file"
node asd2d/dist/cli.js render asd2d/examples/Signal.asd2d --frames 1:2 --out frames
node asd2d/dist/cli.js verify frames/*/manifest.json
cd "$archives"
shasum -a 256 "$file" > SHA256SUMS
