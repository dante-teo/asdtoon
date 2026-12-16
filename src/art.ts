import {
  apply,
  local as inversePoint,
  type State,
  type Point,
  type Matrix,
} from "./rig.js"
export type Art = string | ((state: State) => string)

export type Anchor = string | { from: string; to: string; at: number }
export function anchor(s: State, a: Anchor): Point {
  if (typeof a === "string") {
    if (!s.points[a]) throw Error("Unknown joint " + a)
    return s.points[a]
  }
  if (!Number.isFinite(a.at)) throw Error("Expected finite anchor fraction")
  const p = anchor(s, a.from),
    q = anchor(s, a.to)
  return { x: p.x + (q.x - p.x) * a.at, y: p.y + (q.y - p.y) * a.at }
}
export const draw = (art: Art, s: State) =>
  typeof art === "string" ? art : art(s)
export const placed = (m: Matrix, svg: string) =>
  '<g transform="matrix(' + m.join(" ") + ')">' + svg + "</g>"
export interface Surface {
  fill: string
  shape: Art
  contour?: Art
  bone?: string
}
export interface Outline {
  color: string
  width: number
}
const scale = (s: State) => Math.abs(s.pose.scale ?? 1)
// Paint all borders underneath all opaque interiors. Shapes inherit paint.
export function silhouette(outline: Outline, ...pieces: Surface[]): Art {
  if (!Number.isFinite(outline.width) || outline.width < 0)
    throw Error("Invalid outline width")
  return (s) => {
    const layers = pieces.map(({ shape, contour, bone, fill }) => {
      const svg = draw(shape, s),
        m = bone ? s.world[bone] : undefined
      if (bone && !m) throw Error("Unknown surface bone " + bone)
      const width =
        (2 * outline.width * scale(s)) / (m ? Math.hypot(m[0], m[1]) || 1 : 1)
      const paint = (color: string, stroke: string, w: number) => {
        const g =
          '<g fill="' +
          color +
          '" stroke="' +
          stroke +
          '" stroke-width="' +
          w +
          '">' +
          (w && contour ? draw(contour, s) : svg) +
          "</g>"
        return m ? placed(m, g) : g
      }
      return [
        width
          ? paint(contour ? "none" : outline.color, outline.color, width)
          : "",
        paint(fill, "none", 0),
      ]
    })
    return layers.map((l) => l[0]).join("") + layers.map((l) => l[1]).join("")
  }
}
export interface Limb {
  from: Anchor
  through?: Anchor | Anchor[]
  to: Anchor
  width: number | readonly number[]
  fill: string
  outline?: Outline
  openStart?: boolean
  connection?: "continuous" | "segmented"
}
// External tangents of adjacent discs form a tapered capsule. A contained
// disc contributes no tangent, including when joints coincide.
export function segments(o: Limb): Surface[] {
  const nodes = [
    o.from,
    ...(o.through === undefined
      ? []
      : Array.isArray(o.through)
        ? o.through
        : [o.through]),
    o.to,
  ]
  const w = o.width,
    widths = typeof w === "number" ? nodes.map(() => w) : w
  if (
    widths.length !== nodes.length ||
    widths.some((w) => !(w > 0 && Number.isFinite(w)))
  )
    throw Error("Expected one positive width per joint")
  return nodes.slice(1).map((end, i) => {
    const capsule =
      (open: boolean): Art =>
      (s) => {
        const a = anchor(s, nodes[i]),
          b = anchor(s, end),
          r = (widths[i] * scale(s)) / 2,
          h = (widths[i + 1] * scale(s)) / 2
        const x = b.x - a.x,
          y = b.y - a.y,
          d = Math.hypot(x, y)
        const disc = (p: Point, r: number) =>
          `<circle cx="${p.x}" cy="${p.y}" r="${r}"/>`
        if (d <= Math.abs(r - h))
          return r >= h ? (open ? "" : disc(a, r)) : disc(b, h)
        const theta = Math.atan2(y, x),
          alpha = Math.acos((r - h) / d)
        const point = (p: Point, r: number, k: number) =>
          [
            p.x + r * Math.cos(theta + k * alpha),
            p.y + r * Math.sin(theta + k * alpha),
          ].join(" ")
        return `<path d="M${point(a, r, -1)} L${point(b, h, -1)} A${h} ${h} 0 ${+(h > r)} 1 ${point(b, h, 1)} L${point(a, r, 1)}${open ? "" : ` A${r} ${r} 0 ${+(r > h)} 1 ${point(a, r, -1)} Z`}"/>`
      }
    return {
      fill: o.fill,
      shape: capsule(false),
      contour: o.openStart && i === 0 ? capsule(true) : undefined,
    }
  })
}
export function limb(o: Limb): Art {
  const parts = segments(o),
    ink = o.outline ?? { color: o.fill, width: 0 }
  if (o.connection !== "segmented") return silhouette(ink, ...parts)
  const separate = parts.map((p) => silhouette(ink, p))
  return (s) => separate.map((a) => draw(a, s)).join("")
}
export interface Vertex extends Point {
  weights: Record<string, number>
}
export type PathCommand =
  | readonly ["M" | "L", Vertex]
  | readonly ["Q", Vertex, Vertex]
  | readonly ["C", Vertex, Vertex, Vertex]
  | readonly ["Z"]
// Bind once using scene coordinates from a rest snapshot. The same mapping
// works for curve controls, textile seams and arbitrary procedural vertices.
export function bindVertex(rest: State, v: Vertex): (s: State) => Point {
  const entries = Object.entries(v.weights)
  const total = entries.reduce((sum, [, w]) => sum + w, 0)
  if (!Number.isFinite(total) || total <= 0 || entries.some(([, w]) => w < 0))
    throw Error("Expected nonnegative weights with positive sum")
  const bindings = entries.map(([name, w]) => {
    const m = rest.world[name]
    if (!m || Math.abs(m[0] * m[3] - m[1] * m[2]) < 1e-12)
      throw Error("Missing or singular bind bone " + name)
    return { name, w: w / total, p: inversePoint(m, v) }
  })
  return (state) => {
    let x = 0,
      y = 0
    for (const b of bindings) {
      if (!state.world[b.name])
        throw Error("Missing deformation bone " + b.name)
      const p = apply(state.world[b.name], b.p)
      x += b.w * p.x
      y += b.w * p.y
    }
    return { x, y }
  }
}
export function skinPath(rest: State, commands: readonly PathCommand[]): Art {
  const path = commands.map(([op, ...vertices]) => ({
    op,
    points: vertices.map((v) => bindVertex(rest, v)),
  }))
  return (s) =>
    '<path d="' +
    path
      .map(
        ({ op, points }) =>
          op +
          points
            .map((fn) => {
              const p = fn(s)
              return p.x + " " + p.y
            })
            .join(" "),
      )
      .join(" ") +
    '"/>'
}
/** Clip two fragments in the same coordinate system. Use a unique id per actor. */
export function clipped(id: string, boundary: Art, art: Art): Art {
  if (!/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(id)) throw Error("Invalid clip id")
  return (s) =>
    `<defs><clipPath id="${id}">${draw(boundary, s)}</clipPath></defs><g clip-path="url(#${id})">${draw(art, s)}</g>`
}
