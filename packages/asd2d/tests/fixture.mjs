import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { init } from "asd2d/studio";

export function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "asd2d-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return init(join(dir, "Test.asd2d")).root;
}
