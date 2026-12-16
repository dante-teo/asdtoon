import type { Point } from "./rig.js"
import type { Pose } from "./time.js"
type Points = readonly Point[]
function count(n: number) {
  if (!Number.isSafeInteger(n) || n < 3)
    throw Error("Expected at least three contour samples")
}
function check(points: Points) {
  count(points.length)
  if (points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y)))
    throw Error("Invalid contour coordinate")
}
/** One sample per ray, starting at +X and increasing clockwise in y-down space. */
export function radial(
  radius: number | ((angle: number, index: number) => number),
  samples = 64,
): Point[] {
  count(samples)
  return Array.from({ length: samples }, (_, i) => {
    const a = (2 * Math.PI * i) / samples
    const r = typeof radius === "number" ? radius : radius(a, i)
    if (!Number.isFinite(r) || r < 0)
      throw Error("Invalid radius at sample " + i)
    return { x: r * Math.cos(a), y: r * Math.sin(a) }
  })
}
/** Even arc-length samples of a closed polyline. Keeps the first vertex and winding. */
export function resample(points: Points, samples = 64): Point[] {
  check(points)
  count(samples)
  let perimeter = 0
  const ends = points.map((p, i) => {
    const next = points[(i + 1) % points.length]
    perimeter += Math.hypot(next.x - p.x, next.y - p.y)
    return perimeter
  })
  if (!Number.isFinite(perimeter) || !perimeter)
    throw Error("Invalid contour perimeter")
  let i = 0
  return Array.from({ length: samples }, (_, j) => {
    const d = (j / samples) * perimeter
    while (i < ends.length - 1 && ends[i] <= d) i++
    const from = ends[i - 1] ?? 0,
      t = (d - from) / (ends[i] - from)
    const a = points[i],
      b = points[(i + 1) % points.length]
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
  })
}
/** Bind corresponding vertices once. Each target name is an ordinary numeric channel. */
export function morph(rest: Points, targets: Record<string, Points>) {
  check(rest)
  const base = rest.map(({ x, y }) => ({ x, y }))
  const deltas = Object.entries(targets).map(([key, points]) => {
    if (points.length !== base.length)
      throw Error("Mismatched vertex count for " + key)
    check(points)
    return {
      key,
      values: points.map((p, i) => ({
        x: p.x - base[i].x,
        y: p.y - base[i].y,
      })),
    }
  })
  return (pose: Readonly<Pose>): Point[] => {
    const out = base.map((p) => ({ ...p }))
    for (const { key, values } of deltas) {
      const w = Object.hasOwn(pose, key) ? pose[key] : 0
      if (!Number.isFinite(w)) throw Error("Invalid morph weight " + key)
      if (!w) continue
      for (let i = 0; i < out.length; i++) {
        out[i].x += w * values[i].x
        out[i].y += w * values[i].y
      }
    }
    return out
  }
}
/** SVG path data for a closed loop. One gives uniform Catmull-Rom tangents. */
export function contour(points: Points, smoothing = 0) {
  check(points)
  if (!Number.isFinite(smoothing) || smoothing < 0 || smoothing > 1)
    throw Error("Smoothing must be between 0 and 1")
  const n = points.length,
    k = smoothing / 6
  let d = "M" + points[0].x + " " + points[0].y
  for (let i = 0; i < n; i++) {
    const p = points[(i + n - 1) % n],
      a = points[i],
      b = points[(i + 1) % n],
      q = points[(i + 2) % n]
    if (smoothing)
      d += `C${a.x + k * (b.x - p.x)} ${a.y + k * (b.y - p.y)} ${b.x - k * (q.x - a.x)} ${b.y - k * (q.y - a.y)} ${b.x} ${b.y}`
    else if (i < n - 1) d += "L" + b.x + " " + b.y
  }
  return d + "Z"
}
