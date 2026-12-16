import assert from "node:assert/strict";
import test from "node:test";
import { createBaseline } from "./fixtures.mjs";
import { sample } from "./samples.mjs";

test("measure rendered contact independently of the gaze target", () => {
  const b = createBaseline();
  b.scenes[2] = b.scene(
    b.human,
    b.round,
    ({ time }) =>
      `<circle cx="${b.target(time).x}" cy="${time === 0.5 ? 174 : 154}" r="4"/>`,
  );
  const rows = sample(b, 30).filter((r) => r.fixture === "interaction");
  const read = (subject) => rows.find((r) => r.subject === subject).value;
  assert.deepEqual(read("center"), { x: 175, y: 174 });
  const hand = read("point:handL");
  assert.equal(read("handL:error"), Math.hypot(hand.x - 175, hand.y - 174));
});

test("named orb measurements survive reversed draw order", () => {
  const b = createBaseline();
  const before = sample(b, 60);
  b.scenes[0] = b.scene(b.twin, b.round);
  assert.deepEqual(sample(b, 60), before);
});

test("root rotation is sampled in degrees", () => {
  const b = createBaseline();
  b.cat.at(0).pose({ angle: 90 }, { duration: 0 });
  const row = sample(b, 30).find(
    (r) => r.actor === "cat" && r.subject === "channel:angle",
  );
  assert.equal(row.units, "degrees");
  assert.equal(row.value, 90);
});
