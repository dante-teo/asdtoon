import {
  apply,
  clamp,
  createScene,
  evaluate,
  placed,
  transform,
  type Point,
} from "asdtoon";
import { sheet } from "asdtoon/debug";

const rig = {
  bones: { base: { x: 22, y: 65 }, wrist: { y: 30 } },
  sockets: { tip: { bone: "wrist", point: { x: 8, y: 0 } } },
};
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const holding = (t: number) => t >= 1 && t < 2;

export function sample(t: number, draft: boolean) {
  const travel = 40 * clamp(t - 1);
  const reach = 30 * clamp(t) - 30 * clamp(t - 2);
  const state = evaluate(
    rig,
    {
      "base.x": 22 + (draft && t >= 1.5 && t < 1.6 ? 6 : 0),
      "wrist.x": 32 + reach + travel,
      "wrist.angle": t >= 2.5 ? -90 : draft && t >= 1.75 && t < 1.85 ? 90 : 0,
    },
    t,
  );
  const { base, wrist, tip } = state.points;
  const lag = draft && t >= 1.2 && t < 1.3 ? 10 : 0;
  const followsOutside = draft && ((t >= 0.8 && t < 1) || (t > 2 && t < 2.2));
  const box = transform(followsOutside ? tip.x : 70 + travel - lag, 30);
  return {
    base,
    wrist,
    tip,
    arm: state.world.wrist,
    box,
    handle: apply(box, { x: 0, y: 0 }),
  };
}

export function inspectFrame(frame: number, fps: number, draft: boolean) {
  const t = frame / fps;
  const s = sample(t, draft);
  const previous = sample(Math.max(0, frame - 1) / fps, draft).arm;
  const [a, b] = s.arm;
  const turn = Math.abs(
    (Math.atan2(
      previous[0] * b - previous[1] * a,
      previous[0] * a + previous[1] * b,
    ) *
      180) /
      Math.PI,
  );
  const errors: Record<string, number> = {};
  const drift = distance(s.base, sample(0, draft).base);
  const gap = distance(s.tip, s.handle);
  if (drift > 1) errors.drift = drift;
  if (holding(t)) {
    if (gap > 1) errors.gap = gap;
  } else {
    const rest = distance(s.handle, { x: t < 1 ? 70 : 110, y: 30 });
    if (rest > 1) errors.rest = rest;
  }
  if (holding(t) && turn > 30) errors.turn = turn;
  return errors;
}

function robot(draft: boolean) {
  return createScene({ width: 140, height: 85, background: "#f4f1e9" }).add(
    ({ time }) => {
      const { base, wrist, arm, box } = sample(time, draft);
      return (
        `<path d="M10 72H130M22 69v6" stroke="#999"/>
 <path d="M${base.x} ${base.y}V30H${wrist.x}" fill="none" stroke="#31526a" stroke-width="9"/>
 <rect x="${base.x - 12}" y="62" width="24" height="10" fill="#16897c"/>
 <circle cx="${wrist.x}" cy="30" r="6" fill="#16897c"/>` +
        placed(
          box,
          '<path d="M0 0v8" stroke="#963715" stroke-width="3"/><rect x="-10" y="8" width="20" height="18" fill="#e87336"/>',
        ) +
        placed(
          arm,
          '<path d="M0 0H8" stroke="#142736" stroke-width="4"/><circle cx="8" r="3" fill="#ffcc40"/>',
        )
      );
    },
  );
}

export function review(frames: number[], fps: number, draft: boolean) {
  return sheet(
    robot(draft),
    frames.map((f) => f / fps),
    frames.length,
  );
}
