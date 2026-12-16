import assert from "node:assert/strict";
import { apply, createCharacter, createScene } from "asdtoon";
import * as direct from "./direct.mjs";
import * as recipe from "./recipe.mjs";
const broken = createCharacter({ bones: { orb: {} } });
broken.at(0).lookAt({ x: 100, y: 30 }, { duration: 0 });
assert.throws(() => broken.evaluate(1), /Unknown gaze bone head/);
const scene = () => createScene({ width: 120, height: 80 });
const eye = (x: number, ry: number, lid: number, y = 3) =>
  `<ellipse fill="black" cx="${x}" cy="${y}" rx="3" ry="${ry}"/><path stroke="black" opacity="${lid}" d="M1 3h6"/>`;
for (const { actor, twin } of [direct, recipe]) {
  const solo = scene().add(actor), other = scene().add(twin);
  const rest = solo.renderSVG(0);
  assert.ok(
    rest.includes(
      '<g transform="matrix(1 0 0 1 36 27)"><g fill="plum"><circle cx="4" cy="3" r="14"/>',
    ),
  );
  assert.ok(rest.includes(eye(4, 4, 0)));
  for (
    const [t, x, height, lid] of [[2.1, 7, 4, 0], [1.45, 7, 0, 1], [0, 4, 4, 0]]
  ) {
    assert.ok(solo.renderSVG(t).includes(eye(x, height, lid)));
    assert.equal(other.renderSVG(t), rest);
  }
  assert.ok(solo.renderSVG(3).includes(eye(4, 4, 0, 0)));
  assert.ok(other.renderSVG(3).includes(eye(4, 4, 0)));
  const rim = actor.evaluate(3).points.rim;
  assert.deepEqual(rim, { x: 40, y: 44 });
  assert.deepEqual(apply(actor.inspect(3).matrices.face, { x: 18, y: 3 }), rim);
}
// Replace the solved gaze briefly without editing the drawing or target.
recipe.actor.at(2.2).override({ gazeX: -1 }, {
  duration: 0,
  hold: 0.1,
  release: 0,
});
const edited = scene().add(recipe.actor);
assert.ok(edited.renderSVG(2.25).includes(eye(1, 4, 0)));
assert.ok(edited.renderSVG(2.4).includes(eye(7, 4, 0)));
