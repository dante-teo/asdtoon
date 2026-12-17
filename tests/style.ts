import assert from "node:assert/strict";
import test from "node:test";
import { frames, linear, seconds, type Options } from "asdtoon";
import {
  breathing,
  styledInstance,
  exampleProfile,
  breathOnly,
} from "../examples/style.js";

function close(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);
}

test("scheduled breath retains phase across cold and shuffled seeks", () => {
  const samples = (seed: number) => {
    const { actor } = styledInstance({ ...exampleProfile, seed });
    return (frame: number) => actor.track.at(frame / 60)["body.y"];
  };
  const a = samples(2),
    b = samples(2),
    c = samples(4);
  const forward = Array.from({ length: 241 }, (_, f) => a(f));
  for (let i = 0; i < forward.length; i++) {
    const f = (i * 37) % forward.length;
    const same = b(f), different = c(f);
    assert.equal(same, forward[f], `seed 2 @ frame ${f}`);
    if (f === 0) assert.notEqual(same, different);
    for (const [seed, value] of [
      [2, same],
      [4, different],
    ])
      close(value, 0.25 * Math.sin(2 * Math.PI * (f / 120 + seed / 16)));
  }
});

test("accent consumes independent defaults; direct tween keeps authored timing", () => {
  for (const options of [
    {},
    { duration: frames(30) },
    { intensity: 0.3 },
    { duration: frames(30), intensity: 0.3 },
    { intensity: 0 },
    { duration: frames(30), intensity: 0 },
  ] as Options[]) {
    const { actor, style } = styledInstance(exampleProfile);
    close(style.duration, 1);
    close(style.gestureAmplitude, 0.875);
    actor.at(1).perform("accent", options);
    actor.track.to(1, { unrelated: 10 }, { duration: 2, ease: linear });
    const d = seconds(options.duration ?? 1, 60),
      peak = options.intensity ?? 0.875;
    const accent = actor.track.active(1).find((clip) => clip.layer === 2);
    assert.equal(accent?.start, 1);
    assert.equal(accent.end, 1 + d);
    for (const u of [-0.1, 0, 0.25, 0.5, 0.75, 1, 1.1]) {
      const t = 1 + u * d;
      close(
        actor.track.at(t)["body.y"] - breathOnly(style, t),
        u > 0 && u < 1 ? peak * Math.sin(Math.PI * u) ** 2 : 0,
      );
    }
    close(actor.track.at(2).unrelated, 5);
    close(actor.track.at(3).unrelated, 10);
  }
});

test("breathing snapshots its style and uses beat-relative time", () => {
  const { actor, style } = styledInstance(exampleProfile, 1);
  assert.equal(Reflect.set(style, "phase", 0), false);
  const input = { ...style };
  const action = breathing(input, 2);
  input.phase = 0;
  actor.track.play(3, action);
  for (const elapsed of [0, 0.25, 1, 0])
    close(actor.track.at(3 + elapsed)["body.y"], breathOnly(style, elapsed));
});

test("non-finite accent intensity is rejected before insertion", () => {
  const { actor } = styledInstance(exampleProfile);
  const before = actor.track.active(1);
  for (const intensity of [Infinity, -Infinity, NaN]) {
    assert.throws(
      () => actor.at(1).perform("accent", { intensity }),
      /finite/i,
    );
    assert.deepEqual(actor.track.active(1), before);
  }
});
