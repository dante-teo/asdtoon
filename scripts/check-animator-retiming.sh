#!/bin/sh
# Run only in the disposable installed examples copy, after the baseline render.
set -eu
cp frustration.ts frustration.ts.saved
cp fixtures/delivery.ts fixtures/delivery.ts.saved
trap 'mv frustration.ts.saved frustration.ts; mv fixtures/delivery.ts.saved fixtures/delivery.ts' EXIT
cp output/frustration-onset.png output/onset-before.png
cp output/delivery-longer.png output/take-before.png
sed 's/rethink: 3\.32/rethink: 3.37/' frustration.ts.saved > frustration.ts
sed 's/duration: 1\.75/duration: 2/' fixtures/delivery.ts.saved > fixtures/delivery.ts
pnpm build
node dist/frustration.js
node dist/delivery.js
cmp output/frustration-baseline.png ../assets/frustration-baseline.png
cmp output/delivery-original.png ../assets/delivery-sheet.png
changed() {
  test -s "$1" && test -s "$2" || return 1
  if cmp -s "$1" "$2"; then
    echo "Retiming did not change $2" >&2
    return 1
  else
    test "$?" -eq 1
  fi
}
changed output/onset-before.png output/frustration-onset.png
changed output/take-before.png output/delivery-longer.png
