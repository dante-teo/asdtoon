import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import test from "node:test";
import { commentLines } from "./check-comments.mjs";

test("Python and Ruby comments", () => {
  assert.deepEqual(
    commentLines(
      "x.py",
      `#!/usr/bin/env python3
"""documentation"""
print("#") # inline`,
    ),
    [3, 2],
  );
  assert.deepEqual(
    commentLines(
      "x.rb",
      `puts /#/ # inline
=begin
text
=end`,
    ),
    [1, 2],
  );
});

test("repository scan includes workflows, root scripts and package files", (t) => {
  const root = mkdtempSync(join(tmpdir(), "comment-scan-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet"], { cwd: root });
  const files = {
    ".github/workflows/check.yml":
      "jobs:\n  verify:\n    steps:\n      - run: 'echo ok # comment'",
    "scripts/test.mjs": "// comment",
    "packages/asd2d/src/cli.ts": "// comment",
    "packages/asdtoon/docs/actions.md": "```ts\nx() // comment\n```",
  };
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  }
  const scan = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("./check-comments.mjs", import.meta.url))],
    { cwd: root, encoding: "utf8" },
  );
  assert.equal(scan.status, 1);
  for (const name of Object.keys(files))
    assert.ok(scan.stderr.includes(name + ":"), scan.stderr);
});
