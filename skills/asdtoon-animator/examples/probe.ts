import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { createScene, frames } from "asdtoon";
import { courier } from "./rig.js";
import {
  checkSeeking,
  contactSheet,
  finite,
  pixel,
  raster,
  sample,
} from "./runtime.js";

const times = [0, 0.125, 0.25, 0.5, 0.75, 1];
function setup(fps: number) {
  const a = courier(fps),
    scene = createScene({
      width: 128,
      height: 104,
      fps,
      background: "#ece5d9",
    }).add(a);
  a.at(0).pose(
    { gazeX: 1, open: 1, pointR: 1, "armR.angle": -62, "tuft.angle": -8 },
    { duration: 1 },
  );
  return { a, scene };
}
const { a, scene } = setup(30);
const sixty = setup(60);
for (const t of times) {
  const s = a.evaluate(t);
  finite(s);
  for (const side of ["L", "R"])
    assert.deepEqual(s.points["grip" + side], s.points["hand" + side]);
  for (const fps of [30, 60]) {
    const other = fps === 30 ? a : sixty.a;
    assert.deepEqual(other.evaluate(frames(t * fps)), s);
    assert.deepEqual(
      sample(frames(t * fps), fps, (u) => other.evaluate(u)),
      s,
    );
  }
}
checkSeeking(times, (t) => [a.evaluate(t), scene.renderSVG(t)]);
// The sampler receives only time, never the traversal index as a fake fps.
checkSeeking(times, (t, fps = 30) => t * fps);
// A reused object must not let a later mutation rewrite the reference pose.
const reused = { pose: { calls: 0 } };
assert.throws(() => checkSeeking(times, () => {
  reused.pose.calls++;
  return reused;
}), assert.AssertionError);
const pose = a.evaluate(0);
assert.throws(() => finite({
  ...pose,
  points: { ...pose.points, gripL: { x: Infinity, y: 0 } },
  world: { ...pose.world, "point:gripL": [1, 0, 0, 1, 0, 0] },
}), /point:gripL/);
const first = raster(scene.renderSVG(0)),
  last = raster(scene.renderSVG(1));
for (const [x, y] of [
  [56, 37],
  [64, 51],
  [89, 67],
])
  assert.notDeepEqual(pixel(first, x, y), pixel(last, x, y));
// Isolate each edit: the pixel change must come from that channel alone.
for (const [channel, x, y] of [
  ["gazeX", 56, 37],
  ["open", 64, 51],
  ["pointR", 96, 65],
] as const) {
  const b = courier(),
    solo = createScene(scene.options).add(b);
  b.at(0).pose({ [channel]: 1 }, { duration: 1 });
  assert.notDeepEqual(
    pixel(raster(solo.renderSVG(0)), x, y),
    pixel(raster(solo.renderSVG(1)), x, y),
    channel,
  );
}
mkdirSync("output", { recursive: true });
writeFileSync("output/pose.png", last.asPng());
writeFileSync("output/rig-sheet.png", contactSheet(scene, times, 3));
console.log(
  "PASS: grip centres, finite geometry, seek order, seconds/subframes, pupil/lip/fist pixels",
);
