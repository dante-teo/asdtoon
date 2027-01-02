#!/bin/sh
set -eu
archive=$(cd "$(dirname "$1")" && pwd -P)/$(basename "$1")
work=$(mktemp -d "${TMPDIR:-/tmp}/asd2d-brew-test-XXXXXX")
trap 'rm -rf "$work"' EXIT
cd "$work"
tar -xzf "$archive"
node asd2d/dist/cli.js render asd2d/examples/Signal.asd2d --frames 1:2 --out frames
node asd2d/dist/cli.js verify frames/*/manifest.json
