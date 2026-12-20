import assert from "node:assert/strict";
import test from "node:test";
import { inspectFrame, sample, review } from "../examples/contact.js";

test("hold failures and intentional release across seeks and rates", () => {
  for (const fps of [20, 60]) {
    const frames = Array.from({ length: 3 * fps + 1 }, (_, i) => i);
    const failures = frames.filter(
      (f) => Object.keys(inspectFrame(f, fps, true)).length,
    );
    assert.deepEqual(
      failures,
      frames.filter(
        (f) =>
          (f >= 0.8 * fps && f < fps && 30 * (fps - f) > fps) ||
          (f > 2 * fps && f < 2.2 * fps && 30 * (f - 2 * fps) > fps) ||
          [24, 30, 35].some(
            (start) => f >= (start * fps) / 20 && f < ((start + 2) * fps) / 20,
          ) ||
          f === (37 * fps) / 20,
      ),
    );
    assert.deepEqual(inspectFrame((24 * fps) / 20, fps, true), { gap: 10 });
    assert.deepEqual(inspectFrame((30 * fps) / 20, fps, true), { drift: 6 });
    assert.equal(inspectFrame((35 * fps) / 20, fps, true).turn, 90);
    assert.deepEqual(inspectFrame(0.9 * fps, fps, true), { rest: 3 });
    assert.deepEqual(inspectFrame(2.1 * fps, fps, true), { rest: 3 });
    assert.deepEqual(inspectFrame(2 * fps, fps, true), {});
    const snapshots = frames.map((f) => inspectFrame(f, fps, true));
    for (const f of frames.reverse()) {
      assert.deepEqual(inspectFrame(f, fps, true), snapshots[f]);
      assert.deepEqual(inspectFrame(f, fps, false), {});
    }
    assert.deepEqual(sample(2.5, true), sample(2.5, false));
    assert.equal(sample(2.5, false).tip.y, 22);
    assert.equal(sample(3, false).handle.x, 110);
    const strip = review([2 * fps, fps], fps, false);
    assert.match(strip, /<svg/);
    assert.deepEqual(strip.match(/matrix\([^)]+\)/g), [
      "matrix(1 0 0 1 110 30)",
      "matrix(1 0 0 1 102 30)",
      "matrix(1 0 0 1 70 30)",
      "matrix(1 0 0 1 62 30)",
    ]);
  }
});
