import assert from "node:assert/strict";
import test from "node:test";
import { apply, local, type Matrix, origin, type Point } from "asdtoon";
import { handoff } from "../examples/handoff.js";
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const frame = [origin, { x: 1, y: 0 }, { x: 0, y: 1 }];
function renderedKey(svg: string): Matrix {
  assert.equal(svg.match(/data-key="1"/g)?.length, 1);
  const match = svg.match(
    /<g transform="matrix\(([^)]+)\)"><path data-key="1"/,
  );
  assert.ok(match);
  const values = match[1].split(/\s+/).map(Number);
  assert.equal(values.length, 6);
  return values as Matrix;
}
test("inspection grip does not alias either scene's setup", () => {
  const a = handoff(), b = handoff();
  const snapshots = (h: typeof a) =>
    [2, 3, 3.1].map((t) => h.scene.renderSVG(t));
  const before = snapshots(a);
  a.second.x += 10;
  assert.deepEqual(snapshots(a), before);
  assert.deepEqual(snapshots(b), before);
  assert.deepEqual(b.second, { x: 12, y: 2 });
});
test("both sides agree on the affine frame and both grip sockets", () => {
  const h = handoff(), P = h.outgoing(3), Q = h.incoming(3);
  for (const point of frame) {
    assert.ok(distance(apply(P, point), apply(Q, point)) <= 1e-6);
  }
  assert.ok(distance(apply(Q), h.A(3).points.grip) < 0.01);
  assert.ok(distance(apply(Q, h.second), h.B(3).points.grip) < 0.01);
  for (const t of [1, 2, 2.99]) {
    assert.ok(
      Math.abs(
        distance(apply(h.outgoing(t), h.second), h.B(t).points.grip) -
          6 * (3 - t),
      ) < 1e-6,
    );
  }
});
test("one key at each seek, independent of traversal and released actor", () => {
  const times = [0, 2.99, 3, 3.01, 3.1, 4];
  const record = (h: ReturnType<typeof handoff>, t: number) => {
    const svg = h.scene.renderSVG(t), sample = h.sample(t);
    assert.equal(sample.owner, t < 3 ? "A" : "B");
    const key = renderedKey(svg);
    for (const p of frame) {
      assert.ok(distance(apply(key, p), apply(sample.matrix, p)) <= 1e-6);
    }
    return { ...sample, svg };
  };
  const sequential = handoff(),
    expected = times.map((t) => record(sequential, t));
  for (const order of [[5, 4, 3, 2, 1, 0], [2, 0, 5, 1, 4, 3]]) {
    const h = handoff();
    for (const i of order) {
      assert.deepEqual(record(h, times[i]), expected[i]);
    }
  }
  times.forEach((t, i) => assert.deepEqual(record(handoff(), t), expected[i], `cold @ ${t}s`));
  const carried = (h: typeof sequential) => {
    const key = renderedKey(h.scene.renderSVG(3.1));
    const boundary = h.B(3).world.hand, moved = h.B(3.1).world.hand, outgoing = h.outgoing(3);
    for (const p of frame) {
      // Express each outgoing point in B's boundary hand frame, then move it with B.
      const inHand = local(boundary, apply(outgoing, p));
      assert.ok(
        distance(apply(key, p), apply(moved, inHand)) <= 1e-6,
      );
    }
    return key;
  };
  const m = carried(sequential);
  assert.deepEqual(carried(handoff({ retreat: -50 })), m);
  assert.ok(distance(apply(carried(handoff({ departure: 25 }))), apply(m)) > 1);
});
test("singular takeover fails at construction", () => {
  assert.throws(
    () => handoff({ incomingScale: 0 }),
    /Singular incoming grip basis/,
  );
});
