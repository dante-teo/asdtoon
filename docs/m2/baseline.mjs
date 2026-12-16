import assert from "node:assert/strict";
import { createBaseline, checkBaseline } from "./fixtures.mjs";
import { sample } from "./samples.mjs";

const baseline = createBaseline();
checkBaseline(baseline);
const sequence = Array.from({ length: 61 }, (_, i) => i);
const records = sequence.flatMap((i) => sample(baseline, i));
function index(rows) {
  const map = new Map(
    rows.map((r) => [
      JSON.stringify([r.fixture, r.actor, r.subject, r.frame]),
      r,
    ]),
  );
  assert.equal(map.size, rows.length);
  return map;
}
const reference = index(records);
assert.deepEqual(
  index(sequence.flatMap((i) => sample(baseline, (17 * i) % 61))),
  reference,
);
for (const [frame, x] of [
  [15, 172.5],
  [45, 177.5],
  [60, 180],
]) {
  const read = (actor, subject) =>
    reference.get(JSON.stringify(["interaction", actor, subject, frame])).value;
  const center = { x, y: 154 };
  assert.deepEqual(read("prop", "center"), center);
  for (const actor of ["human", "round"])
    assert.deepEqual(read(actor, "gaze:0"), center);
  assert.ok(read("human", "handL:error") < 1);
}
const json = JSON.stringify(records);
assert.deepEqual(JSON.parse(json), records);
console.log(json);
