import { draw, placed, type Art } from "./art.js"
import { transform, type State, type Point } from "./rig.js"
import { clamp } from "./time.js"

export type Feature = Art
export interface Eye extends Point {
  blink?: boolean
  track?: boolean
  art?: Art
  range?: Partial<Point>
  white?: Feature
  pupil?: Feature
  lid?: Feature
  brow?: Feature
  browY?: number
}
export interface Face {
  map?: (pose: Readonly<State["pose"]>) => State["pose"]
  L?: Eye | false
  R?: Eye | false
  ink?: string
  mouth?: Feature
  mouthAt?: Point
  cheek?: Feature
}
const group = (x: number, y: number, art: string, angle = 0, sx = 1, sy = 1) =>
  placed(transform(x, y, angle, sx, sy), art)
export function faceRig(o: Face = {}): Art {
  return (s) => {
    if (o.map) s = { ...s, pose: { ...s.pose, ...o.map(s.pose) } }
    const p = s.pose,
      c = o.ink ?? "#302036"
    const curve = (d: string, w = 4) =>
      `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`
    const eyes = (["L", "R"] as const)
      .map((side, i) => {
        const sign = i ? 1 : -1,
          e = o[side] ?? { x: sign * 24, y: 0 }
        if (!e) return ""
        if (e.art !== undefined) return group(e.x, e.y, draw(e.art, s))
        const value = (k: string) => (p[k] ?? 0) + (p[k + side] ?? 0)
        const lid =
          e.blink === false
            ? 1
            : clamp(
                (1 + value("wide") - value("squint")) *
                  (1 - clamp(value("blink"))),
                0,
                2,
              )
        const pupil = group(
          e.track === false
            ? 0
            : clamp(value("gazeX"), -1, 1) * (e.range?.x ?? 5),
          e.track === false
            ? 0
            : clamp(value("gazeY"), -1, 1) * (e.range?.y ?? 4),
          draw(
            e.pupil ??
              `<ellipse rx="6" ry="9" fill="${c}"/><circle cx="-2" cy="-4" r="2" fill="white"/>`,
            s,
          ),
        )
        const eye =
          lid < 0.06
            ? draw(e.lid ?? curve("M-10 0Q0 5 10 0"), s)
            : group(
                0,
                0,
                draw(e.white ?? '<ellipse rx="12" ry="15" fill="white"/>', s) +
                  pupil,
                0,
                1,
                lid,
              )
        const brow = group(
          0,
          (e.browY ?? -23) + value("brow") + sign * value("asym") * 7,
          draw(
            e.brow ?? curve("M-10 0Q0 " + (-5 + value("curve")) + " 10 0"),
            s,
          ),
          value("browAngle") - sign * value("slope") * 25,
        )
        return group(
          e.x,
          e.y,
          eye +
            brow +
            `<g opacity="${clamp(value("blush"))}">${group(sign * 10, 18, draw(o.cheek ?? '<ellipse rx="12" ry="6" fill="#ef7373"/>', s))}</g>`,
        )
      })
      .join("")
    const smile = p.smile ?? 0,
      open = Math.max(0, p.open ?? 0),
      m = o.mouthAt ?? { x: 0, y: 25 }
    return (
      eyes +
      group(
        m.x,
        m.y,
        draw(
          o.mouth ??
            `<path d="M-13 0 Q0 ${17 * smile} 13 ${p.smirk ?? 0} Q0 ${17 * smile + open * 36} -13 0Z" fill="${c}" stroke="${c}" stroke-width="4"/>`,
          s,
        ),
      )
    )
  }
}
