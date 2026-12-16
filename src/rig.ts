import { clamp, type Pose } from "./time.js"
export type Point = { x: number; y: number }
export type Matrix = [number, number, number, number, number, number]
export const origin = { x: 0, y: 0 }
export function multiply(
  [a, b, c, d, e, f]: Matrix,
  [g, h, i, j, k, l]: Matrix,
): Matrix {
  return [
    a * g + c * h,
    b * g + d * h,
    a * i + c * j,
    b * i + d * j,
    a * k + c * l + e,
    b * k + d * l + f,
  ]
}
export function apply(
  [a, b, c, d, e, f]: Matrix,
  { x, y }: Point = origin,
): Point {
  return { x: a * x + c * y + e, y: b * x + d * y + f }
}
export function local([a, b, c, d, e, f]: Matrix, p: Point): Point {
  const det = a * d - b * c
  if (Math.abs(det) < 1e-12) return { ...origin }
  return {
    x: ((p.x - e) * d - (p.y - f) * c) / det,
    y: ((p.y - f) * a - (p.x - e) * b) / det,
  }
}
const rad = Math.PI / 180
export function transform(
  x = 0,
  y = 0,
  angle = 0,
  sx = 1,
  sy = sx,
  pivot: Point = origin,
): Matrix {
  const c = Math.cos(angle * rad),
    s = Math.sin(angle * rad)
  return [
    c * sx,
    s * sx,
    -s * sy,
    c * sy,
    x - pivot.x * c * sx + pivot.y * s * sy,
    y - pivot.x * s * sx - pivot.y * c * sy,
  ]
}
export interface Bone {
  parent?: string
  x?: number
  y?: number
  pivot?: Point
  angle?: number
  limits?: [number, number]
  scale?: number
}
export interface Socket {
  bone: string
  point?: Point
}
export type Chain = { upper: string; lower: string; end: string; bend?: 1 | -1 }
export interface Rig {
  bones: Record<string, Bone>
  sockets?: Record<string, Socket>
  chains?: Record<string, Chain>
}
export interface Goal {
  chain: string
  target: Point
  weight?: number
  bend?: 1 | -1
}
export type State = {
  pose: Pose
  world: Record<string, Matrix>
  points: Record<string, Point>
  time: number
}
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180
// The shortest rotation can cross a stop even when another equivalent
// angle is reachable. Choose the branch before interpolating the IK weight.
function jointDelta(current: number, delta: number, limits?: [number, number]) {
  const step = wrap(delta)
  if (!limits) return step
  const [lo, hi] = limits
  const target = current + step
  if (target >= lo && target <= hi) return step
  const alternate = target < lo ? target + 360 : target - 360
  const distance = (angle: number) => Math.abs(angle - clamp(angle, lo, hi))
  return distance(alternate) < distance(target) ? alternate - current : step
}
const arg = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x) / rad
export function evaluate(
  rig: Rig,
  values: Pose,
  time = 0,
  goals: Goal[] = [],
): State {
  const pose = { ...values }
  const root = transform(
    pose.x,
    pose.y,
    pose.angle,
    (pose.scale ?? 1) * (pose.scaleX ?? 1) * (pose.mirror ? -1 : 1),
    (pose.scale ?? 1) * (pose.scaleY ?? 1),
  )
  const world: State["world"] = Object.create(null),
    points: State["points"] = Object.create(null)
  const visiting = new Set<string>()
  function fk(n: string): Matrix {
    if (world[n]) return world[n]
    const b = rig.bones[n]
    if (!b || visiting.has(n)) throw Error("Missing or cyclic bone " + n)
    visiting.add(n)
    const parent = b.parent ? fk(b.parent) : root
    const angle = pose[n + ".angle"] ?? b.angle ?? 0
    const a = (pose[n + ".angle"] = b.limits
      ? clamp(angle, ...b.limits)
      : angle)
    const scale = pose[n + ".scale"] ?? b.scale ?? 1
    const m = (world[n] = multiply(
      parent,
      transform(
        pose[n + ".x"] ?? b.x,
        pose[n + ".y"] ?? b.y,
        a,
        scale,
        scale,
        b.pivot,
      ),
    ))
    if (!m.every(Number.isFinite)) throw Error("Invalid transform for " + n)
    points[n] = apply(m, b.pivot)
    visiting.delete(n)
    return m
  }
  function update() {
    for (const n in world) delete world[n]
    for (const n in rig.bones) fk(n)
    for (const [n, s] of Object.entries(rig.sockets ?? {}))
      points[n] = apply(fk(s.bone), s.point)
  }
  update()
  for (const g of goals) {
    const chain = rig.chains?.[g.chain]
    if (!chain) throw Error("Unknown chain " + g.chain)
    const { upper, lower, end } = chain
    const parent = rig.bones[upper].parent
    const space = parent ? world[parent] : root
    const [a, b, c, t] = [
      points[upper],
      points[lower],
      points[end],
      g.target,
    ].map((p) => local(space, p))
    const l = Math.hypot(b.x - a.x, b.y - a.y),
      m = Math.hypot(c.x - b.x, c.y - b.y)
    if (Math.min(l, m) < 1e-8) continue
    const distance = Math.hypot(t.x - a.x, t.y - a.y)
    const bend =
      ((g.bend ?? chain.bend ?? 1) *
        Math.acos(
          clamp((distance ** 2 - l * l - m * m) / (2 * l * m), -1, 1),
        )) /
      rad
    const theta =
      (distance < 1e-9 ? arg(a, b) : arg(a, t)) -
      Math.atan2(m * Math.sin(bend * rad), l + m * Math.cos(bend * rad)) / rad
    const weight = clamp(g.weight ?? 1)
    for (const [name, delta] of [
      [upper, theta - arg(a, b)],
      [lower, bend - (arg(b, c) - arg(a, b))],
    ] as const) {
      const k = name + ".angle"
      pose[k] += weight * jointDelta(pose[k], delta, rig.bones[name].limits)
    }
    update()
  }
  return { pose, world, points, time }
}

export function validateRig(rig: Rig) {
  const done = new Set<string>(),
    pending = new Set<string>()
  function visit(n: string) {
    if (done.has(n)) return
    if (!n || !Object.hasOwn(rig.bones, n)) throw Error("Unknown bone " + n)
    if (pending.has(n)) throw Error("Cyclic bone " + n)
    pending.add(n)
    const b = rig.bones[n]
    if (b.parent !== undefined) visit(b.parent)
    if (
      ![
        b.x ?? 0,
        b.y ?? 0,
        b.angle ?? 0,
        b.scale ?? 1,
        b.pivot?.x ?? 0,
        b.pivot?.y ?? 0,
        ...(b.limits ?? []),
      ].every(Number.isFinite) ||
      (b.limits && b.limits[0] > b.limits[1])
    )
      throw Error("Invalid transform or limits for " + n)
    pending.delete(n)
    done.add(n)
  }
  for (const n of Object.keys(rig.bones)) visit(n)
  for (const [name, s] of Object.entries(rig.sockets ?? {})) {
    if (done.has(name)) throw Error("Socket conflicts with bone " + name)
    visit(s.bone)
    if (s.point && ![s.point.x, s.point.y].every(Number.isFinite))
      throw Error("Invalid socket " + name)
  }
  for (const [name, c] of Object.entries(rig.chains ?? {})) {
    if (
      !done.has(c.upper) ||
      rig.bones[c.lower]?.parent !== c.upper ||
      rig.bones[c.end]?.parent !== c.lower
    )
      throw Error("Invalid two-link chain " + name)
  }
}
