import { anchor, type Anchor, type Outline } from "./art.js"
import type { Point, State } from "./rig.js"
import { path } from "./shapes.js"
import { clamp, smooth } from "./time.js"

export interface DeformableLimb {
  from: Anchor
  through: Anchor
  to: Anchor
  width: number
  fill: string
  outline?: Outline
  crease?: boolean
}

interface Stroke {
  lineCap: "round" | "butt"
  d: string
  color: string
  width: number
}

function between(p: Point, q: Point, t: number) {
  return [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t].join(" ")
}

function foldGeometry(a: Point, e: Point, h: Point, r: number, ink: number) {
  const u = Math.hypot(a.x - e.x, a.y - e.y)
  const v = Math.hypot(h.x - e.x, h.y - e.y)
  if (!u || !v || !r) return { overlap: 0 }
  const ux = (a.x - e.x) / u,
    uy = (a.y - e.y) / u
  const vx = (h.x - e.x) / v,
    vy = (h.y - e.y) / v
  const dot = clamp(ux * vx + uy * vy, -1, 1)
  const sign = Math.sign(vx * uy - vy * ux)

  const cot = Math.sqrt((1 + dot) / (1 - dot))
  const overlap = Math.min(v + r + ink / 2, (r + ink / 2) * cot)
  if (!sign || dot === 1) return { overlap }
  const along = r * cot
  const fold =
    smooth(clamp((dot + 0.8) / 1.15)) *
    smooth(clamp((Math.min(u, v) - along) / r))
  if (fold <= 0.01) return { overlap }
  const point = (t: number, n: number) =>
    [e.x + vx * t - vy * sign * n, e.y + vy * t + vx * sign * n].join(" ")
  const length = 0.75 * r * fold
  const start = point(along + r / 8, r)
  const control = point(along - length / 2, r)
  const end = point(along - length, r - 0.46 * length)
  return { overlap, mark: `M${start} Q${control} ${end}` }
}

function svg(lines: Stroke[]) {
  return (
    '<g stroke-linecap="round" stroke-linejoin="round">' +
    lines
      .map(({ d, color, width, lineCap }) => {
        const body = path(d, {
          fill: "none",
          stroke: color,
          strokeWidth: width,
        })
        return lineCap === "butt"
          ? `<g stroke-linecap="butt">${body}</g>`
          : body
      })
      .join("") +
    "</g>"
  )
}

export function deformableLimb({
  from,
  through,
  to,
  width,
  fill,
  outline,
  crease = true,
}: DeformableLimb) {
  if (!Number.isFinite(width) || width <= 0) throw Error("Invalid limb width")
  if (outline && (!Number.isFinite(outline.width) || outline.width < 0))
    throw Error("Invalid outline width")

  function geometry(s: State) {
    const shoulder = anchor(s, from)
    const elbow = anchor(s, through)
    const hand = anchor(s, to)
    const scale = Math.abs(s.pose.scale ?? 1)
    const diameter = width * scale
    const ink = (outline?.width ?? 0) * scale
    const border =
      outline && ink
        ? { color: outline.color, width: diameter + 2 * ink }
        : undefined
    const upper = (t: number) => between(shoulder, elbow, t)
    const split = 0.68
    const bendStart = 0.76
    function back(): Stroke[] {
      const d = `M${shoulder.x} ${shoulder.y} L${upper(split)}`
      const lines: Stroke[] = []
      if (border) lines.push({ ...border, d, lineCap: "round" })
      lines.push({ color: fill, width: diameter, d, lineCap: "round" })
      return lines
    }

    function front(): Stroke[] {
      const length = Math.hypot(hand.x - elbow.x, hand.y - elbow.y)
      const run = length ? Math.min(0.36, (0.625 * diameter) / length) : 0
      const exit = between(elbow, hand, run)
      const entry = upper(bendStart)
      const end = `L${hand.x} ${hand.y}`
      const bend = `Q${elbow.x} ${elbow.y} ${exit} ${end}`
      const dx = elbow.x - shoulder.x,
        dy = elbow.y - shoulder.y
      const upperLength = Math.hypot(dx, dy)
      const lines: Stroke[] = []
      const radius = (diameter + ink) / 2
      const { overlap, mark } = foldGeometry(shoulder, elbow, hand, radius, ink)

      const start = upperLength
        ? Math.max(
            0,
            Math.min(
              split,
              bendStart - 1.5 / upperLength,
              1 - overlap / upperLength,
            ),
          )
        : 0
      const turn = `M${upper(start)} L${entry} ${bend}`
      const tip = `M${length ? exit : upper(0.99)} ${end}`
      function stroke(d: string, color: string, width: number) {
        lines.push({ d, color, width, lineCap: start ? "butt" : "round" })

        if (start) lines.push({ d: tip, color, width, lineCap: "round" })
      }
      if (border) {
        if (start) {
          const side = (sign: number) => {
            const x = shoulder.x - ((sign * dy) / upperLength) * radius
            const y = shoulder.y + ((sign * dx) / upperLength) * radius
            return `M${x + start * dx} ${y + start * dy} L${x + bendStart * dx} ${y + bendStart * dy}`
          }
          lines.push({
            d: side(-1) + side(1),
            color: border.color,
            width: ink,
            lineCap: "butt",
          })
        }
        stroke(start ? `M${entry} ${bend}` : turn, border.color, border.width)
      }
      stroke(turn, fill, diameter)
      if (border && crease && mark) {
        lines.push({
          d: mark,
          color: border.color,
          width: ink * 0.9,
          lineCap: "round",
        })
      }
      return lines
    }
    return { back, front }
  }
  return {
    strokes: (s: State) => {
      const { back, front } = geometry(s)
      return { back: back(), front: front() }
    },
    back: (s: State) => svg(geometry(s).back()),
    front: (s: State) => svg(geometry(s).front()),
  }
}
