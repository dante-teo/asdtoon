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
npm install --workspaces=false --prefix "$work" --cache "$work/cache" --offline --ignore-scripts --no-audit --no-fund ./package.tgz
mkdir -p node_modules/@types
cp -RL "$root/../../node_modules/@types/node" node_modules/@types/node
undici=$(node -p 'require("node:path").dirname(require.resolve("undici-types/package.json", {paths: [require("node:fs").realpathSync(process.argv[1])]}))' "$root/../../node_modules/@types/node")
cp -RL "$undici" node_modules/undici-types
test "$(node -p 'require("./node_modules/asdtoon/package.json").version')" = "$version"
