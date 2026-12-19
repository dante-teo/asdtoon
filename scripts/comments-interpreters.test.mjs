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
