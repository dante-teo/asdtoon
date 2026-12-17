import assert from "node:assert/strict";
import { frames } from "asdtoon";
import test from "node:test";
import { secondary, designs, damp } from "../examples/secondary.js";
for (const design of ["tail", "needle"] as const)
  for (const recipe of ["phase", "analytical"] as const)
    test(`${design}: ${recipe}`, () => {
      const ps = designs[design],
        make = (fps: number) => secondary(design, recipe, ps, fps);
      const times = [0, 0.984375, 1, 1.3125, 1.484375, 1.5, 1.75, 2.484375, 2.5, 5, 8];
      const record = (f: ReturnType<typeof make>, t: number) => [
        f.at(t),
        f.scene.renderSVG(t),
      ] as const;
      const base = make(24),
        expected = times.map((t) => record(base, t));
      for (const fps of [24, 60]) {
        const f = make(fps);
        for (const i of [4, 7, 0, 2, 5, 10, 1, 9, 3, 8, 6])
          for (const instance of [f, make(fps)])
            assert.deepEqual(
              [instance.at(times[i]), instance.scene.renderSVG(frames(times[i] * fps))],
              expected[i], `${design}/${recipe} @ ${times[i]}s (${fps} fps)`,
            );
      }
      assert.deepEqual(
        expected.map(([state]) => state.score.contact),
        [
          "A",
          "A",
          "lifted",
          "lifted",
          "lifted",
          "B",
          "B",
          "B",
          "complete",
          "complete",
          "complete",
        ],
      );
      for (const [time, prior, current] of [
        [1, "A", "lifted"], [1.5, "lifted", "B"], [2.5, "B", "complete"],
      ] as const) {
        assert.equal(base.at(time - 1e-6).score.contact, prior, `${design}/${recipe} before ${time}s`);
        assert.equal(base.at(time + 1e-6).score.contact, current, `${design}/${recipe} after ${time}s`);
      }
      const settling = [expected[times.indexOf(5)][0], base.at(5.25), base.at(6), expected[times.indexOf(8)][0]];
      ps.forEach((p, i) => {
        const get = (t: number) => base.at(t).channels[i],
          b = 1.5 + p.delay,
          e = 1e-6;
        const before = get(b - e),
          at = get(b),
          after = get(b + e);
        const continuous = (a: typeof at, b: typeof at) =>
          Math.abs(a.angle - b.angle) < 1000 * e;
        assert.ok(continuous(before, at) && continuous(at, after));
        assert.ok(Math.abs(at.angle) > 1 && Math.abs(at.velocity) > 1);
        if (recipe === "analytical") {
          const endpoint = damp(0.5, { angle: 0, velocity: 0 }, p.gain, p);
          assert.deepEqual(at, endpoint);
          assert.ok(
            Math.abs((after.angle - at.angle) / e - endpoint.velocity) < 0.02,
          );
          const nearVelocity = (v: number) => Math.abs(v - endpoint.velocity) < 0.03;
          assert.ok(nearVelocity(before.velocity) && nearVelocity(after.velocity));
          const velocityReset = damp(e, { ...endpoint, velocity: 0 }, -p.gain, p);
          assert.ok(!nearVelocity(velocityReset.velocity));
          const reset = damp(0, { angle: 0, velocity: 0 }, -p.gain, p);
          assert.ok(!continuous(before, reset));
        }
        if (recipe === "phase") {
          const onset = 1 + p.delay;
          for (const t of [1, onset - e, onset])
            assert.deepEqual(get(t), { angle: 0, velocity: 0 });
          const t = onset + p.duration / 4;
          const sample = get(t);
          assert.ok(Math.abs(sample.angle - p.gain * 5 / 32) < 1e-10);
          assert.ok(Math.abs(sample.velocity - p.gain * 9 / (8 * p.duration)) < 1e-10);
          assert.notEqual(sample.angle, secondary(design, "analytical").at(t).channels[i].angle);
        }
        // Stationary hold: within .01 degree and .05 degree/s after 5 seconds.
        for (const state of settling) {
          const sample = state.channels[i];
          assert.ok(Math.abs(sample.angle + p.gain) < 0.01);
          assert.ok(Math.abs(sample.velocity) < 0.05);
        }
        const tuned = secondary(
          design,
          recipe,
          ps.map((q, j) => (j === i ? { ...q, gain: q.gain * 2 } : q)),
        ).at(b);
        tuned.channels.forEach((v, j) =>
          j === i
            ? assert.notEqual(v.angle, at.angle)
            : assert.deepEqual(v, base.at(b).channels[j]),
        );
      });
    });

for (const recipe of ["phase", "analytical"] as const)
  test(`${recipe}: returned rest states are independent`, () => {
    const f = secondary("tail", recipe);
    const expected = f.at(1.25);
    for (const t of [0, 1]) {
      const { channels } = f.at(t);
      channels[0].angle = channels[0].velocity = 42;
      assert.deepEqual(channels[1], { angle: 0, velocity: 0 });
      for (const fixture of [f, secondary("tail", recipe)]) {
        assert.deepEqual(fixture.at(t).channels[0], { angle: 0, velocity: 0 });
        assert.deepEqual(fixture.at(1.25), expected);
      }
    }
  });

test("invalid secondary configuration fails at construction", () => {
  assert.throws(() => secondary("needle", "phase", []), /1 channels/);
  assert.throws(() => secondary("tail", "phase", designs.needle), /3 channels/);
  for (const [recipe, field, value] of [
    ["phase", "duration", 0], ["analytical", "frequency", 0],
    ["analytical", "decay", -1], ["phase", "delay", -1], ["phase", "gain", Infinity],
  ] as const)
    assert.throws(() => secondary("needle", recipe, [{ ...designs.needle[0], [field]: value }]), new RegExp(field));
});
