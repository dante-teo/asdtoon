import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { createScene, frames } from "asdtoon";
import { courier } from "./rig.js";
import {
  checkSeeking,
  contactSheet,
  finite,
  pixel,
  raster,
} from "./runtime.js";
import { cues, longer } from "./fixtures/delivery.js";

const ease = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};
const dial = { x: 129, y: 63, radius: 9 };
// Art-directed downward tilt from the extended wrist to the dial.
const dialTilt = 20;
function stage(take: typeof cues, fps = 30, manual = true) {
  let end = 0;
  const beats = take.map((c) => {
    const start = end;
    end += c.duration;
    return { ...c, start, end };
  });
  const [command, pause, intro, demo, recover] = beats;
  const actor = courier(fps);
  actor.track.procedural(
    0,
    (_, t) => {
      const c = beats.find((b) => t < b.end) ?? recover;
      const phase = ((t - c.start) / c.duration) * c.shapes.length;
      const [aperture, round] = c.shapes[Math.floor(phase)] ?? [0, 0];
      const accent = Math.sin(Math.PI * (phase % 1)) ** 2;
      const hot = 1 - ease((t - pause.start) / pause.duration);
      const look = ease(((t - intro.start) / intro.duration) * 2);
      const point =
        ease((t - demo.start) / 0.35) * (1 - ease((t - recover.start) / 0.65));
      const breath =
        Math.sin((2 * Math.PI * (t - intro.start)) / demo.duration) * (1 - hot);
      // Director interrupts the automatic product look with eye contact only.
      const glance =
        manual && c === intro
          ? Math.sin((Math.PI * (t - intro.start)) / intro.duration) ** 4
          : 0;
      return {
        scowl: hot,
        open: aperture * accent,
        round: round * accent,
        gazeX: -0.9 * hot + look * (1 - glance),
        gazeY: 0.25 * look,
        "body.angle": -14 * hot + 2 * breath,
        "head.angle": 9 * hot - 3 * look,
        "body.y": 2 * hot + breath,
        "tuft.angle": -8 * hot * accent,
        "armL.angle": 36 * hot,
        "armR.angle": (-39 - 12 * accent) * hot - 44 * point,
        "handR.angle": (44 + dialTilt) * point,
        pointR: point,
      };
    },
    { duration: end, hold: true },
  );
  // Pocket timer: solid housing, amber dial and three remaining-time ticks.
  const scene = createScene({
    width: 160,
    height: 108,
    fps,
    background: "#f2e9da",
  }).add(
    () =>
      `<path d="M0 93H160" stroke="#c8b69e"/><rect x="113" y="50" width="32" height="42" rx="7" fill="#553858"/><circle cx="${dial.x}" cy="${dial.y}" r="${dial.radius}" fill="#ffd361"/><path d="M129 56v7l5 2" fill="none" stroke="#553858" stroke-width="2"/><path d="M119 80h5m2 0h5m2 0h5" stroke="#ffbe75" stroke-width="3"/>`,
    actor,
  );
  return { actor, scene, end, command, pause, intro, demo, recover };
}
mkdirSync("output", { recursive: true });
// A replacement take edits timing, not dialogue, shapes, or neighboring cues.
const introIndex = cues.findIndex(c => c.id === "intro");
assert(introIndex >= 0);
const replacement = longer[introIndex];
assert(replacement.duration > cues[introIndex].duration);
assert.deepEqual(longer, cues.map((cue, i) =>
  i === introIndex ? { ...cue, duration: replacement.duration } : cue,
));
const original = stage(cues);
for (const [name, take] of [
  ["original", cues],
  ["longer", longer],
] as const) {
  const s = stage(take),
    sixty = stage(take, 60),
    auto = stage(take, 30, false);
  const pose = (t: number) => s.actor.evaluate(t).pose;
  for (const c of [s.pause, s.recover])
    for (let i = 0; i <= 120; i++)
      assert.equal(pose(c.start + (c.duration * i) / 120).open, 0);
  const stop = s.command.start + s.command.duration / 4;
  const that = s.command.start + (3 * s.command.duration) / 4;
  assert(
    pose(stop).round > 0.7 &&
      pose(that).round === 0 &&
      pose(stop).open > pose(that).open,
  );
  assert(pose(stop)["armR.angle"] < pose(0)["armR.angle"]);
  for (const u of [0, 0.001, 0.5, 0.999, 1]) {
    const t = s.intro.start + s.intro.duration * u;
    const delta = Math.abs(pose(t).gazeX - auto.actor.evaluate(t).pose.gazeX);
    assert(u === 0.5 ? delta > 0.99 : delta < 1e-8);
  }
  const times = [
    stop,
    that,
    s.pause.start + s.pause.duration / 2,
    s.intro.start + s.intro.duration / 2,
    s.demo.start + 0.5,
    s.recover.start + 0.875,
  ];
  checkSeeking(times, (t) => [
    s.actor.evaluate(t),
    raster(s.scene.renderSVG(t)).asPng().toString("base64"),
  ]);
  for (const t of times) {
    const state = s.actor.evaluate(frames(t * 30));
    finite(state);
    assert.deepEqual(state, sixty.actor.evaluate(frames(t * 60)));
    const image = raster(s.scene.renderSVG(t));
    assert(
      image
        .asPng()
        .equals(raster(sixty.scene.renderSVG(frames(t * 60))).asPng()),
    );
    assert.deepEqual(pixel(image, 125, 63), [255, 211, 97, 255]);
  }
  const shift = s.demo.start - original.demo.start;
  assert(Math.abs(shift - (s.intro.duration - original.intro.duration)) < 1e-9);
  assert(Math.abs(s.recover.start - original.recover.start - shift) < 1e-9);
  for (const t of [
    0,
    stop,
    that,
    s.pause.start,
    s.pause.start + s.pause.duration / 2,
  ])
    assert.equal(s.scene.renderSVG(t), original.scene.renderSVG(t));
  for (const dt of [0.125, 0.5, 2.25, 2.875]) {
    const p = pose(s.demo.start + dt);
    const reference = original.actor.evaluate(original.demo.start + dt).pose;
    assert(Math.abs(p.pointR - reference.pointR) < 1e-9);
    assert.equal(p.gazeX, 1);
  }
  const extended = s.actor.evaluate(s.demo.start + 0.5);
  assert.equal(extended.pose.pointR, 1);
  // The rig draws its index along local +x, starting at (0,-2).
  const [a, b, c, d, x, y] = extended.world.handR;
  const dx = dial.x - (x - 2 * c),
    dy = dial.y - (y - 2 * d);
  assert(
    a * dx + b * dy > 0 && Math.abs(a * dy - b * dx) < dial.radius,
    "extended finger ray must intersect the timer dial",
  );
  assert.equal(pose(s.recover.start + 0.875).pointR, 0);
  writeFileSync(`output/delivery-${name}.png`, contactSheet(s.scene, times, 3));
  console.log(
    `${name}: point starts ${s.demo.start}s; release ${s.recover.start}s; verified ${times.length} views`,
  );
}
