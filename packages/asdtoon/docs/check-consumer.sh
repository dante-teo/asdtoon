#!/bin/sh
set -eu
. ./docs/packed-setup.sh
cp "$root/examples/consumer.ts" .
"$root/../../node_modules/.bin/tsc" --module NodeNext --target ES2022 --strict consumer.ts
node consumer.js
