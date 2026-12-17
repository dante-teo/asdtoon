#!/bin/sh
# Check one release archive, including isolation from enclosing workspaces.
set -eu
[ "$#" -eq 2 ] || exit 1
archive=$2
scratch=$(mktemp -d "$1/asdtoon-workspace-XXXXXX")
trap 'rm -rf "$scratch"' EXIT
trap 'exit 1' HUP INT TERM
printf 'packages: ["*"]\n' > "$scratch/pnpm-workspace.yaml"
assert_clean() {
  test "$(ls -A "$scratch")" = pnpm-workspace.yaml
  test "$(cat "$scratch/pnpm-workspace.yaml")" = 'packages: ["*"]'
}
for check in docs/check-consumer.sh docs/m1/check.sh docs/m5/check.sh; do
  sh "$check" "$scratch" "$archive"
  assert_clean
done
if sh docs/check-consumer.sh "$scratch" "$scratch/missing.tgz" || sh docs/check-consumer.sh "$scratch"; then
  echo 'Consumer accepted missing archive' >&2
  exit 1
fi
assert_clean
test -f "$archive"
