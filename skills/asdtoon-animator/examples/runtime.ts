import assert from "node:assert/strict";
import { Resvg } from "@resvg/resvg-js";
import { sheet } from "asdtoon/debug";
import { seconds, type Scene, type State, type Time } from "asdtoon";

// Example utilities; these are not Asdtoon methods.
export const sample = <T>(
  at: Time,
  fps: number,
  evaluate: (seconds: number) => T,
) => evaluate(seconds(at, fps));
export const raster = (svg: string) =>
  new Resvg(svg, { font: { loadSystemFonts: false } }).render();
export const contactSheet = (scene: Scene, times: Time[], columns: number) =>
  raster(sheet(scene, times, columns)).asPng();
export function pixel(image: ReturnType<typeof raster>, x: number, y: number) {
  assert(
    Number.isInteger(x) &&
      Number.isInteger(y) &&
      x >= 0 &&
      x < image.width &&
      y >= 0 &&
      y < image.height,
  );
  const i = 4 * (y * image.width + x);
  return [...image.pixels.subarray(i, i + 4)];
}
export function finite(s: State) {
  for (const [name, p] of Object.entries(s.points))
    assert(Number.isFinite(p.x) && Number.isFinite(p.y), `point:${name}`);
  for (const [name, values] of Object.entries(s.world))
    assert(values.every(Number.isFinite), `world:${name}`);
}
export function checkSeeking<T>(times: number[], evaluate: (s: number) => T) {
  const snapshot = (t: number) => structuredClone(evaluate(t));
  const baseline = times.map((t) => snapshot(t)),
    shuffled = [...times.keys()];
  let seed = 3721;
  for (let i = shuffled.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  for (const i of [
    ...times.keys(),
    ...[...times.keys()].reverse(),
    ...shuffled,
  ])
    assert.deepEqual(snapshot(times[i]), baseline[i]);
}
