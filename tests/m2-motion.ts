import assert from "node:assert/strict";
import { test } from "node:test";
import { createCharacter, frames } from "asdtoon";
import { comparePosition } from "../docs/m2/motion.js";

const hub = () => createCharacter({ bones: { hub: {} } }, { fps: 60 });
const record = (
  frames: number[],
  code: string,
  observed: number,
  threshold: number,
) => ({
  actor: "lead",
  frames,
  subject: "hub",
  units: "scene units",
  threshold,
  code,
  observed,
});

test("only a declared hub position cut explains the jump", () => {
  const actor = hub();
  actor.at(frames(30)).pose({ x: 80 }, { duration: 0 });
  const policy = {
    subject: "hub",
    steps: [{ frames: [29, 30] as const, maximum: 10 }],
  };
  const cut = {
    actor: "lead",
    frame: 30,
    subject: "hub",
    channel: "position" as const,
  };
  for (const cuts of [
    [],
    [{ ...cut, frame: 29 }],
    [{ ...cut, subject: "tip" }],
    [{ ...cut, actor: "other" }],
    [cut],
  ]) {
    const expected = [
      record(
        [29, 30],
        cuts[0] === cut ? "intentional_cut" : "motion_jump",
        80,
        10,
      ),
    ];
    for (const order of [
      [29, 30],
      [30, 29],
    ]) {
      order.forEach((f) => actor.inspect(frames(f)));
      assert.equal(
        JSON.stringify(comparePosition("lead", actor, { ...policy, cuts })),
        JSON.stringify(expected),
      );
    }
  }
  const pair: [number, number] = [29, 30];
  const findings = comparePosition("lead", actor, {
    subject: "hub",
    steps: [{ frames: pair, maximum: 10 }],
  });
  pair[0]++;
  pair[1]++;
  assert.deepEqual(findings, [record([29, 30], "motion_jump", 80, 10)]);
});

test("authored endpoint and displayed seam have independent limits", () => {
  for (const x of [12, 60, 0]) {
    const actor = hub();
    actor.at(0).pose({ x }, { duration: 1, ease: (t) => t });
    if (x === 60) actor.at(1).pose({ x: 0 }, { duration: 0 });
    const report = () =>
      comparePosition("lead", actor, {
        subject: "hub",
        loop: {
          start: 0,
          endExclusive: 60,
          endpointTolerance: 0.01,
          maximumStep: 1,
        },
      });
    if (x === 60) {
      const at = (f: number) => actor.evaluate(frames(f)).points.hub.x;
      // Seek directly to the reset before inspection can prepare the timeline.
      const coldEndpoint = at(60);
      assert.equal(coldEndpoint, at(0));
      assert.equal(at(59) - at(0), 59);
    }
    [0, 59, 60].forEach((f) => actor.inspect(frames(f)));
    const findings = report();
    const forward = JSON.stringify(findings);
    [60, 59, 0].forEach((f) => actor.inspect(frames(f)));
    assert.equal(JSON.stringify(report()), forward);
    // Normalize only the assertion, not the consumer measurement.
    assert.deepEqual(
      findings.map((f) =>
        "observed" in f && f.observed !== undefined
          ? { ...f, observed: Number(f.observed.toFixed(10)) }
          : f,
      ),
      x === 0
        ? []
        : x === 60
          ? [record([59, 0], "loop_boundary", 59, 1)]
          : [
              record([0, 60], "loop_endpoint", 12, 0.01),
              record([59, 0], "loop_boundary", 11.8, 1),
            ],
    );
  }
});

test("a missing endpoint socket does not suppress the displayed seam", () => {
  const actor = createCharacter(
    {
      bones: { hub: {} },
      views: {
        side: { sockets: { tip: { bone: "hub" } } },
        front: {},
      },
    },
    { fps: 60 },
  );
  actor
    .at(0)
    .turnTo("side")
    .pose({ x: 60 }, { duration: 1, ease: (t) => t });
  actor.at(frames(60)).turnTo("front");
  assert.deepEqual(
    comparePosition("lead", actor, {
      subject: "tip",
      loop: {
        start: 0,
        endExclusive: 60,
        endpointTolerance: 0.01,
        maximumStep: 1,
      },
    }),
    [
      { actor: "lead", frame: 60, subject: "tip", code: "missing_subject" },
      { ...record([59, 0], "loop_boundary", 59, 1), subject: "tip" },
    ],
  );
});
