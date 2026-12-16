import { test } from "node:test";
import assert from "node:assert/strict";
import { createCharacter, createScene, frames } from "asdtoon";
import { checkGeometry } from "../docs/m2/geometry.js";

const fixture = (scale: number, hub: number, x: number) =>
  createCharacter(
    {
      initial: { scale },
      bones: { hub: { scale: hub } },
      sockets: { tip: { bone: "hub", point: { x, y: 0 } } },
      parts: { marker: { bone: "tip", art: '<circle r="1"/>' } },
    },
    { fps: 60 },
  );

test("finite geometry gates measurements and rendering independently of seek order", () => {
  const bone = fixture(1e200, 1e200, 0),
    socket = fixture(1, 1e200, 1e200),
    normal = fixture(1, 1, 4);
  assert.throws(() => bone.inspect(frames(0)), /Invalid transform for hub/);
  const { state, matrices } = socket.inspect(frames(0));
  assert.ok(state.world.hub.every(Number.isFinite));
  assert.equal(state.points.tip.x, Infinity);
  assert.equal(matrices.marker[4], Infinity);
  const query = (frame: number) => {
    const skip = () => assert.fail("invalid sample reached output");
    const result = [
      ...checkGeometry("one", bone, frame, skip),
      ...checkGeometry("two", socket, frame, skip),
    ];
    assert.deepEqual(result, [
      {
        actor: "one",
        frame,
        kind: "bone",
        subject: "hub",
        subjectOwner: "unknown",
        component: "matrix",
        code: "invalid_transform",
      },
      {
        actor: "two",
        frame,
        kind: "socket",
        subject: "tip",
        subjectOwner: "actor",
        component: "x",
        code: "invalid_point",
      },
      {
        actor: "two",
        frame,
        kind: "part",
        subject: "marker",
        subjectOwner: "actor",
        component: "e",
        code: "invalid_transform",
      },
    ]);
    assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
    let visited = false;
    assert.deepEqual(
      checkGeometry("normal", normal, frame, (sample) => {
        assert.equal(sample.state.points.tip.x, 4);
        visited = true;
      }),
      [],
    );
    assert.ok(visited);
    return result;
  };
  assert.deepEqual([0, 1].map(query), [1, 0].map(query).reverse());
});

test("propagated transform errors retain request context without assigning ownership", () => {
  const watcher = createCharacter({ bones: { head: {} } });
  watcher.at(0).lookAt(fixture(1e200, 1e200, 0), { duration: 0 });
  assert.deepEqual(checkGeometry("watcher", watcher, 3), [
    {
      actor: "watcher",
      frame: 3,
      kind: "bone",
      subject: "hub",
      subjectOwner: "unknown",
      component: "matrix",
      code: "invalid_transform",
    },
  ]);
});

test("render the checked instant when scene and actor frame rates differ", () => {
  const actor = fixture(1, 1, 1e200);
  actor.at(2).pose({ "hub.scale": 1e200 }, { duration: 0 });
  const scene = createScene({ width: 10, height: 10, fps: 30 }).add(actor);
  assert.match(scene.renderSVG(frames(60)), /Infinity/);
  let svg = "";
  assert.deepEqual(
    checkGeometry("actor", actor, 60, (sample) => {
      svg = scene.renderSVG(sample.state.time);
    }),
    [],
  );
  assert.match(svg, /circle/);
  assert.doesNotMatch(svg, /Infinity|NaN/);
});
