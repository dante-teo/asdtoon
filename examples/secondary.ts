import { createScene } from "asdtoon";
import { sample } from "./spatial-score.js";

// Sample-and-hold commands at the score's lift and touchdown cues.
const cues = [1, 1.5].map((time) => ({
  time,
  level: sample(time).contact === "lifted" ? 1 : -1,
}));
export type Recipe = "phase" | "analytical";
export type Response = {
  gain: number;
  delay: number;
  duration: number;
  decay: number;
  frequency: number;
};
const joint = (
  gain: number,
  delay: number,
  duration: number,
  decay: number,
  frequency: number,
): Response => ({ gain, delay, duration, decay, frequency });
export const designs = {
  tail: [
    joint(18, 0, 0.8, 5, 8),
    joint(27, 0.0625, 0.9, 4, 7),
    joint(34, 0.125, 1, 4, 6),
  ],
  needle: [joint(58, 0, 0.65, 7, 11)],
};
type State = { angle: number; velocity: number };
const rest = { angle: 0, velocity: 0 };
// Underdamped homogeneous displacement about a constant target (degrees, seconds).
export function damp(
  t: number,
  start: State,
  target: number,
  p: Response,
): State {
  if (t === 0) return { ...start };
  const x = start.angle - target,
    w = p.frequency,
    k = p.decay,
    b = (start.velocity + k * x) / w;
  const c = Math.cos(w * t),
    s = Math.sin(w * t),
    e = Math.exp(-k * t),
    y = x * c + b * s;
  return { angle: target + e * y, velocity: e * (w * (b * c - x * s) - k * y) };
}
function channel(t: number, p: Response, recipe: Recipe): State {
  const age = t - p.delay - cues[0].time,
    next = t - p.delay - cues[1].time;
  if (age < 0) return { ...rest };
  const first = p.gain * cues[0].level,
    last = p.gain * cues[1].level;
  if (recipe === "analytical") {
    const endpoint = damp(
      Math.min(age, cues[1].time - cues[0].time),
      rest,
      first,
      p,
    );
    return next < 0 ? endpoint : damp(next, endpoint, last, p);
  }
  // Superpose two finite authored ease envelopes; don't cut the first one short.
  const ease = (a: number, delta: number) => {
    const u = Math.max(0, Math.min(1, a / p.duration));
    return {
      angle: delta * u * u * (3 - 2 * u),
      velocity: (delta * 6 * u * (1 - u)) / p.duration,
    };
  };
  const a = ease(age, first),
    b = ease(next, last - first);
  return { angle: a.angle + b.angle, velocity: a.velocity + b.velocity };
}
/** Three tail joints or one needle. Gain is any finite angle; delay is finite
 * and nonnegative (seconds). Phase duration (seconds) and analytical decay
 * and frequency (per second) must be finite and positive for their recipe. */
export function secondary(
  design: keyof typeof designs,
  recipe: Recipe,
  params = designs[design],
  fps = 24,
) {
  const count = design === "tail" ? 3 : 1;
  if (params.length !== count) throw new RangeError(`${design} requires ${count} channels`);
  for (const p of params) {
    if (!Number.isFinite(p.gain) || !Number.isFinite(p.delay) || p.delay < 0)
      throw new RangeError("Expected finite gain and finite nonnegative delay");
    for (const key of recipe === "phase" ? ["duration"] as const : ["decay", "frequency"] as const)
      if (!Number.isFinite(p[key]) || p[key] <= 0)
        throw new RangeError(`${key} must be finite and positive`);
  }
  const at = (t: number) => ({
    score: sample(t),
    channels: params.map((p) => channel(t, p, recipe)),
  });
  const scene = createScene({ width: 140, height: 100, fps }).add(
    ({ time }) => {
      const { channels, score } = at(time);
      const art =
        design === "needle"
          ? `<path transform="rotate(${channels[0].angle})" d="M0 1L32 0L0 -1Z"/>`
          : channels.reduceRight(
              (child, { angle }) =>
                `<g transform="rotate(${angle})"><path stroke="black" d="M0 0h14"/><g transform="translate(14 0)">${child}</g></g>`,
              "",
            );
      return `<g transform="translate(${40 + score.tip.x} ${40 + score.tip.y})">${art}</g>`;
    },
  );
  return { at, scene };
}
