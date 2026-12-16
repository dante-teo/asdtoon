import test from "node:test";
import assert from "node:assert/strict";
import { Timeline, createCharacter } from "asdtoon";

test("same-time replacement samples from its predecessor", () => {
  for (const intensity of [undefined, 0.5]) {
    const track = new Timeline();
    track.to(0, { x: 10 }, { duration: 0 });
    track.to(0, { x: 20 }, { duration: 0, intensity });
    assert.equal(track.at(0).x, intensity === undefined ? 20 : 15);
  }
});

test("consumer phase recipe distinguishes starts, repeats across seeks", () => {
  const instance = (seed: number) => (frame: number) =>
    Math.sin(2 * Math.PI * (frame / 60 + (seed % 16) / 16));
  const a = instance(2),
    b = instance(2);
  for (const frame of [0, 15, 60, 7]) assert.equal(a(frame), b(frame));
  assert.ok(Math.abs(a(0) - instance(4)(0)) > 0.25);
});

test("consumer beat cutoff preserves the earlier turn but cancels its delayed successor", () => {
  const compile = (cutoff: number) => {
    const actor = createCharacter({
      bones: {},
      parts: {},
      views: { work: {}, done: {} },
    });
    for (const [offset, view] of [
      [0, "work"],
      [30, "done"],
    ] as const) {
      const frame = 30 + offset;
      if (frame < cutoff) actor.turn(frame / 60, view);
    }
    return actor;
  };
  const interrupted = compile(45),
    complete = compile(Infinity);
  for (const frame of [75, 30, 59, 60, 29]) {
    assert.equal(interrupted.view(frame / 60), frame < 30 ? undefined : "work");
    assert.equal(
      complete.view(frame / 60),
      frame >= 60 ? "done" : interrupted.view(frame / 60),
    );
  }
});

import { channels, kinds } from "../examples/celebrate.js";
import { score, replay } from "../examples/intention-replay.js";

test("version 1 rejects a second switch during entry", () => {
  const log = score();
  const first = log.entries.find((e) => e.kind === "switch")!;
  log.entries = log.entries.filter((e) => e.kind !== "cancel");
  log.entries.push({ ...first, frame: 48, serial: 5 });
  assert.throws(() => replay("robot", log), /only one switch/);
});

test("saved resolved breathing is independent of profile defaults and seed", () => {
  const log = score(7);
  log.resolved = { ...log.resolved, phase: 0.25 };
  const actor = replay("robot", JSON.parse(JSON.stringify(log)));
  for (const [frame, expected] of [[0, 46.25], [30, 46], [60, 45.75]]) {
    assert.ok(Math.abs(actor.evaluate(frame / 60).pose["body.y"] - expected) < 1e-8);
  }
});

for (const kind of kinds)
  test(`interruptible score: ${kind}`, () => {
    const log = score(),
      copy = (): typeof log => JSON.parse(JSON.stringify(log));
    const actor = replay(kind, log),
      shuffled = copy();
    shuffled.entries.reverse();
    const warm = replay(kind, shuffled);
    const rows = (a: typeof actor, frame: number) => [
      ...Object.entries(a.evaluate(frame / 60).pose).map(
        ([subject, value]) => ({ actor: kind, subject, frame, value }),
      ),
      { actor: kind, frame, subject: "view", value: a.view(frame / 60) },
    ];
    const frames = [0, 29, 30, 37.5, 44, 45, 46, 59, 60, 72, 80, 96, 109];
    const expected = new Map(frames.map((f) => [f, rows(actor, f)]));
    for (const [i] of frames.entries()) {
      const f = frames[(i * 5) % frames.length];
      assert.deepEqual(rows(warm, f), expected.get(f));
      assert.deepEqual(rows(replay(kind, copy()), f), expected.get(f));
    }
    const without = (kindToDrop: string) => ({
      ...log,
      entries: log.entries.filter((e) => e.kind !== kindToDrop),
    });
    const full = replay(kind, without("cancel")),
      ref = replay(kind, { ...log, entries: [] });
    for (const f of [59, 60, 96]) {
      assert.equal(actor.view(f / 60), "work");
      assert.equal(full.view(f / 60), f < 60 ? "work" : "focus");
    }
    const swapped = copy();
    for (const e of swapped.entries)
      if (e.kind === "react") e.serial = 7 - e.serial;
    const other = replay(kind, swapped),
      peak = channels[kind](1, 1);
    for (const [k, v] of Object.entries(peak)) {
      const val = (a: typeof actor, f: number) =>
        a.evaluate(f / 60).pose[k] ?? 0;
      const near = (a: number, b: number) =>
        assert.ok(Math.abs(a - b) < 1e-8, `${kind}:${k} ${a} != ${b}`);
      near(val(actor, 45) - val(ref, 45), v / 2);
      near(val(actor, 52.5) - val(ref, 52.5), v / 4);
      near(val(actor, 60), val(ref, 60));
      // Both serial reactions are half released; layer each over its predecessor.
      const firstMix = (val(ref, 80) + v * log.resolved.gestureAmplitude) / 2;
      near(val(actor, 80), (firstMix + v * 0.4) / 2);
      near(val(actor, 84), val(ref, 84));
      // The short accent survives (smooth entry at frame 37.5 has weight 0.15625).
      near(val(actor, 37.5) - val(ref, 37.5), v * (0.15625 + 0.2));
      near(val(actor, 72), v * 0.4);
      near(val(other, 72), v * log.resolved.gestureAmplitude);
      for (const f of [96, 109]) near(val(actor, f), val(ref, f));
      for (const b of [30, 45]) {
        const eps = 0.01,
          bound =
            (Math.abs(v) * 1.5) / 30 +
            (k === "body.y" ? (0.25 * 2 * Math.PI) / 120 : 0);
        const passes = (a: typeof actor) =>
          [-eps, eps].every(
            (d) => Math.abs(val(a, b + d) - val(a, b)) <= bound * eps + 1e-8,
          );
        assert.ok(passes(actor), `${k}@${b}`);
        assert.ok(!passes(replay(kind, log, b)));
      }
    }
    for (const f of [96, 109])
      assert.deepEqual(actor.evaluate(f / 60).pose, ref.evaluate(f / 60).pose);
    assert.notEqual(
      ref.evaluate(96 / 60).pose["body.y"],
      ref.evaluate(109 / 60).pose["body.y"],
    );
    assert.deepEqual(
      actor.inspect(96 / 60).overrides.map((o) => o.layer),
      [1],
    );
  });
