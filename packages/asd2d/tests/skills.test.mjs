import test from "node:test";
import assert from "node:assert/strict";
import { skills } from "../dist/skills.js";

test("bundled topics, aliases, workflows and search", () => {
  const read = (...ids) => skills(ids, undefined, false);
  const json = (...ids) => skills(ids, undefined, true);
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
  assert.match(json("studio").content, /ASD2D studio/);
  assert.match(json("animator").content, /Wave with an open palm/);
  assert.ok(
    skills([], "Grip SOCKET", true).results.some(
      (hit) => hit.section === "skills attachments",
    ),
  );
  assert.match(skills([], "createScene", false), /createScene: .*SceneOptions/);
  assert.match(skills([], "retargetMotion", false), /function retargetMotion/);
  assert.equal(skills([], "xyznotfound", false).trim(), "No matches");
  assert.throws(() => read("shots", "unknown"), /Unknown topic/);
  assert.throws(() => skills(["shots"], "frame", true), /asd2d skills/);
  assert.throws(() => skills([], " ", true), /asd2d skills/);
});
