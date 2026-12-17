# Sourced by the packed checks from the checkout root (set -eu).
# Required arguments: existing external scratch parent, previously packed archive.
[ "$#" -eq 2 ] || { echo "Usage: $0 external-scratch-parent existing-archive" >&2; exit 1; }
root=$(pwd -P)
parent=$(cd "$1" && pwd -P)
case "$parent/" in "$root/"*) echo 'Consumer must be outside checkout' >&2; exit 1;; esac
work=$(mktemp -d "$parent/asdtoon-consumer-XXXXXX")
trap 'rm -rf "$work"' EXIT
trap 'exit 1' HUP INT TERM
version=$(node -p 'require("./package.json").version')
cp "$2" "$work/package.tgz"
cd "$work"
printf '{"private":true,"type":"module"}\n' > package.json
# Install only the local archive, without discovering ancestor workspaces or
# consulting a prewarmed registry metadata cache.
npm install --workspaces=false --prefix "$work" --cache "$work/cache" --offline --ignore-scripts --no-audit --no-fund ./package.tgz
# Use the frozen checkout compiler; copy its consumer type environment rather
# than linking it (realpath resolution could expose checkout dependencies).
mkdir -p node_modules/@types
cp -RL "$root/node_modules/@types/node" node_modules/@types/node
undici=$(node -p 'require("node:path").dirname(require.resolve("undici-types/package.json", {paths: [require("node:fs").realpathSync(process.argv[1])]}))' "$root/node_modules/@types/node")
cp -RL "$undici" node_modules/undici-types
test "$(node -p 'require("./node_modules/asdtoon/package.json").version')" = "$version"
