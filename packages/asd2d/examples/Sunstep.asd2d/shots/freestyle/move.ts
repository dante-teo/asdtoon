import { applyTracking } from "./tracking.ts";
import { shot, springTrack } from "../../asd2d.ts";
import type dancer from "../../characters/dancer/index.ts";

import {
  fps,
  arms,
  body,
  legs,
  rotation,
  toss as headToss,
  gazeOffset,
  reach,
  kick,
  plants,
} from "./motion.ts";

function sample(keys: number[][], time: number) {
  const last = keys.length - 1;
  const end = keys.findIndex((row) => row[0] > time);
  if (end < 1) return keys[end === 0 ? 0 : last].slice(1);
  const i = end - 1,
    span = keys[end][0] - keys[i][0],
    t = (time - keys[i][0]) / span;
  return keys[i].slice(1).map((a, k) => {
    const slope = (n: number) =>
      (keys[n + 1][k + 1] - keys[n][k + 1]) / (keys[n + 1][0] - keys[n][0]);
    const tangent = (n: number) => {
      if (n === 0 || n === last) return 0;
      const p = slope(n - 1),
        q = slope(n);
      return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
    };
    return (
      a +
      (keys[end][k + 1] - a) * t * t * (3 - 2 * t) +
      span * t * (1 - t) * ((1 - t) * tangent(i) - t * tangent(end))
    );
  });
}
const curve = (keys: number[][], time: number) => sample(keys, time)[0];

const rad = Math.PI / 180;
const angle = (t: number) => curve(rotation, Math.max(t, 0));
const tossAt = (seconds: number) => curve(headToss, seconds);

const driver = Array.from({ length: body.at(-1)![0] + 1 }, (_, i) => {
  const t = i / fps;
  const [x, , , lean] = sample(body, i);
  return angle(t) * 0.62 - tossAt(t) * 0.88 + lean + (x - 270) * 0.32;
});
const tips = springTrack(driver, fps, { damping: 7.5, frequency: 17 });
const centerX = 270,
  centerY = 445;
function camera(frame: number, zoom: number) {
  return { pan: 13 * Math.sin(frame * 0.1), scale: 1.09 + 0.4 * (zoom - 0.8) };
}
export default shot(({ seconds, use }) => {
  const draw = use<typeof dancer>("character:dancer");
  const wave = (lag: number) =>
    Math.sin(((seconds - 0.32 - lag) * Math.PI * 130) / 60);
  const frame = Math.round(seconds * fps);
  const [x, y, zoom, lean, roll] = sample(body, frame);
  const pose = sample(arms, frame);
  const feet = sample(legs, frame);
  const { pan, scale } = camera(frame, zoom);
  const contact = [0, 0];
  for (const [index, start, anchor, end] of plants) {
    const edge = Math.min(frame - start, end - frame);
    if (edge <= 0) continue;
    const w = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, edge / 3));
    const [ax, ay, z] = sample(body, anchor);
    const base = sample(legs, anchor);
    const cam = camera(anchor, z);
    const px =
      centerX +
      pan +
      ((ax + base[index] * z - centerX - cam.pan) * scale) / cam.scale;
    const py =
      centerY +
      ((ay + (248 - base[index + 1]) * z - centerY) * scale) / cam.scale;
    feet[index] += w * ((px - x) / zoom - feet[index]);
    feet[index + 1] += w * (248 - (py - y) / zoom - feet[index + 1]);
    contact[index / 2] = w;
  }
  const yaw = angle(seconds) * rad,
    hips = angle(seconds - 0.092) * rad;
  applyTracking(frame, lean, pose, feet, hips, contact);
  const gaze = (angle(seconds + 0.035) + curve(gazeOffset, seconds)) * rad;
  const spin = angle(seconds) - angle(seconds - 0.154);
  const shadows = [0, 2]
    .map((j) => {
      const height = Math.max(0, feet[j + 1]);
      return `<ellipse cx="${feet[j]}" cy="${247 - Math.min(10, height)}" rx="${56 + height * 0.13}" ry="10" fill="#173751" opacity="${0.34 * Math.exp(-height / 40)}"/>`;
    })
    .join("");
  const toss = tossAt(seconds);
  const lag = driver[frame] - tips[frame];
  const actor = draw({
    arms: pose,
    contact,
    reach: sample(reach, frame),
    kick: curve(kick, frame),
    toe: [0, 2].map((j) => {
      const next = sample(legs, frame + 1)[j + 1],
        prev = sample(legs, frame - 1)[j + 1];
      return Math.max(-16, Math.min(21, (next - prev) * 0.94));
    }),
    feet,
    yaw,
    hips,
    gaze,
    turn: Math.sin(gaze),
    lean,
    roll,
    tilt: wave(0.16) * 7 + toss,
    swing: Math.max(-33, Math.min(33, lag * 0.89 + wave(0.24) * 3)),
    flare:
      Math.abs(spin) * 0.23 +
      Math.abs(lag) * 0.32 +
      Math.abs(toss) * 0.42 +
      3 * (1 - wave(0.02)),
    blink:
      Math.abs(toss) > 22 ||
      [1.92, 3.58, 6.62, 9.42, 11.82, 14.3, 17.25].some(
        (t) => Math.abs(t - seconds) < 0.065,
      ),
    smile: 0.83 + 0.38 * wave(0.25),
  });
  const stage = use<{ garden: string }>("scene:courtyard");

  return {
    garden: `<g transform="translate(${2 * (centerX + pan)} ${centerY * 2}) scale(${scale}) translate(${-2 * centerX} ${-2 * centerY})">${stage.garden}</g>`,
    performance: `<g transform="scale(2) translate(${x} ${y}) scale(${zoom})">
 ${shadows}
 ${actor}</g>`,
    leaves: `<g transform="scale(2)">${Array.from({ length: 11 }, (_, j) => {
      const t = seconds + j * 2.7;
      return `<path transform="translate(${((t * 58) % 660) - 60} ${((t * 117) % 1020) - 30}) rotate(${t * 127}) scale(${0.42 + j * 0.08} ${Math.sin(t * 5)})" fill="${j % 2 ? "#badc58" : "#fff0a8"}" d="M-14 0Q0-12 15 0Q0 9-14 0"/>`;
    }).join("")}</g>`,
  };
});
