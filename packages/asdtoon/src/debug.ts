import {
  apply,
  type Character,
  type Scene,
  type Point,
  type Time,
  type Size,
} from "./index.js"
export function overlay(actor: Character, t: Time) {
  const { state: s, goals } = actor.inspect(t),
    { bones, sockets } = actor.rig(s.time)
  const line = (a: Point, b: Point, c: string) =>
    `<path d="M${a.x} ${a.y}L${b.x} ${b.y}" stroke="${c}" stroke-width="2"/>`
  const dot = (p: Point, name: string, c: string) =>
    `<circle cx="${p.x}" cy="${p.y}" r="4" fill="${c}"/><text x="${p.x + 5}" y="${p.y}" font-size="12">${name.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</text>`
  const points = Object.values(s.points),
    x = points.map((p) => p.x),
    y = points.map((p) => p.y)
  return (
    (points.length
      ? `<rect x="${Math.min(...x)}" y="${Math.min(...y)}" width="${Math.max(...x) - Math.min(...x)}" height="${Math.max(...y) - Math.min(...y)}" fill="none" stroke="#ff5465"/>`
      : "") +
    Object.entries(bones)
      .map(([n, b]) => {
        const p = s.points[n],
          m = s.world[n],
          a = b.pivot ?? { x: 0, y: 0 }
        return (
          (b.parent ? line(p, s.points[b.parent], "#0ee") : "") +
          line(p, apply(m, { ...a, x: a.x + 16 }), "red") +
          line(p, apply(m, { ...a, y: a.y + 16 }), "green") +
          dot(p, n, "#0ee")
        )
      })
      .join("") +
    Object.keys(sockets ?? {})
      .map((n) => dot(s.points[n], n, "gold"))
      .join("") +
    goals.map((g) => dot(g.target, g.name, "magenta")).join("")
  )
}
export function sheet(
  scene: Scene,
  times: readonly Time[],
  columns = 4,
  size: Size = scene.options,
) {
  if (!Number.isInteger(columns) || columns < 1 || !times.length)
    throw Error("Expected positive columns and samples")
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${columns * size.width}" height="${Math.ceil(times.length / columns) * size.height}">` +
    times
      .map(
        (t, i) =>
          `<g transform="translate(${(i % columns) * size.width} ${Math.floor(i / columns) * size.height})">${scene.renderSVG(t, size, "sample" + i)}</g>`,
      )
      .join("") +
    "</svg>"
  )
}
