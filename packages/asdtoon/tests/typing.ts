import assert from "node:assert/strict";
import test from "node:test";
import { createScene, frames } from "asdtoon";
import { typingShot } from "../examples/typing.js";

for (const fps of [24, 25, 30, 60]) {
  test(`typing targets match event frames through seeks at ${fps} fps`, () => {
    const { scene, actor } = typingShot({ fps });
    const events = scene.events().events;
    assert.equal(events.length, 12);
    for (let i = events.length - 1; i >= 0; i--) {
      const { name, frame } = events[i];
      assert.equal(frame, Math.round((i * fps) / 4));
      assert.equal(name, i % 2 ? "tapR" : "tapL");
      const hand = actor.evaluate(frames(frame)).points[
        name === "tapL" ? "handL" : "handR"
      ];
      assert.ok(Math.abs(hand.y - 161) < 0.01, `missed tap at frame ${frame}`);
    }
  });
}

test("contact audit reports overridden typing targets", () => {
  const { scene, actor } = typingShot();
  const range = { start: 0, end: 71, maxGap: 0.01 };
  assert.deepEqual(scene.auditContacts(range), []);
  actor
    .at(0.5)
    .reach(
      "armL",
      { x: -300, y: 100 },
      { duration: 0, layer: 2, hold: frames(2) },
    );
  const failures = scene.auditContacts(range);
  assert.deepEqual(
    failures.map(({ actor, chain, end, frame }) => [actor, chain, end, frame]),
    [
      [0, "armL", "handL", 12],
      [0, "armL", "handL", 13],
    ],
  );
  assert.deepEqual(
    scene.auditContacts({ ...range, ignore: (issue) => issue.frame === 12 }),
    failures.slice(1),
  );
  assert.throws(() => scene.auditContacts({ ...range, maxGap: -1 }));
});

test("scene markers round to local frames, preserve ties and return snapshots", () => {
  const scene = createScene({ fps: 24, width: 100, height: 100 })
    .mark("pay", 0.49)
    .mark("start", frames(0))
    .mark("jump", frames(12));
  scene.events().events[0].name = "edited";
  scene.eventsAt(0.49).push("shot only");
  assert.deepEqual(scene.eventsAt(frames(12)), ["pay", "jump"]);
  assert.deepEqual(scene.eventsAt(frames(11)), []);
  assert.deepEqual(scene.events(), {
    fps: 24,
    events: [
      { name: "start", frame: 0 },
      { name: "pay", frame: 12 },
      { name: "jump", frame: 12 },
    ],
  });
  assert.throws(() => scene.mark("", 0));
  assert.throws(() => scene.mark("late", Infinity));
});

test("a mounted mask and its debug overlay follow the same socket and time", () => {
  const { actor } = typingShot();
  actor.attach("phone", {
    anchor: "gripR",
    art: '<rect width="8" height="15"/>',
    occludes: {
      parts: ["palmR"],
      shape: ({ time }) => (time < 1 ? '<rect width="8" height="15"/>' : ""),
    },
  });
  const state = actor.evaluate(0);
  const transform = "matrix(" + actor.inspect(0).matrices.phone.join(" ") + ")";
  assert.ok(actor.drawOccluders(state).includes(transform));
  assert.ok(actor.drawParts(state, ["palmR"]).includes(transform));
  assert.doesNotMatch(actor.drawOccluders(actor.evaluate(1)), /width="8"/);
  assert.equal(actor.drawParts(state, []).length, 0);
});

test("a fading reach suspends a hold without sampling the artwork", () => {
  const { scene, actor } = typingShot();
  actor.parts.display.z = () => {
    throw Error("contact checks should only solve the rig");
  };
  actor.at(0).reach("armL", { x: -300, y: 0 }, { duration: 0, layer: 1 });
  actor.at(0).reach(
    "armL",
    { x: 120, y: 140 },
    {
      duration: frames(2),
      hold: frames(1),
      release: frames(2),
      layer: 2,
    },
  );
  assert.deepEqual(
    actor.contacts(frames(1)).map((g) => g.name),
    ["armR"],
  );
  assert.equal(actor.contacts(frames(2)).length, 2);
  assert.deepEqual(
    scene.auditContacts({ start: 0, end: 5, maxGap: 1 }).map((i) => i.frame),
    [0, 5],
  );
});
