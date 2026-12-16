import {
  createCharacter,
  humanoidRig,
  shirt,
  createScene,
  rect,
  circle,
  type Shirt,
} from "asdtoon"
import { sheet } from "asdtoon/debug"
export const top: Shirt = {
  torso: rect({ x: -50, y: -98, width: 100, height: 105, rx: 18 }),
  fill: "white",
  skin: "#ffd2b8",
  outline: { color: "#27253e", width: 3 },
  sleeves: { L: 1.7, R: 1.7 },
}
export function probe(options: Shirt = top) {
  const a = createCharacter(humanoidRig())
  a.at(0).pose({ x: 155, y: 245 }, { duration: 0 })
  a.at(0.1).reach("armL", { x: 190, y: 181 }, { duration: 0.4 })
  a.wear(shirt(options))
  const scene = createScene({
    width: 310,
    height: 360,
    background: "#dde1e4",
  }).add(a)
  return { a, scene }
}
export function checks() {
  const { a, scene } = probe({
    ...top,
    trim: rect({ x: -46, y: -70, width: 92, height: 16, fill: "#26b9bc" }),
    depth: { L: 4 },
  })
  a.parts.disk = {
    bone: "head",
    z: 1,
    art: circle({ y: -39, r: 35, fill: "#999" }),
  }
  a.attach("band", {
    anchor: "handL",
    art: rect({ x: -13, y: -4, width: 26, height: 8, fill: "#aa328c" }),
  })
  a.at(0.7).release("armL", { duration: 0.3 })
  const poses = [
    [90, 0, -90, 0],
    [135, 0, -135, 0],
    [60, 105, -20, 0],
    [-10, -85, 10, 85],
    [10, -110, -20, 0],
    [40, 110, -80, 0],
  ]
  poses.forEach(([l, f, r, g], i) =>
    a
      .at(i + 1)
      .pose(
        {
          "armL.angle": l,
          "foreL.angle": f,
          "armR.angle": r,
          "foreR.angle": g,
        },
        { duration: 0.5 },
      ),
  )
  a.at(7).pose({ mirror: 1 }, { duration: 0 })
  a.at(8)
    .pose({ mirror: 0 }, { duration: 0 })
    .reach("armL", { x: 155, y: 112 }, { duration: 0.5 })
  return sheet(
    scene,
    [
      0, 0.25, 0.35, 0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.2, 6.5, 7, 8.12, 8.25, 8.4,
      8.5,
    ],
    4,
    { width: 460, height: 340 },
  )
    .replaceAll('viewBox="0 0 310 360"', 'viewBox="-75 10 460 340"')
    .replaceAll(
      '<rect width="100%" height="100%"',
      '<rect x="-75" y="10" width="460" height="340"',
    )
}
