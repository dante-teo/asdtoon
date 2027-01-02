import type { Point } from "./rig.js"

export interface BodySection {
  y: number
  width: number
  depth: number
  yaw: number
  x?: number
  roll?: number
  forward?: number
}

export function turnBody(sections: readonly BodySection[]) {
  const rad = Math.PI / 180
  const rows = sections.map(
    ({ y, width, depth, yaw, x = 0, roll = 0, forward = 0 }, i) => {
      if (
        ![x, y, width, depth, yaw, roll, forward].every(Number.isFinite) ||
        width <= 0 ||
        depth <= 0 ||
        (i && y <= sections[i - 1].y)
      )
        throw Error(
          "Expected positive body dimensions and increasing section heights",
        )
      return { x, y, width, depth, yaw, roll, forward }
    },
  )
  if (rows.length < 2) throw Error("Expected at least two body sections")

  function section(height: number) {
    if (!Number.isFinite(height)) throw Error("Invalid section height")
    const y = Math.max(rows[0].y, Math.min(rows[rows.length - 1].y, height))
    let i = 1
    while (rows[i].y < y) i++
    const a = rows[i - 1],
      b = rows[i],
      t = (y - a.y) / (b.y - a.y)
    const mix = (l: number, r: number) => l + (r - l) * t
    const yaw = mix(a.yaw, b.yaw) * rad,
      roll = mix(a.roll, b.roll) * rad
    const w = mix(a.width, b.width) / 2,
      d = mix(a.depth, b.depth) / 2
    const rollX = Math.cos(roll),
      rollY = Math.sin(roll)
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const forward = mix(a.forward, b.forward)
    const center = mix(a.x, b.x) + forward * s
    const radius = Math.hypot(w * c, d * s)
    function outline(u: number): Point {
      if (!Number.isFinite(u)) throw Error("Invalid outline coordinate")
      return {
        x: center + radius * u * rollX,
        y: y + radius * u * rollY,
      }
    }
    function surface(longitude: number) {
      const angle = longitude * rad
      const sin = Math.sin(angle),
        cos = Math.cos(angle)
      const x = w * sin,
        z = d * cos
      return {
        ...outline((x * c + z * s) / radius),
        depth: (z + forward) * c - x * s,
        visible: (cos * c) / d - (sin * s) / w > 1e-12,
      }
    }
    return { outline, surface, radius }
  }
  return section
}
