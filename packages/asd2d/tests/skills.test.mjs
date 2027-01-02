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
  cpSync(fileURLToPath(new URL("../dist/", import.meta.url)), dist, {
    recursive: true,
  });
  cpSync(
    fileURLToPath(new URL("../package.json", import.meta.url)),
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
  const index = read();
  const { topics, workflows } = json();
  assert.ok(workflows.some((row) => row.topic === "delivery"));
  const ids = topics.map((row) => row.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const { topic } of workflows) assert.ok(ids.includes(topic));
  const lessons = json(...ids);
  assert.deepEqual(
    lessons.map((g) => g.id),
    ids,
  );
  for (const lesson of lessons) {
    const { id, summary, content } = lesson;
    assert.deepEqual(Object.keys(lesson), ["id", "summary", "content"]);
    assert.ok(index.includes("asd2d skills " + id));
    assert.ok(summary && content.length > 100);
  }
  assert.match(
    read("scenes", "shots"),
    /export default scene[\s\S]*export default shot/,
  );
  assert.deepEqual(
    json("asd2d", "asdtoon-animator").map((g) => g.id),
    ["studio", "animator"],
  );
  assert.deepEqual(json("shots", "shots"), [json("shots"), json("shots")]);
  assert.match(json("studio").content, /ASD2D studio/);
  assert.match(json("animator").content, /Wave with an open palm/);
  assert.ok(
    json("--search", "Grip SOCKET").results.some(
      (hit) => hit.section === "skills attachments",
    ),
  );
  assert.match(read("--search", "createScene"), /createScene: .*SceneOptions/);
  assert.match(read("--search", "retargetMotion"), /function retargetMotion/);
  assert.equal(read("--search", "xyznotfound").trim(), "No matches");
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
