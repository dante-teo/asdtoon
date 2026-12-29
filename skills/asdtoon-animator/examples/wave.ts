import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createCharacter, createScene, limb, type State } from "asdtoon";
import { checkSeeking, contactSheet } from "./runtime.js";

const fps = 30;
const outwardFrame = 18,
  inwardFrame = 25,
  endFrame = 45;
const reviewFrames = [0, 8, outwardFrame, inwardFrame, 35, endFrame];
const ease = (t: number) =>
  (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;

// 30 fps reference frames. In screen space +x is right and +y is down.
export function wavePose(frame: number) {
  const lift = ease(frame / 12) * (1 - ease((frame - 32) / 13));
  const bend = ease(frame / 13) * (1 - ease((frame - 31) / 14));
  const sweep =
    Math.sin(((frame - 14) * Math.PI) / 7) *
    ease((frame - 10) / 5) *
    (1 - ease((frame - 26) / 5));
  const upper = 65 - 55 * lift;
  const forearm = 80 - 157 * bend + 9 * sweep;
  return {
    "shoulder.angle": upper,
    // The elbow inherits the upper arm's rotation. The wrist adds follow-through.
    "elbow.angle": forearm - upper,
    "wrist.angle": 17 * sweep - 5 * bend,
    palm: ease((frame - 6) / 7) * (1 - ease((frame - 31) / 6)),
  };
}

const skin = "#ffbc88",
  ink = "#302639";
const wristHalfWidth = 6;
function hand({ pose }: State) {
  // Turn from edge-on to palm-out. The thumb and crease show the facing.
  const width = 0.45 + 0.55 * pose.palm;
  // Keep the base aligned with the forearm as the palm narrows.
  const base = wristHalfWidth / width;
  return `<g transform="rotate(90) scale(${width} 1)" fill="${skin}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round">
    <path d="M${-base} 1 Q-7 -2 -14 -10 C-17 -15 -13 -17 -8 -12 L-10 -23 Q-10 -29 -5 -26 L-3 -17 L-4 -29 Q-2 -34 1 -30 L2 -18 L4 -27 Q8 -30 9 -25 L7 -15 L11 -21 Q16 -23 15 -18 L10 -6 Q8 1 ${base} 1"/>
    <path d="M-7 -11 Q-2 -10 -2 -5" opacity="${pose.palm}" fill="none"/>
  </g>`;
}

const actor = createCharacter(
  {
    bones: {
      shoulder: { x: 77, y: 78 },
      elbow: { parent: "shoulder", x: 35 },
      wrist: { parent: "elbow", x: 35 },
    },
    sockets: { tip: { bone: "wrist", point: { x: 31, y: 0 } } },
    parts: {
      body: {
        art: `<rect x="13" y="67" width="68" height="116" rx="22" fill="#19827c"/>
      <circle cx="47" cy="41" r="29" fill="${skin}" stroke="${ink}" stroke-width="2"/>
      <g fill="${ink}"><circle cx="40" cy="39" r="3"/><circle cx="60" cy="39" r="3"/></g>
      <path d="M42 51 Q51 60 60 51" fill="none" stroke="${ink}" stroke-width="3"/>`,
      },
      arm: {
        z: 1,
        art: limb({
          from: "shoulder",
          through: "elbow",
          to: "wrist",
          width: 13,
          fill: skin,
          outline: { color: ink, width: 2 },
        }),
      },
      hand: { z: 2, bone: "wrist", art: hand },
    },
  },
  { fps },
);
const scene = createScene({
  width: 190,
  height: 185,
  fps,
  background: "#faf0dc",
}).add(actor);
const times = Array.from({ length: endFrame + 1 }, (_, frame) => frame / fps);
times.forEach((t, frame) => actor.at(t).pose(wavePose(frame), { duration: 0 }));
checkSeeking(times, (t) => scene.renderSVG(t));

for (const t of times.slice(13, 32)) {
  const {
    points: { shoulder, elbow, wrist, tip },
    pose,
  } = actor.evaluate(t);
  assert(elbow.x > shoulder.x && elbow.y > shoulder.y);
  assert(tip.y < wrist.y && wrist.y < elbow.y);
  assert.equal(pose.palm, 1);
}
const outward = actor.evaluate(times[outwardFrame]).points;
const inward = actor.evaluate(times[inwardFrame]).points;
assert.deepEqual(outward.elbow, inward.elbow);
// Clear the wrist by at least half its width on each side in this drawing.
assert(outward.tip.x - outward.wrist.x > wristHalfWidth);
assert(inward.wrist.x - inward.tip.x > wristHalfWidth);
assert.deepEqual(
  actor.evaluate(times[endFrame]).points,
  actor.evaluate(0).points,
);

await mkdir("output", { recursive: true });
await writeFile(
  "output/wave.png",
  contactSheet(
    scene,
    reviewFrames.map((frame) => times[frame]),
    3,
  ),
);
