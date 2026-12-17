#!/bin/sh
# Run from the checkout root; leave the disposable consumer under ignored output/.
set -eu
root=$PWD
mkdir -p output
cd "$(mktemp -d "$root/output/skill-check.XXXXXX")"
export DISABLE_TELEMETRY=1
pnpm dlx skills@1.11.0 add "$root" --list | grep -F asdtoon-animator
pnpm dlx skills@1.11.0 install "$root" --project --agent codex --skill asdtoon-animator --copy -y
cd .agents/skills/asdtoon-animator
test ! -L "$PWD"
test -z "$(find . -type l -print)"
ruby -EUTF-8 -ryaml -e 'doc = File.read("SKILL.md"); meta = YAML.safe_load(doc.match(/\A---\n(.+?)\n---\n/m)[1]); abort unless meta["name"] == File.basename(Dir.pwd) && meta.fetch("description").size.between?(1,1024)'
for ref in runtime roll; do test -s "references/$ref.md"; done
cd examples
test ! -e node_modules
pnpm install --frozen-lockfile
node --input-type=module -e 'if (!import.meta.resolve("asdtoon").startsWith(new URL("./node_modules/", import.meta.url).href)) process.exit(1)'
pnpm build
pnpm probe
node dist/roll.js
for sheet in rig roll; do cmp "output/$sheet-sheet.png" "../assets/$sheet-sheet.png"; done
