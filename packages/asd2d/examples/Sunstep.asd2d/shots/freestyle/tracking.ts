import { retargetMotion, clamp, type Landmarks } from "../../asd2d.ts";
import { fps } from "./motion.ts";
import { vectors, trackingFps } from "./landmarks.ts";

const channels = [
  "rightArm",
  "rightForearm",
  "leftArm",
  "leftForearm",
  "rightThigh",
  "rightShin",
  "leftThigh",
  "leftShin",
];
const rig = { bones: Object.fromEntries(channels.map((name) => [name, {}])) };
const bindings = Object.fromEntries(
  channels.map((name) => [name, { from: "origin", to: name, axis: 90 }]),
);
const observations: Landmarks[] = vectors.map((row) =>
  Object.fromEntries([
    ["origin", { x: 0, y: 0 }],
    ...channels.map((name, j) => {
      const x = row[j * 2],
        y = row[j * 2 + 1];
      return [name, { x, y, confidence: clamp(Math.hypot(x, y) / 44) }];
    }),
  ]),
);
const track = retargetMotion(rig, observations, bindings, {
  radius: 1,
  maxGap: 1,
});

function direction(frame: number, j: number, guide: number) {
  const center = (frame * trackingFps) / fps;
  let sum = 0,
    weight = 0;
  for (let i = Math.floor(center) - 1; i <= Math.ceil(center) + 1; i++) {
    const angle = track[i]?.[channels[j] + ".angle"];
    if (angle === undefined) continue;
    const d = ((guide + angle) * Math.PI) / 180;
    const error = (Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI;
    const w = (2 - Math.abs(i - center)) * clamp((76 - Math.abs(error)) / 36);
    sum += w * error;
    weight += w;
  }
  return guide - (0.8 * sum) / Math.max(4, weight);
}

export function applyTracking(
  frame: number,
  lean: number,
  arms: number[],
  feet: number[],
  hips: number,
  contact: number[],
) {
  for (let j = 0; j < 4; j++)
    arms[j] = direction(frame, j, arms[j] - lean) + lean;
  for (const j of [0, 2]) {
    const hip = (j - 1) * 27 * Math.cos(hips);
    const dx = feet[j] - hip,
      dy = 222 - feet[j + 1];
    const offset = feet[4 + j / 2];
    const thigh = (Math.atan2(dx * 0.5 + offset, dy * 0.5) * 180) / Math.PI;
    const shin = (Math.atan2(dx * 0.5 - offset, dy * 0.5) * 180) / Math.PI;
    const upper = (direction(frame, 4 + j, thigh) * Math.PI) / 180;
    const lower = (direction(frame, 5 + j, shin) * Math.PI) / 180;
    const length = Math.hypot(dx, dy) / 2;
    const thighShift =
      length * (Math.sin(upper) - Math.sin((thigh * Math.PI) / 180));
    const shinShift =
      length * (Math.sin(lower) - Math.sin((shin * Math.PI) / 180));
    const weight = clamp((dy - 82) / 90);
    feet[4 + j / 2] += weight * clamp((thighShift - shinShift) / 2, -23, 23);
    const free = (1 - contact[j / 2]) * clamp(feet[j + 1] / 28);
    feet[j] += free * weight * clamp(thighShift + shinShift, -22, 22);
  }
}
