import {
  createCharacter,
  createScene,
  segments,
  silhouette,
  skinPath,
  type Design,
} from "asdtoon"
import { sheet } from "asdtoon/debug"
export function geometryActor() {
  const design: Design = {
    bones: {
      base: { x: 48, y: 68 },
      hinge: { parent: "base", x: 52 },
      tip: { parent: "hinge", x: 52 },
    },
    parts: {},
    views: { reverse: { offsets: { mirror: 1, x: 210 } } },
  }
  const a = createCharacter(design)
  const rest = a.evaluate(0)
  const outline = { color: "#222", width: 2 }
  const bar = {
    from: "base",
    through: "hinge",
    to: "tip",
    width: [24, 20, 14],
    fill: "#aaa",
  }
  a.parts.bar = {
    art: silhouette(
      outline,
      {
        bone: "base",
        shape: '<rect x="-25" y="-25" width="40" height="50"/>',
        fill: "#aaa",
      },
      ...segments(bar),
    ),
  }
  const panel = skinPath(rest, [
    ["M", { x: 49, y: 60, weights: { base: 1 } }],
    [
      "Q",
      { x: 103, y: 55, weights: { base: 1, hinge: 1 } },
      { x: 133, y: 62, weights: { hinge: 1 } },
    ],
    ["L", { x: 133, y: 74, weights: { hinge: 1 } }],
    [
      "Q",
      { x: 103, y: 81, weights: { base: 1, hinge: 1 } },
      { x: 49, y: 76, weights: { base: 1 } },
    ],
    ["Z"],
  ])
  a.wear({
    parts: {
      panel: {
        art: silhouette(outline, { shape: panel, fill: "#71d4cb" }),
        z: 1,
      },
    },
  })
  a.attach("rect", {
    anchor: "tip",
    orientation: "gravity",
    swing: {},
    art: '<rect x="-8" width="16" height="22" fill="#bd4848"/>',
  })
  a.at(0).pose({ "hinge.angle": -65 }, { duration: 1 })
  a.at(1.8).turnTo("reverse")
  return a
}
export function fixture(a = geometryActor()) {
  return createScene({ width: 210, height: 120, background: "white" }).add(a)
}
export const samples = () => sheet(fixture(), [0, 0.5, 1, 1.7], 4)
