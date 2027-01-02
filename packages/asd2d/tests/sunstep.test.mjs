import test from "node:test";
import assert from "node:assert/strict";
import { loadProject, prepare } from "asd2d/studio";
import { Resvg } from "@resvg/resvg-js";

test("Sunstep turns, close-ups and kick render identically after seeking", async () => {
  const shot = await prepare(
    loadProject("examples/Sunstep.asd2d"),
    "freestyle",
    25,
  );
  const frames = [1, 97, 136, 188, 380, 440];
  const samples = frames.map((frame) => shot.sample(frame));
  for (let i = frames.length - 1; i >= 0; i--) {
    const svg = shot.sample(frames[i]);
    assert.ok(svg === samples[i]);
    assert.ok(!/NaN|Infinity/.test(svg));
    const image = new Resvg(svg, { font: { loadSystemFonts: false } }).render();
    assert.deepEqual([image.width, image.height], [270, 480]);
  }
});
