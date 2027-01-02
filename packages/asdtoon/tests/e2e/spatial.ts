import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import assert from "node:assert/strict";
import test from "node:test";
import { sheet } from "../../examples/spatial-sheet.js";

test("spatial sheet CLI prints the sampled sheet", async () => {
  const { stdout } = await runExample("spatial-sheet");
  assert.equal(stdout, sheet() + "\n");
});

function runExample(name: string) {
  const root = new URL("../../", import.meta.url);
  return promisify(execFile)(
    process.execPath,
    [
      "--import",
      import.meta.resolve("tsx"),
      fileURLToPath(new URL(`examples/${name}.ts`, root)),
    ],
    { cwd: root, encoding: "utf8", timeout: 60_000, killSignal: "SIGKILL" },
  );
}

test("failed sheet invocation identifies the command and loader error", async () => {
  await assert.rejects(runExample("nonexistent-sheet"), (err: Error) => {
    assert.match(
      err.message,
      /Command failed: .*--import .*nonexistent-sheet\.ts/,
    );
    assert.match(err.message, /ERR_MODULE_NOT_FOUND/);
    return true;
  });
});
