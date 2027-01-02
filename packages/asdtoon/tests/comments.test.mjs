import assert from "node:assert/strict";
import test from "node:test";
import { commentLines } from "../scripts/check-comments.mjs";

test("script comments and documentation are distinguished from literals", () => {
  const source = [
    "#!/usr/bin/env node",
    'const url = "https://example.org/*path*/";',
    "const pattern = /[/*]https?:\\/\\//;",
    "const text = `// literal ${url /* inside */}`;",
    "/** documentation",
    " */",
    "const n = 1; // inline",
    "// standalone",
  ].join("\n");
  for (const ext of ["ts", "mts", "mjs", "js", "tsx", "cjs"])
    assert.deepEqual(commentLines("example." + ext, source), [4, 5, 7, 8]);
});

test("supporting languages preserve hashes in data", () => {
  assert.deepEqual(
    commentLines(
      "x.sh",
      `#!/bin/sh
echo "$#" '# literal' https://example.org/#anchor # inline
cat <<'EOF'
# data
EOF
# standalone`,
    ),
    [2, 6],
  );
  assert.deepEqual(commentLines("x.yml", 'key: "# literal" # inline'), [1]);
});

test("shell word boundaries and nested command substitutions", () => {
  const source = [
    'echo "$(echo "$(echo ok # nested',
    ')" # outer',
    ')"',
    "echo foo\\ #literal",
    "echo \\#literal # real",
    "echo \"$(cat <<-'END-DATA'",
    "# data",
    "\tEND-DATA",
    ')" # final',
  ].join("\n");
  assert.deepEqual(commentLines("x.sh", source), [1, 2, 5, 9]);
});

test("published examples report Markdown lines", () => {
  const source = [
    "Prose //",
    "```ts",
    "x() // comment",
    "```",
    "```typescript",
    "/** doc */",
    "```",
  ].join("\n");
  for (const path of [
    "docs/example.md",
    "README.md",
    "packages/asdtoon/docs/m2/example.md",
    "packages/asdtoon/README.zh-CN.md",
    "packages/asd2d/README.md",
  ])
    assert.deepEqual(commentLines(path, source), [3, 6]);
});

test("workflow steps distinguish shell from YAML data", () => {
  const source = `jobs:
  check:
    steps:
      - run: |
          echo "# literal"
          echo ok # inline
        env:
          run: |
            # data
      - run: "echo ok # comment"`;
  assert.deepEqual(
    commentLines(".github/workflows/check.yml", source),
    [6, 10],
  );
  assert.deepEqual(commentLines("data.yml", source), []);
});
