import {
  frames,
  multiply,
  type Matrix,
  type Scene,
  type SceneState,
} from "asdtoon";
import { Element } from "./host.js";

function validMatrix(m: readonly number[] | undefined): m is Readonly<Matrix> {
  return !!m && m.length === 6 && Array.from(m).every(Number.isFinite);
}
export type Sample = Readonly<{
  time: number;
  world: Readonly<Matrix>;
  glow?: number;
}>;
function validate({ time, world, glow }: Sample) {
  if (!Number.isFinite(time)) throw Error("invalid sample time");
  if (!validMatrix(world))
    throw Error(`invalid or missing world.leaf at ${time}s`);
  if (glow !== undefined && !(Number.isFinite(glow) && glow >= 0 && glow <= 1))
    throw Error(`invalid glow at ${time}s`);
}
export function project({ actors, time }: SceneState): Sample {
  const world = actors[0]?.world.leaf,
    glow = actors[0]?.pose.glow;
  if (!validMatrix(world))
    throw Error(`invalid or missing world.leaf at ${time}s`);
  const sample = { time, world: Object.freeze([...world] as Matrix), glow };
  validate(sample);
  return Object.freeze(sample);
}
export function sampleFrames(scene: Scene, count: number) {
  return Object.freeze(
    Array.from({ length: count }, (_, i) => project(scene.evaluate(frames(i)))),
  );
}
function writer(node: Element, key: "transform" | "opacity") {
  const original = node.attrs[key];
  function write(value: string | undefined) {
    if (node.attrs[key] === value) return;
    if (value !== undefined) node.set(key, value);
    else node.remove(key);
  }
  return { write, restore: () => write(original) };
}
// parent is the fixed carrier-parent-to-scene CTM, not the housing transform.
export function bind(
  targets: { carrier?: Element; spark?: Element },
  parent: Matrix,
  samples: readonly Sample[],
) {
  if (!targets.carrier) throw Error("missing required target: carrier");
  if (!validMatrix(parent)) throw Error("invalid parent CTM");
  const [a, b, c, d, e, f] = parent;
  const scale = Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d));
  if (!scale) throw Error("invalid parent CTM");
  const det = (a / scale) * (d / scale) - (b / scale) * (c / scale);
  if (Math.abs(det) < 1e-12) throw Error("invalid parent CTM");
  const ia = d / scale / det / scale,
    ib = -b / scale / det / scale,
    ic = -c / scale / det / scale,
    id = a / scale / det / scale;
  const inverse: Matrix = [
    ia,
    ib,
    ic,
    id,
    -(ia * e + ic * f),
    -(ib * e + id * f),
  ];
  if (!validMatrix(inverse)) throw Error("invalid parent CTM");
  const placement = writer(targets.carrier, "transform"),
    opacity = targets.spark && writer(targets.spark, "opacity");
  function apply(sample: Sample) {
    validate(sample);
    const local = multiply(inverse, [...sample.world]);
    if (!validMatrix(local))
      throw Error(`invalid local placement at ${sample.time}s`);
    placement.write(`matrix(${local.join(" ")})`);
    if (sample.glow === undefined) opacity?.restore();
    else opacity?.write(String(sample.glow));
  }
  return {
    apply,
    seek(frame: number) {
      if (!Number.isInteger(frame) || !samples[frame])
        throw Error("invalid frame");
      apply(samples[frame]);
    },
    restore() {
      placement.restore();
      opacity?.restore();
    },
  };
}
