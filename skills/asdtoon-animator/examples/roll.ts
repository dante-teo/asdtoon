import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { apply, createScene, type State, type Point } from "asdtoon";
import { courier } from "./rig.js";
import {
  checkSeeking,
  contactSheet,
  finite,
  pixel,
  raster,
} from "./runtime.js";

// Each drawing has one handle passing through local (0,0).
const broom =
  '<path d="M8 0H-45" stroke="#77452e" stroke-width="4"/><path d="M-40 -4L-58 -9V9L-40 4Z" fill="#dcaa37"/><path d="M-45 -5V5" stroke="#77452e" stroke-width="3"/>';
const pan =
  '<path d="M-4 0H12" stroke="#184768" stroke-width="5"/><path d="M10 -5Q16 -12 26 -12V12Q16 12 10 5Z" fill="#376dc0"/><path d="M24 -10V10" stroke="#92caff"/>';
function setup(fps: number, slip = 0, socketSlip = 0) {
  const a = courier(fps, socketSlip);
  a.attach("broom", {
    art: broom,
    anchor: "gripL",
    orientation: "local",
    offset: { x: slip },
    z: -3,
  });
  a.attach("pan", { art: pan, anchor: "gripR", orientation: "local", z: 1.5 });
  // The far arm folds across the coat. Layer ownership never changes;
  // the depth crossings come from projected overlap, not a timed z swap.
  const keys = [
    // seconds, body centre, rotation, far arm, folded legs
    [0, 90, 106, 0, 0, 0],
    [0.45, 90, 106, 0, 0, 0],
    [0.8, 87, 111, -7, -22, 52],
    [1.05, 112, 72, 80, -55, 80],
    [1.32, 149, 70, 180, -90, 95],
    [1.56, 183, 52, 275, -35, 75],
    [1.7, 196, 58, 326, -18, 65],
    [1.86, 209, 108, 354, -10, 45],
    [2.02, 214, 111, 368, -5, 55],
    [2.45, 216, 106, 360, 0, 0],
  ];
  keys.forEach(([t, x, y, r, arm, k], i) => {
    const start = keys[i - 1]?.[0] ?? 0;
    a.at(start).pose(
      {
        "body.x": x,
        "body.y": y,
        "body.angle": r,
        "armL.angle": arm,
        "handL.angle": -arm + (t === 0.8 ? 12 : 0),
        "legL.angle": k,
        "legR.angle": -k,
        "head.angle": k * 0.12,
        gazeX: 0.8,
        open: k / 160,
      },
      { duration: t - start },
    );
  });
  const scene = createScene({
    width: 278,
    height: 150,
    fps,
    background: "#f3ecdf",
  }).add(() => '<path d="M0 136H278" stroke="#b5a995" stroke-width="2"/>', a);
  return { a, scene };
}
const dist = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);
// Each visible fist is a circle centered at (0,0) in its hand bone frame.
function gripError(propGrip: Point, state: State, hand: "handL" | "handR") {
  return dist(propGrip, apply(state.world[hand], { x: 0, y: 0 }));
}
const maxima = { broom: 0, pan: 0 };
// Measure opaque artwork in local coordinates, including stroke widths.
function bounds(art: string, width: number, height: number) {
  const image = raster(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><g transform="translate(80 80)">${art}</g></svg>`,
  );
  const xs: number[] = [],
    ys: number[] = [],
    pixels = image.pixels;
  for (let y = 0; y < 160; y++)
    for (let x = 0; x < 160; x++) {
      if (pixels[4 * (160 * y + x) + 3]) {
        xs.push(x - 80);
        ys.push(y - 80);
      }
    }
  const l = Math.min(...xs),
    r = Math.max(...xs) + 1;
  const t = Math.min(...ys),
    b = Math.max(...ys) + 1;
  assert.equal(r - l, width);
  assert.equal(b - t, height);
  return [
    { x: l, y: t },
    { x: r, y: t },
    { x: l, y: b },
    { x: r, y: b },
  ];
}
const specs = [
  ["broom", "gripL", "handL", bounds(broom, 66, 18)],
  ["pan", "gripR", "handR", bounds(pan, 30, 24)],
] as const;
for (const fps of [30, 60]) {
  const { a, scene } = setup(fps);
  const times = [
    ...new Set([
      ...Array.from({ length: 2.5 * fps + 1 }, (_, i) => i / fps),
      ...[0.8, 1.05, 1.32, 1.56, 1.7, 1.86, 2.02].flatMap((t) => [
        t - 0.25 / fps,
        t,
        t + 0.25 / fps,
      ]),
    ]),
  ].sort((a, b) => a - b);
  checkSeeking(times, (t) => {
    const { state, matrices, order } = a.inspect(t);
    finite(state);
    for (const [name, owner, hand, corners] of specs) {
      assert.equal(a.parts[name]?.attachment?.anchor, owner);
      assert.equal(order.filter((n) => n === name).length, 1);
      const m = matrices[name];
      assert(m.every(Number.isFinite));
      const error = gripError(apply(m), state, hand);
      maxima[name] = Math.max(error, maxima[name]);
      assert(error < 1e-6);
      const world = corners.map((p) => apply(m, p));
      assert(
        Math.abs(dist(world[0], world[1]) - dist(corners[0], corners[1])) <
          1e-6,
      );
      assert(
        Math.abs(dist(world[0], world[2]) - dist(corners[0], corners[2])) <
          1e-6,
      );
      assert(
        world.every((p) => p.y < 135),
        `${name} floor at ${t}`,
      );
    }
    return [order, matrices, scene.renderSVG(t)];
  });
}
// Locate the actual coat/far-grip raster crossings rather than assuming
// the fold key is where the last exposed pixel disappears.
const crossing = setup(60);
function covered(t: number) {
  const p = crossing.a.inspect(t).state.points.gripL;
  const color = pixel(
    raster(crossing.scene.renderSVG(t)),
    Math.round(p.x),
    Math.round(p.y),
  );
  return color.slice(0, 3).join(",") === "73,153,154";
}
let changes = 0;
for (let i = 1, prev = covered(0); i <= 150; i++) {
  const next = covered(i / 60);
  if (prev !== next) {
    let lo = (i - 1) / 60,
      hi = i / 60;
    for (let j = 0; j < 4; j++) {
      const mid = (lo + hi) / 2;
      if (covered(mid) === prev) lo = mid;
      else hi = mid;
    }
    const times = [lo, hi];
    checkSeeking(times, (t) => [crossing.a.inspect(t).matrices, covered(t)]);
    assert.notEqual(covered(lo), covered(hi));
    changes++;
  }
  prev = next;
}
assert(changes >= 2);
function diagnose(slip: number) {
  const { a, scene } = setup(30, slip),
    t = 1.32;
  const { state, order, matrices: m } = a.inspect(t),
    image = raster(scene.renderSVG(t));
  assert(order.indexOf("broom") < order.indexOf("coat"));
  assert(
    order.indexOf("coat") < order.indexOf("pan") &&
      order.indexOf("pan") < order.indexOf("fistR"),
  );
  const rgb = (p: Point) =>
    pixel(image, Math.round(p.x), Math.round(p.y)).slice(0, 3);
  assert.deepEqual(rgb(state.points.gripL), [73, 153, 154]); // coat covers hand
  assert.deepEqual(rgb(apply(m.broom, { x: -52, y: 0 })), [220, 170, 55]);
  assert.deepEqual(rgb(apply(m.pan, { x: 19, y: 0 })), [55, 109, 192]);
  assert.deepEqual(rgb(apply(m.pan)), [255, 188, 135]);
  return gripError(apply(m.broom), state, "handL");
}
assert(diagnose(0) < 1e-6);
assert(Math.abs(diagnose(-9) - 9) < 1e-6);
const misplaced = setup(30, 0, 12).a.inspect(1.32);
assert(
  Math.abs(
    gripError(apply(misplaced.matrices.pan), misplaced.state, "handR") - 12,
  ) < 1e-6,
);
const { scene } = setup(30);
mkdirSync("output", { recursive: true });
writeFileSync(
  "output/roll-sheet.png",
  contactSheet(scene, [0, 0.8, 1.05, 1.32, 1.56, 1.7, 1.86, 2.02, 2.45], 3),
);
console.log("Maximum grip deviation (scene pixels):", maxima);
