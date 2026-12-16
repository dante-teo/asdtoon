import { bind, project, sampleFrames } from "../docs/m5/binding.js";
import { Element, mount, walk } from "../docs/m5/host.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  apply,
  transform,
  type Matrix,
  createCharacter,
  createScene,
  frames,
  linear,
} from "asdtoon";

test("headless binding probe: shared samples, local times and fragment references", () => {
  const actor = createCharacter({
    bones: {
      hub: { x: 20, angle: 90 },
      leaf: { parent: "hub", x: 5, pivot: { x: 2, y: 1 } },
    },
    parts: {
      leaf: {
        bone: "leaf",
        art: ({ pose }) =>
          `<circle r="3"${pose.glow === undefined ? "" : ` opacity="${pose.glow}"`}/>`,
      },
    },
  });
  actor.track.to(0, { "leaf.x": 13 }, { duration: 1, ease: linear });
  actor.track.procedural(0.25, () => ({ glow: 0.5 }), { duration: 0.25 });
  const scene = createScene({ width: 40, height: 40, fps: 4 }).add(actor);
  const samples = sampleFrames(scene, 5);
  samples.forEach((s, i) => {
    const state = scene.evaluate(frames(i)).actors[0];
    assert.deepEqual(s.world, state.world.leaf);
    assert.equal(s.glow, state.pose.glow);
    assert.ok(
      Object.isFrozen(s.world) &&
        Object.isFrozen(s) &&
        Object.isFrozen(samples),
    );
    assert.ok(
      scene
        .renderSVG(frames(i))
        .includes(
          `<g transform="matrix(${s.world.join(" ")})"><circle r="3"${s.glow === undefined ? "" : ` opacity="${s.glow}"`}/>`,
        ),
    );
  });
  const doc = new Element("svg", {});
  function instance(name: string, p: Matrix, opacity?: string) {
    const copy = mount(doc, name, `matrix(${p.join(" ")})`);
    if (opacity !== undefined) copy.targets.spark.set("opacity", opacity);
    return { ...copy, ...bind(copy.targets, p, samples) };
  }
  const a = instance("a", transform(12, 20, 30)),
    b = instance("b", [1e-7, 0, 0, 1e-7, 50, 8], "0.25");
  function parse(text: string) {
    return text.slice(7, -1).split(" ").map(Number) as Matrix;
  }
  function check(parent: Matrix, placement: Matrix, world: Matrix) {
    for (const pt of [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ]) {
      const got = apply(parent, apply(placement, pt)),
        want = apply(world, pt);
      assert.ok(Math.hypot(got.x - want.x, got.y - want.y) <= 1e-6);
    }
  }
  const snapshot = (root: Element) =>
    walk(root).map((n) => ({ ...n.attrs, writes: n.writes }));
  for (const [view, other, order] of [
    [a, b, [0, 1, 2, 3, 4, 2, 0, 3, 1]],
    [b, a, [4, 3, 2, 1, 0, 2, 4, 1, 3]],
  ] as const) {
    const before = snapshot(other.root);
    for (const i of order) {
      view.seek(i);
      const attrs = snapshot(view.root);
      view.seek(i);
      assert.deepEqual(snapshot(view.root), attrs);
      const parent = parse(view.parent.attrs.transform),
        world = [...samples[i].world] as Matrix;
      check(parent, parse(view.targets.carrier.attrs.transform), world);
      assert.throws(() => check(parent, world, world));
      assert.equal(
        view.targets.spark.attrs.opacity,
        i === 1 || i === 2 ? "0.5" : view === b ? "0.25" : undefined,
      );
      assert.deepEqual(view.snapshot(), view.after);
      view.verifyOwnership();
      assert.deepEqual(snapshot(other.root), before);
    }
  }
  // Negative control: ignore the actual parent CTM. Equal write counts cannot
  // establish correct placement when the parent is applied a second time.
  const parent = transform(12, 20, 30);
  const good = instance("good", parent);
  const bad = mount(doc, "bad", good.parent.attrs.transform);
  const wrong = bind(bad.targets, transform(), samples);
  good.seek(2);
  wrong.seek(2);
  for (const key of ["carrier", "spark"] as const)
    assert.equal(bad.targets[key].writes, good.targets[key].writes);
  assert.throws(() =>
    check(
      parse(bad.parent.attrs.transform),
      parse(bad.targets.carrier.attrs.transform),
      [...samples[2].world],
    ),
  );
  assert.throws(() => bind({}, transform(), samples), /carrier/);
  assert.throws(() => project({ time: 0.75, actors: [] }), /world.leaf.*0.75/);
  const target = new Element("g", { transform: "scale(2)" });
  const single = bind({ carrier: target }, transform(), samples);
  single.seek(1);
  const before = snapshot(target);
  assert.throws(() => single.apply({ ...samples[1], glow: NaN }), /glow/);
  assert.throws(
    () => single.apply({ ...samples[1], world: [0, 0, 0, 0, Infinity, 0] }),
    /world.leaf/,
  );
  assert.deepEqual(snapshot(target), before);
  single.restore();
  assert.deepEqual(target.attrs, { transform: "scale(2)" });
  a.restore();
  assert.equal(a.targets.spark.attrs.opacity, undefined);
  assert.equal(a.targets.carrier.attrs.transform, undefined);
});
