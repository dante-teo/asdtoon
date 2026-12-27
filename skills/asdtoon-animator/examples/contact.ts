import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import * as sdk from "asdtoon";
import { checkSeeking, contactSheet } from "./runtime.js";
import {
  arms,
  beats,
  canvas,
  cup,
  design,
  end,
  landing,
  release,
  rest,
  span,
} from "./fixtures/contact.js";

const actor = sdk.createCharacter(design);

const layered =
  "deformableLimb" in sdk && typeof sdk.deformableLimb === "function"
    ? sdk.deformableLimb
    : undefined;
for (const options of arms) {
  if (layered) {
    const arm = layered(options);
    actor.parts[options.from] = { z: 1, art: arm.back };
    actor.parts[options.through] = { z: 3, art: arm.front };
  } else {
    actor.parts[options.from] = { z: 3, art: sdk.limb(options) };
  }
}
const table = sdk.transform(rest.x, rest.y);
const restingCup = sdk.placed(table, cup);
actor.attach("cup", {
  anchor: "gripR",
  orientation: "world",
  z: 4,
  art: ({ time }) => (time < release ? cup : ""),
});
actor.parts.resting = {
  z: 4,
  art: ({ time }) => (time >= release ? restingCup : ""),
};
for (const { at, pose, duration } of beats)
  actor.at(at).pose(pose, { duration });
const scene = sdk.createScene(canvas).add(actor);
const times = Array.from(
  { length: end * scene.fps + 1 },
  (_, frame) => frame / scene.fps,
);
checkSeeking(times, (t) => scene.renderSVG(t));
for (const t of times) {
  const {
    state: { points },
    matrices,
  } = actor.inspect(t);
  const matrix = t < release ? matrices.cup : table;
  if (t <= release) {
    assert.deepEqual(sdk.apply(matrix), points.gripR);
    const left = sdk.apply(matrix, { x: -span, y: 0 });
    assert.ok(
      Math.hypot(left.x - points.gripL.x, left.y - points.gripL.y) < 1e-6,
    );
  }
  if (t >= landing) assert.deepEqual(sdk.apply(matrix), rest);
  const svg = scene.renderSVG(t);
  assert.equal(svg.split(cup).length, 2);
  if (t >= release) assert.ok(svg.includes(restingCup));
}
assert.notDeepEqual(actor.evaluate(end).points.gripR, sdk.apply(table));
await mkdir("output", { recursive: true });
await writeFile(
  "output/contact.png",
  contactSheet(
    scene,
    [0, landing / 2, landing, release, (release + end) / 2, end],
    3,
  ),
);
console.log("Cup study:", layered ? "deformableLimb" : "limb fallback");
