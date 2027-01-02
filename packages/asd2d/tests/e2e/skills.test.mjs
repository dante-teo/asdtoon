import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("offline skills list, compose and search bundled lessons without installing", (t) => {
  const root = mkdtempSync(join(tmpdir(), "asd2d-guides-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const cwd = join(root, "empty");
  mkdirSync(cwd);
  const dist = join(root, "dist");
  cpSync(fileURLToPath(new URL("../../dist/", import.meta.url)), dist, {
    recursive: true,
  });
  cpSync(
    fileURLToPath(new URL("../../package.json", import.meta.url)),
    join(root, "package.json"),
  );
  const cli = join(dist, "cli.js");
  const run = (...args) =>
    spawnSync(process.execPath, [cli, ...args], {
      cwd,
      encoding: "utf8",
      env: { HOME: cwd, PATH: "" },
    });
  const doctor = run("doctor", "--json");
  assert.equal(doctor.status, 1);
  assert.equal(doctor.stdout, "");
  assert.match(JSON.parse(doctor.stderr).error, /ERR_MODULE_NOT_FOUND/);
  const invoke = (...args) => run("skills", ...args);
  function read(...args) {
    const r = invoke(...args);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stderr, "");
    return r.stdout;
  }
  const json = (...args) => JSON.parse(read(...args, "--json"));
  assert.match(read(), /asd2d skills shots/);
  assert.deepEqual(json("shots", "shots"), [json("shots"), json("shots")]);
  assert.ok(json("--search", "Grip SOCKET").results.length);
  for (const args of [
    ["install"],
    ["shots", "unknown"],
    ["--all"],
    ["--search", " "],
    ["shots", "--search", "frame"],
  ]) {
    const r = invoke(...args, "--json");
    assert.equal(r.status, 1);
    assert.equal(r.stdout, "");
    assert.match(JSON.parse(r.stderr).error, /asd2d skills/);
  }
  assert.deepEqual(readdirSync(cwd), []);
});
