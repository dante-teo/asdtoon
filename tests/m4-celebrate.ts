import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createScene } from "asdtoon";
import {
  kinds,
  instance,
  quietOrb,
  breath,
  choreography,
  contactSheet,
} from "../examples/celebrate.js";
import { breathing, exampleProfile, resolveStyle } from "../examples/style.js";
const referenceBreath = () => breathing(resolveStyle(exampleProfile), 4);
const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
const options = { duration: 0.6, intensity: 0.8 };
for (const kind of kinds)
  test(`${kind}: delayed intention against live reference`, () => {
    const a = instance(kind, { reactionDelay: 0.2 }),
      ref = instance(kind);
    for (const actor of [a, ref]) actor.track.play(0, breath());
    a.at(1).perform("celebrate", options);
    const scene = createScene({ width: 80, height: 80 }).add(a);
    for (const [t, p] of [
      [1.2, 0],
      [1.5, 1],
      [1.8, 0],
    ]) {
      const actual = a.inspect(t).matrices,
        base = ref.inspect(t).matrices;
      near(actual.body[5] - base.body[5], kind === "orb" ? -16 * p : 0);
      if (kind === "cat")
        for (const [part, degrees] of Object.entries({
          earL: -12,
          earR: 12,
          tail: 24,
        })) {
          const angle = ([x, y]: number[]) =>
            (Math.atan2(y, x) * 180) / Math.PI;
          near(angle(actual[part]) - angle(base[part]), degrees * p);
        }
      if (kind === "robot") {
        assert.deepEqual(actual, base);
        near(
          Number(/fill="gold" opacity="([^"]+)"/.exec(scene.renderSVG(t))![1]),
          0.8 * p,
        );
      }
    }
  });
test("sequence adds two accents over uninterrupted breathing", () => {
  const a = choreography("orb"),
    ref = instance("orb");
  ref.track.play(0, referenceBreath());
  const y = (actor: typeof a, t: number) => actor.inspect(t).matrices.body[5];
  for (const [t, dy] of [
    [1.3, -16],
    [1.7, 0],
    [2, -8],
    [2.3, 0],
  ])
    near(y(a, t) - y(ref, t), dy);
  assert.notEqual(y(a, 2.3), y(a, 1.8));
});
test("wrapped map remains local", () => {
  const normal = instance("orb", { reactionDelay: 0.2 }),
    quiet = quietOrb(0.2),
    later = instance("orb", { reactionDelay: 0.2 });
  assert.equal(
    normal.design.performance.actions,
    quiet.design.performance.actions,
  );
  for (const a of [normal, quiet, later]) a.at(1).perform("celebrate", options);
  near(normal.inspect(1.5).matrices.body[5], 46 - 16);
  near(later.inspect(1.5).matrices.body[5], 46 - 16);
  near(quiet.inspect(1.5).matrices.body[5], 46 - 8);
});
test("customizing an orb pivot leaves other actors unchanged", () => {
  const orb = instance("orb"),
    others = kinds.map((k) => instance(k));
  const before = others.map((a) => a.inspect(0).matrices);
  orb.design.bones.body.pivot = { x: 5, y: 2 };
  near(orb.inspect(0).matrices.body[5], 44);
  assert.deepEqual(
    others.map((a) => a.inspect(0).matrices),
    before,
  );
});
test("invalid intensity does not schedule a reaction", () => {
  const a = instance("orb"), before = a.inspect(1.3);
  for (const intensity of [NaN, Infinity, -Infinity]) {
    assert.throws(
      () => a.at(1).perform("celebrate", { ...options, intensity }),
      /finite/,
    );
    assert.deepEqual(a.inspect(1.3), before, `intensity ${intensity}`);
  }
});
test("sheet is current and laid out by design then phase", () => {
  const sheet = contactSheet();
  assert.equal(
    sheet,
    readFileSync(new URL("../docs/m4/celebrate.svg", import.meta.url), "utf8"),
  );
  for (const kind of kinds) {
    const actor = instance(kind);
    actor.track.play(0, referenceBreath());
    actor.at(1).perform("celebrate", options);
    const scene = createScene({ width: 80, height: 80 }).add(actor);
    for (const [phase, t] of Object.entries({
      start: 1,
      peak: 1.3,
      end: 1.6,
    })) {
      const cell = sheet
        .split(`data-cell="${kind}-${phase}"`)[1]
        .split("\n")[0];
      assert.ok(cell.includes(scene.renderSVG(t)), `${kind}-${phase}`);
    }
  }
  assert.deepEqual(
    [
      ...sheet.matchAll(
        /data-cell="([^"]+)" transform="translate\((\d+) (\d+)\)"/g,
      ),
    ].map((m) => m.slice(1)),
    ["orb", "cat", "robot"].flatMap((k, i) =>
      ["start", "peak", "end"].map((p, j) => [
        `${k}-${p}`,
        String(j * 80),
        String(i * 80),
      ]),
    ),
  );
});
