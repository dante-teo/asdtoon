import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import { live } from "asd2d/studio";
import { fixture } from "../fixture.mjs";

test("CLI reserves stdout for JSON and stderr for progress", (t) => {
  const root = fixture(t);
  const run = (...args) =>
    spawnSync(process.execPath, ["dist/cli.js", ...args, "--json"], {
      encoding: "utf8",
    });
  const result = run(
    "render",
    root,
    "--shot",
    "hello",
    "--frame",
    "12",
    "--progress",
  );
  assert.equal(JSON.parse(result.stdout).start, 12);
  assert.equal(JSON.parse(result.stderr).frame, 12);
  const invalid = run("render", root, "--frame", "0");
  assert.equal(invalid.status, 1);
  assert.match(JSON.parse(invalid.stderr).error, /integer/);
});
test("live scrubbing serves exact pixels and recovers from invalid edits", async (t) => {
  const root = fixture(t);
  const { server, url } = await live(root, "hello");
  t.after(() => server.close());
  const get = (path) => fetch(url + path);
  const state = async () => (await get("/state")).json();
  const frame = async () =>
    Buffer.from(await (await get("/frame/12")).arrayBuffer());
  const original = await frame();
  assert.deepEqual(await frame(), original);
  assert.equal((await get("/frame/49")).status, 400);
  const file = join(root, "shots/hello/move.ts");
  const source = readFileSync(file, "utf8");
  async function edit(text) {
    const { revision } = await state();
    writeFileSync(file, text);
    for (let i = 0; i < 80; i++) {
      await wait(50);
      const next = await state();
      if (next.revision > revision) return next.error;
    }
    throw Error("watcher timed out");
  }
  assert.ok(await edit("export default ("));
  assert.equal(await edit(source.replace("#eb6140", "blue")), "");
  assert.notDeepEqual(await frame(), original);
});
