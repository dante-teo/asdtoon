import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { createScene, frames } from "asdtoon";
import { courier } from "./rig.js";
import { checkSeeking, contactSheet, finite, raster } from "./runtime.js";

// Example direction, in seconds. Poses below start at their cue (not end there).
const beat = {
  freeze: 0.68,
  recoil: 0.94,
  lean: 1.25,
  strike: 1.49,
  contact: 1.6,
  doubt: 1.8,
  hold: 2.16,
  second: 2.96,
  rethink: 3.32,
  settle: 3.86,
};
const span = {
  exhale: 0.18,
  freeze: 0.05,
  recoil: 0.28,
  lean: 0.22,
  admission: 0.13,
  eruption: 0.15,
  settle: 0.32,
  fade: 0.18,
};
const exhaleStart = 0.28;
function stage(revised: boolean, fps: number) {
  const quiet = courier(fps),
    pip = courier(fps);
  quiet.at(0).pose({ "body.x": 39, gazeX: 1 }, { duration: 0 });
  quiet.at(0.08).pose({ gazeX: -1 }, { duration: 0.12 });
  quiet.at(0.17).pose({ "head.angle": -13 }, { duration: 0.21 });
  quiet
    .at(exhaleStart)
    .pose({ open: 0.55, round: 1, "body.y": 67 }, { duration: span.exhale });
  quiet.at(exhaleStart + span.exhale).pose({ open: 0 }, { duration: 0.19 });
  pip.at(0).pose({ "body.x": 112, gazeX: 1 }, { duration: 0 });
  pip.at(beat.freeze).pose({ gazeY: 0.8 }, { duration: span.freeze });
  pip
    .at(beat.recoil)
    .pose(
      { "body.angle": -16, "armR.angle": -78, open: 0.65 },
      { duration: span.recoil },
    );
  pip
    .at(beat.lean)
    .pose({ "body.angle": 12, "armR.angle": -96 }, { duration: span.lean });
  pip
    .at(beat.strike)
    .pose(
      { "armR.angle": 0, open: 1 },
      { duration: beat.contact - beat.strike },
    );
  // Interrupt the follow-through during entry, fade just its contribution.
  pip
    .at(beat.contact + 0.02)
    .override({ "tuft.angle": 32 }, { duration: 0.25 });
  pip.at(beat.doubt).releaseOverride("tuft.angle", span.fade);
  pip.at(beat.doubt).pose(
    {
      "body.angle": -3,
      "head.angle": 15,
      "armR.angle": -46,
      gazeY: -0.8,
      gazeX: -0.5,
      round: 1,
      open: 0.45,
    },
    { duration: span.admission },
  );
  pip.at(beat.hold - 0.12).pose({ open: 0 }, { duration: 0.12 });
  if (revised)
    pip
      .at(beat.second)
      .pose({ "armR.angle": -57, gazeX: 0 }, { duration: 0.12 });
  pip.at(revised ? beat.rethink : beat.second).pose(
    {
      "head.angle": -9,
      "body.angle": 16,
      "armR.angle": -96,
      "armL.angle": 47,
      gazeX: 1,
      gazeY: 0,
      open: 1,
      round: 0,
    },
    { duration: span.eruption },
  );
  pip
    .at(beat.settle)
    .pose(
      { "armR.angle": -36, "armL.angle": 0, "body.angle": 2, open: 0.15 },
      { duration: span.settle },
    );
  const scene = createScene({
    width: 180,
    height: 104,
    background: "#efe8d8",
    fps,
  }).add(
    quiet,
    pip,
    '<path d="M132 77h48v5h-48zM138 82h5v22h-5z" fill="#805443"/>',
  );
  return { scene, quiet, pip };
}
const times = Array.from({ length: 129 }, (_, i) => i / 30).concat([
  0.125,
  beat.contact,
  beat.hold,
  beat.second,
]);
const base = stage(false, 30),
  edit = stage(true, 30);
for (const [revised, v] of [
  [false, base],
  [true, edit],
] as const) {
  const fast = stage(revised, 60);
  checkSeeking(times, (t) => v.scene.evaluate(t));
  for (const t of times) {
    const states = v.scene.evaluate(frames(t * 30)).actors;
    states.forEach(finite);
    const fastStates = fast.scene.evaluate(frames(t * 60)).actors;
    assert.deepEqual(states, fastStates);
    // The quiet character (actor 0) is turning her gaze at this subframe.
    if (t === 0.125) {
      for (const [performance, fps, actors] of [
        [v, 30, states],
        [fast, 60, fastStates],
      ] as const) {
        const gaze = actors[0].pose.gazeX;
        assert.equal(gaze, performance.quiet.evaluate(t).pose.gazeX);
        for (const n of [Math.floor(t * fps), Math.ceil(t * fps)])
          assert.notEqual(
            gaze,
            performance.quiet.evaluate(frames(n)).pose.gazeX,
          );
      }
    }
    if (t >= beat.hold && t <= beat.second)
      assert.deepEqual(v.pip.evaluate(t).pose, v.pip.evaluate(beat.hold).pose);
  }
  const p = (t: number) => v.pip.evaluate(t).pose["tuft.angle"] ?? 0;
  const rest = p(beat.contact);
  const offset = (t: number) => Math.abs(p(t) - rest);
  const interrupted = offset(beat.doubt);
  assert(interrupted > 0 && interrupted < Math.abs(32 - rest));
  const fading = offset(beat.doubt + span.fade / 2);
  assert(fading > 0 && fading < interrupted);
  assert(offset(beat.doubt + span.fade) < 1e-8);
  for (const edge of [
    beat.contact + 0.02,
    beat.doubt,
    beat.doubt + span.fade,
  ]) {
    assert(Math.abs(p(edge + 0.0001) - p(edge - 0.0001)) < 0.05);
  }
}
for (const t of times) {
  assert.deepEqual(base.quiet.evaluate(t), edit.quiet.evaluate(t));
  if (t >= beat.freeze)
    assert.deepEqual(
      base.quiet.evaluate(t).points,
      base.quiet.evaluate(beat.freeze).points,
    );
  if (t <= beat.second) {
    assert.deepEqual(base.pip.evaluate(t), edit.pip.evaluate(t));
    assert.deepEqual(
      raster(base.scene.renderSVG(t)).pixels,
      raster(edit.scene.renderSVG(t)).pixels,
    );
  }
}
const q = base.quiet.evaluate(0.46).pose;
assert(
  q.gazeX === -1 &&
    q.open === 0.55 &&
    q["body.y"] === 67 &&
    base.quiet.evaluate(0.68).pose.open === 0,
);
const h = base.pip.evaluate(beat.contact).points.handR;
assert(Math.hypot(h.x - 136, h.y - 72) < 0.3);
const lateHold = beat.hold + 0.925 * (beat.second - beat.hold);
const onset = beat.second + span.eruption + 0.03;
const revisedPeak = beat.rethink + span.eruption + 0.03;
assert(
  base.pip.evaluate(onset).pose.open === 1 &&
    edit.pip.evaluate(onset).pose.open === 0,
);
mkdirSync("output", { recursive: true });
for (const [name, v] of [
  ["baseline", base],
  ["hesitant", edit],
] as const) {
  writeFileSync(
    `output/frustration-${name}.png`,
    contactSheet(
      v.scene,
      [
        0,
        exhaleStart + span.exhale,
        beat.freeze + span.freeze + 0.07,
        beat.recoil + span.recoil + 0.01,
        beat.lean + span.lean + 0.01,
        beat.contact,
        beat.doubt + span.admission,
        beat.hold,
        lateHold,
        onset,
        revisedPeak,
        beat.settle + span.settle + 0.02,
      ],
      3,
    ),
  );
}
// Compare identical timestamps, baseline above revision. No captions or fonts baked in.
const comparison = [base, edit]
  .flatMap((v, row) =>
    [lateHold, onset, revisedPeak].map(
      (t, col) =>
        `<g transform="translate(${180 * col} ${104 * row})">${v.scene.renderSVG(t)}</g>`,
    ),
  )
  .join("");
writeFileSync(
  "output/frustration-compare.png",
  raster(
    `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="208">${comparison}</svg>`,
  ).asPng(),
);
// Fixed wall-clock probes: keep these independent of the edited cue.
writeFileSync(
  "output/frustration-onset.png",
  contactSheet(edit.scene, [3.31, 3.35, 3.39], 3),
);
console.log(
  "PASS: contact centre",
  h,
  "; eruption delayed",
  Math.round(1000 * (beat.rethink - beat.second)),
  "ms",
);
