// Run from the isolated build directory. The scored module imports the same SDK.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { createScene } from "asdtoon";

const { makeTake } = await import(pathToFileURL(resolve(process.argv[2])));
const times = [
  -0.375,
  -1 / 240,
  0,
  1 / 240,
  0.125,
  0.3125,
  0.5,
  0.71875,
  0.875,
  1 - 1 / 240,
  1,
  1 + 1 / 240,
  1.25,
];
const results = {};
const check = (name, run) => {
  try {
    run();
    results[name] = true;
  } catch (error) {
    results[name] = String(error.message).slice(0, 220);
  }
};
const render = (svg) =>
  new Resvg(svg, { font: { loadSystemFonts: false } }).render();
const png = (scene, t) => render(scene.renderSVG(t)).asPng();
function equal(a, b) {
  if (typeof a === "number") {
    assert.ok(
      Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-8,
      `${a} vs ${b}`,
    );
  } else if (a && typeof a === "object") {
    assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort());
    for (const k of Object.keys(a)) equal(a[k], b[k]);
  } else assert.equal(a, b);
}
const sample = (take, time) => ({
  actors: take.scene
    .evaluate(time)
    .actors.map(({ pose, points, world }) => ({ pose, points, world })),
  pixels: png(take.scene, time).toString("base64"),
});
const pairs = [1, 1.375].map((cue) => ({
  cue,
  a: makeTake(30, cue, false),
  b: makeTake(30, cue, true),
}));
const { a, b } = pairs[0];
check("contract", () => {
  for (const take of [a, b]) {
    assert.ok(take.scene && take.performer && take.witness);
    for (const actor of [take.performer, take.witness])
      assert.ok(actor.evaluate(0).world.tuft);
  }
});
check("two couriers", () => {
  for (const take of [a, b]) {
    const { width, height } = render(take.scene.renderSVG(0));
    assert.deepEqual([width, height], [192, 112]);
    const heads = [take.performer, take.witness].map(
      (actor) => actor.evaluate(0).points.head,
    );
    assert.ok(
      heads.every((p) => p.x > 0 && p.x < width && p.y > 0 && p.y < height),
    );
    assert.ok(Math.abs(heads[0].x - heads[1].x) > 18);
    assert.equal(take.scene.evaluate(0).actors.length, 2);
    assert.notEqual(take.performer, take.witness);
    // The courier rig paints skin on its face. Sample each face region in the composed frame.
    const im = render(take.scene.renderSVG(0));
    const pixels = im.pixels;
    for (const head of heads) {
      let skin = 0;
      for (
        let y = Math.max(0, Math.round(head.y) - 14);
        y < Math.min(height, head.y + 14);
        y++
      )
        for (
          let x = Math.max(0, Math.round(head.x) - 16);
          x < Math.min(width, head.x + 16);
          x++
        ) {
          const i = 4 * (y * width + x);
          if (
            pixels[i] === 255 &&
            pixels[i + 1] === 188 &&
            pixels[i + 2] === 135
          )
            skin++;
        }
      assert.ok(skin > 4);
    }
  }
});
check("witness", () => {
  for (const { a, b, cue } of pairs) {
    const solo = [a, b].map((take) =>
      createScene({ width: 192, height: 112 }).add(take.witness),
    );
    for (const dt of times) {
      const t = cue + dt;
      equal(a.witness.evaluate(t), b.witness.evaluate(t));
      assert.ok(png(solo[0], t).equals(png(solo[1], t)));
    }
  }
});
check("outside window", () => {
  for (const { a, b, cue } of pairs)
    for (const dt of times.filter((dt) => dt <= 0 || dt >= 1))
      equal(sample(a, cue + dt), sample(b, cue + dt));
});
check("midbeat", () => {
  for (const { a, b, cue } of pairs) {
    const t = cue + 0.5;
    const [p, q] = [a, b].map((take) => take.performer.evaluate(t));
    assert.ok(
      ["gazeX", "gazeY"].some(
        (k) => Math.abs((p.pose[k] ?? 0) - (q.pose[k] ?? 0)) > 0.01,
      ),
    );
    assert.ok(
      ["handR", "handL", "armR", "armL"].some((k) =>
        p.world[k].some((v, i) => Math.abs(v - q.world[k][i]) > 0.05),
      ),
    );
    const [x, y] = [a, b].map((take) => render(take.scene.renderSVG(t)).pixels);
    let changed = 0;
    for (let i = 0; i < x.length; i += 4)
      if (!x.subarray(i, i + 4).equals(y.subarray(i, i + 4))) changed++;
    assert.ok(changed >= 8);
  }
});
check("seeking", () => {
  for (const { a, b, cue } of pairs)
    for (const take of [a, b]) {
      const ref = times.map((dt) => sample(take, cue + dt));
      for (const i of [...times.keys()].reverse().concat(
        times.map((_, i) => (7 * i) % times.length),
        [3, 3],
      ))
        equal(ref[i], sample(take, cue + times[i]));
    }
});
check("fps", () => {
  for (const { a, b, cue } of pairs)
    for (const [changed, take] of [
      [false, a],
      [true, b],
    ]) {
      const fast = makeTake(60, cue, changed);
      for (const dt of times) {
        const t = cue + dt;
        equal(sample(take, { frame: t * 30 }), sample(fast, { frame: t * 60 }));
      }
    }
});
check("retiming", () => {
  for (const k of ["a", "b"])
    for (const dt of times)
      equal(
        sample(pairs[0][k], pairs[0].cue + dt),
        sample(pairs[1][k], pairs[1].cue + dt),
      );
});
writeFileSync("probes.json", JSON.stringify(results, null, 2));
const columns = [-0.25, 0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.875, 1, 1.25];
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${columns.length * 192}" height="224">`;
for (const [row, take] of [a, b].entries())
  for (const [col, dt] of columns.entries())
    svg += `<g transform="translate(${192 * col} ${112 * row})">${take.scene.renderSVG(1 + dt, { width: 192, height: 112 }, "cell" + row + "_" + col + "_")}</g>`;
writeFileSync("sheet.png", render(svg + "</svg>").asPng());
