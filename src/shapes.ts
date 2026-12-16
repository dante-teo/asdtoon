import { draw, placed, type Art } from "./art.js"
import type { Matrix, State } from "./rig.js"

export interface Paint {
  fill?: string
  stroke?: string
  strokeWidth?: number
  opacity?: number
}
type Position = { x?: number; y?: number }
function element(tag: string, attributes: object) {
  const attrs = Object.entries(attributes)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => {
      if (typeof v === "number" && !Number.isFinite(v))
        throw Error("Invalid " + k)
      return (
        (k === "strokeWidth" ? "stroke-width" : k) +
        '="' +
        String(v)
          .replaceAll("&", "&amp;")
          .replaceAll('"', "&quot;")
          .replaceAll("<", "&lt;") +
        '"'
      )
    })
  return "<" + tag + " " + attrs.join(" ") + "/>"
}
export const rect = (
  o: Paint &
    Position & { width: number; height: number; rx?: number; ry?: number },
) => element("rect", o)
export const circle = ({ x, y, ...o }: Paint & Position & { r: number }) =>
  element("circle", { cx: x, cy: y, ...o })
export const ellipse = ({
  x,
  y,
  ...o
}: Paint & Position & { rx: number; ry: number }) =>
  element("ellipse", { cx: x, cy: y, ...o })
export const path = (d: string, paint: Paint = {}) =>
  element("path", { d, ...paint })
export function group(...items: Art[]): Art {
  return (s) => items.map((item) => draw(item, s)).join("")
}
export function transformed(
  matrix: Matrix | ((s: State) => Matrix),
  art: Art,
): Art {
  return (s) =>
    placed(typeof matrix === "function" ? matrix(s) : matrix, draw(art, s))
}
