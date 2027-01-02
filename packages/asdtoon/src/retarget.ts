import { boneOrder, wrap } from "./bones.js"
import type { Point, Rig } from "./rig.js"
import { clamp, type Pose } from "./time.js"

export type Landmarks = Readonly<
  Record<string, (Point & { confidence?: number }) | undefined>
>
export interface BoneBinding {
  from: string
  to: string
  axis?: number
}

function measuredAngles(
  frames: readonly Landmarks[],
  binding: BoneBinding,
  radius: number,
  minConfidence: number,
) {
  const { axis = 0 } = binding
  if (!Number.isFinite(axis)) throw Error("Invalid bone axis")
  const directions = frames.map((frame) => {
    const a = frame[binding.from],
      b = frame[binding.to]
    if (!a || !b) return
    const weight = Math.min(a.confidence ?? 1, b.confidence ?? 1)
    const dx = b.x - a.x,
      dy = b.y - a.y,
      length = Math.hypot(dx, dy)
    if (
      !Number.isFinite(length) ||
      length < 1e-6 ||
      !(weight >= minConfidence && weight <= 1)
    )
      return
    return { x: (dx / length) * weight, y: (dy / length) * weight }
  })
  return directions.map((direction, i) => {
    if (!direction) return
    let x = 0,
      y = 0
    const first = Math.max(0, i - radius)
    const last = Math.min(frames.length - 1, i + radius)
    for (let j = first; j <= last; j++) {
      const point = directions[j]
      if (!point) continue
      const w = radius + 1 - Math.abs(j - i)
      x += w * point.x
      y += w * point.y
    }
    if (Math.hypot(x, y) > 1e-8)
      return (Math.atan2(y, x) * 180) / Math.PI - axis
  })
}

function fillGaps(angles: (number | undefined)[], maxGap: number) {
  let last = -1
  angles.forEach((angle, i) => {
    if (angle === undefined) return
    const span = i - last
    if (last >= 0 && span > 1 && span - 1 <= maxGap) {
      const start = angles[last]!
      const step = wrap(angle - start)
      for (let j = last + 1; j < i; j++)
        angles[j] = start + (step * (j - last)) / span
    }
    last = i
  })
}

export function retargetMotion(
  rig: Rig,
  frames: readonly Landmarks[],
  bindings: Readonly<Record<string, BoneBinding>>,
  { radius = 1, minConfidence = 0.5, maxGap = 3 } = {},
): Pose[] {
  if (
    !Number.isSafeInteger(radius) ||
    radius < 0 ||
    !Number.isSafeInteger(maxGap) ||
    maxGap < 0 ||
    !(minConfidence >= 0 && minConfidence <= 1)
  )
    throw Error("Invalid tracking options")
  const order = boneOrder(rig, Object.keys(bindings))
  const poses: Pose[] = frames.map(() => ({}))
  const world = new Map<string, number[]>()
  for (const name of order) {
    const bone = rig.bones[name]
    const binding = Object.hasOwn(bindings, name) ? bindings[name] : undefined
    const angles = binding
      ? measuredAngles(frames, binding, radius, minConfidence)
      : frames.map(() => undefined)
    fillGaps(angles, maxGap)
    const parent = bone.parent ? world.get(bone.parent) : undefined
    const rest = bone.limits
      ? clamp(bone.angle ?? 0, ...bone.limits)
      : (bone.angle ?? 0)
    const channel = name + ".angle"
    let previous = rest
    const worldAngles = angles.map((angle, i) => {
      const base = parent?.[i] ?? 0
      if (angle === undefined) {
        previous = rest
        return base + rest
      }
      let local = previous + wrap(angle - base - previous)
      if (bone.limits) {
        const [lo, hi] = bone.limits
        const middle = (lo + hi) / 2
        if (local < lo || local > hi)
          local = clamp(middle + wrap(local - middle), lo, hi)
      }
      previous = local
      poses[i][channel] = local
      return base + local
    })
    world.set(name, worldAngles)
  }
  return poses
}
