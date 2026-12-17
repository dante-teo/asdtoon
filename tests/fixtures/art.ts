import {
  createCharacter,
  createScene,
  limb,
  clipped,
  rect,
  circle,
  type Design,
} from "asdtoon"
import { probe, top } from "../../examples/occlusion.js"
const now = { duration: 0 }
export function outline(ink: { color: string; width: number }) {
  const design: Design = {
    bones: { a: { x: 20, y: 20 }, b: { x: 65, y: 20 }, c: { x: 65, y: 70 } },
    parts: {},
  }
  const o = {
    from: "a",
    through: "b",
    to: "c",
    width: [24, 20, 14],
    fill: "red",
    outline: ink,
  }
  return { design, o }
}
export function swingingScene() {
  const a = createCharacter({
    bones: { root: { x: 30, y: 20 }, tip: { parent: "root", y: 60 } },
    parts: {
      line: { art: limb({ from: "root", to: "tip", width: 10, fill: "red" }) },
    },
  })
  a.at(0).pose({ "root.angle": 120 }, { duration: 15 })
  a.attach("block", {
    anchor: "tip",
    orientation: "gravity",
    swing: {},
    art: '<rect width="10" height="15"/>',
  })
  return { a, scene: createScene({ width: 160, height: 90 }).add(a) }
}
export function clippedActor() {
  const actor = createCharacter({
    bones: { axis: { x: 12, y: 12 } },
    gaze: { bone: "axis" },
    parts: {
      panel: {
        art: clipped(
          "edge",
          '<rect width="20" height="20"/>',
          '<circle data-test="asd0_text" cx="20" cy="20" r="10"/>',
        ),
      },
    },
  })
  actor.at(0).lookAt({ x: 100, y: 12 }, now)
  return actor
}
export function trimmed() {
  const { a, scene } = probe({
    ...top,
    trim: rect({ x: -60, y: -97, width: 120, height: 110, fill: "red" }),
    depth: { L: (s) => (s.time < 2 ? 5 : 3), R: 4 },
  })
  a.attach("band", { anchor: "handL", art: circle({ r: 4, fill: "blue" }) })
  return { a, scene }
}
