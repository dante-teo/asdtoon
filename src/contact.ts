import { clamp } from "./time.js"
import { apply, transform, origin, type Matrix, type Point } from "./rig.js"

export type StrokeKey = Point & { time: number }

export function surfaceStroke(
  surface: Matrix | ((time: number) => Matrix),
  path: readonly StrokeKey[],
  { tip = origin, angle = 0 }: { tip?: Point; angle?: number } = {},
) {
  if (path.length < 2) throw Error("Expected at least two stroke keys")
  const keys = path.map(({ x, y, time }, i) => {
    if (
      ![x, y, time].every(Number.isFinite) ||
      time < 0 ||
      (i && time <= path[i - 1].time)
    )
      throw Error("Expected finite stroke coordinates and increasing times")
    return { x, y, time }
  })
  if (![tip.x, tip.y, angle].every(Number.isFinite))
    throw Error("Invalid tool transform")
  const start = keys[0].time,
    finish = keys[keys.length - 1].time

  function sample(time: number) {
    if (!Number.isFinite(time) || time < 0) throw Error("Invalid stroke time")
    const page = typeof surface === "function" ? surface(time) : surface
    if (!page.every(Number.isFinite)) throw Error("Invalid surface transform")
    let lo = 0,
      hi = keys.length - 1
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2)
      if (keys[mid].time < time) lo = mid
      else hi = mid
    }
    const a = keys[lo],
      b = keys[hi]
    const u = clamp((time - a.time) / (b.time - a.time))
    const point = {
      x: a.x * (1 - u) + b.x * u,
      y: a.y * (1 - u) + b.y * u,
    }
    const contact = apply(page, point)
    const tool = transform(contact.x, contact.y, angle, 1, 1, tip)
    return {
      page,
      point,
      contact,
      tool,
      down: time >= start && time <= finish,
      ink(): Point[] {
        if (time < start) return []
        if (time === start) return [point]
        const prefix = keys.slice(0, hi).map(({ x, y }) => ({ x, y }))
        prefix.push(point)
        return prefix
      },
    }
  }
  return {
    sample,
    grip:
      (offset: Point = origin) =>
      (time: number) =>
        apply(sample(time).tool, offset),
  }
}
