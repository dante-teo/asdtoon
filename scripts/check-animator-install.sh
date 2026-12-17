#!/bin/sh
# Run from the checkout root with an empty external directory.
set -eu
root=$(pwd -P)
if [ "$#" -ne 1 ]; then
  echo "Usage: sh scripts/check-animator-install.sh EMPTY_EXTERNAL_DIRECTORY" >&2
  exit 2
fi
scratch=$(CDPATH='' cd -- "$1" && pwd -P)
case "$scratch/" in
  "$root/"*) echo "Scratch directory must be outside the checkout" >&2; exit 2 ;;
esac
test -z "$(ls -A "$scratch")"
project=$scratch/project
mkdir "$project" "$scratch/consumer"
cd "$project"
printf '%s\n' '{"private":true}' > package.json
pnpm dlx skills@1.11.0 add "$root" --list --project --no-telemetry > listing.txt
grep -F asdtoon-animator listing.txt
pnpm dlx skills@1.11.0 install "$root" --skill asdtoon-animator --project --agent codex --copy --yes --no-telemetry
skill=.agents/skills/asdtoon-animator
test -d "$skill"
test ! -L "$skill"
for ref in runtime roll; do test -s "$skill/references/$ref.md"; done
test ! -e "$skill/examples/node_modules"
test -z "$(find .agents -type l -print)"
diff -r "$root/skills/asdtoon-animator" "$skill"
cp -R "$skill" "$scratch/consumer/"
skill=$scratch/consumer/asdtoon-animator
ruby "$root/scripts/validate-animator.rb" "$skill"
cd "$skill/examples"
# Operator-approved opt-in for this exact release in the relocated copy only.
if [ "${ASDTOON_VERIFY_032:-0}" = 1 ]; then
  printf "\nminimumReleaseAgeExclude: ['asdtoon@0.3.2']\n" >> pnpm-workspace.yaml
  XDG_CACHE_HOME="$scratch/cache11" corepack pnpm@11.28.13 install --store-dir "$scratch/store11" --frozen-lockfile
else
  pnpm install --frozen-lockfile
fi
pnpm list asdtoon
node --input-type=module -e 'if (!import.meta.resolve("asdtoon").startsWith(new URL("node_modules/", import.meta.url).href)) throw Error("SDK outside consumer")'
pnpm build
pnpm probe
node dist/delivery.js
node dist/frustration.js
node dist/roll.js
for sheet in rig-sheet roll-sheet frustration-baseline frustration-hesitant frustration-compare; do
  cmp "output/$sheet.png" "../assets/$sheet.png"
done
cmp output/delivery-original.png ../assets/delivery-sheet.png

sh "$root/scripts/check-animator-retiming.sh"
