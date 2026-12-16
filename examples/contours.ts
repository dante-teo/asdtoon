import {
  createCharacter,
  createScene,
  path,
  group,
  transformed,
  transform,
  linear,
} from "asdtoon"
import { radial, contour, morph, resample } from "asdtoon/contours"
import { sheet } from "asdtoon/debug"

export const unit = radial(34, 60)
const wide = unit.map(({ x, y }) => ({ x: x * 1.4, y: y * 0.7 }))
const pentagon = resample(radial(42, 5), 60)
export const outline = morph(unit, { wide, polygon: pentagon })
const feature = morph(radial(5, 12), { stretch: radial(9, 12) })
export function contourFixture() {
  const actor = createCharacter({ bones: { origin: { x: 65, y: 56 } } })
  actor.parts.loop = {
    bone: "origin",
    art: group(
      (s) =>
        path(contour(outline(s.pose), 0.8), {
          stroke: "black",
          strokeWidth: 2,
          fill: "none",
        }),
      ...[-1, 1].map((sign, i) =>
        transformed(transform(sign * 15, 0), (s) =>
          path(contour(feature({ stretch: s.pose["feature" + i] ?? 0 }), 1), {
            fill: "#188a89",
          }),
        ),
      ),
    ),
  }
  actor.at(0).pose({ wide: 1, feature0: 1 }, { duration: 1, ease: linear })
  actor
    .at(0.6)
    .pose({ wide: 0, polygon: 1, feature1: 1 }, { duration: 1, ease: linear })
  return {
    actor,
    scene: createScene({ width: 130, height: 112, background: "white" }).add(
      actor,
    ),
  }
}
export const grid = () =>
  sheet(contourFixture().scene, [0, 0.3, 0.6, 0.8, 1.2, 1.6], 3)
