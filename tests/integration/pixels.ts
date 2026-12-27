import { test } from "node:test"
import assert from "node:assert/strict"
import { Resvg } from "@resvg/resvg-js"
import {
  createCharacter,
  createScene,
  limb,
  deformableLimb,
  silhouette,
  segments,
  apply,
} from "asdtoon"
import { sheet } from "asdtoon/debug"
import { samples } from "../../examples/geometry.js"
import { probe } from "../../examples/occlusion.js"
import {
  outline,
  swingingScene,
  clippedActor,
  trimmed,
} from "../fixtures/art.js"
const raster = (svg: string) =>
  new Resvg(svg, { font: { loadSystemFonts: false } }).render()

const ink = { color: "black", width: 3 }
const now = { duration: 0 }
test("continuous outline suppresses inner strokes at the elbow and shared shoulder", () => {
  const { design, o } = outline(ink)
  const sample = (art: ReturnType<typeof limb>) => {
    const a = createCharacter(design)
    a.parts.limb = { art }
    const rgba = raster(
      createScene({ width: 100, height: 100 }).add(a).renderSVG(0),
    ).pixels
    return (x: number, y: number) => rgba[(100 * y + x) * 4]
  }
  const joined = sample(
    silhouette(
      ink,
      { bone: "a", shape: '<circle r="16"/>', fill: "red" },
      ...segments(o),
    ),
  )
  for (let x = 20; x <= 65; x++) assert.equal(joined(x, 20), 255)
  for (let y = 20; y <= 70; y++) assert.equal(joined(65, y), 255)
  assert.equal(sample(limb({ ...o, connection: "segmented" }))(54, 20), 0)
})
test("debug sheet raster height", () => {
  const { scene } = swingingScene()
  const svg = sheet(scene, [0, 2, 4, 6], 2, { width: 320, height: 180 })
  assert.equal(raster(svg).height, 360)
})
test("geometry sheet raster width", () => {
  assert.equal(raster(samples()).width, 840)
})
test("clip boundaries in both raster cells", () => {
  const actor = clippedActor()
  actor.at(1).tiltHead(90, now)
  const svg = sheet(
    createScene({ width: 40, height: 40 }).add(actor),
    [0, 1],
    2,
  )
  const rgba = raster(svg).pixels
  for (const x of [0, 40]) {
    assert.equal(rgba[(80 * 17 + x + 17) * 4 + 3], 255)
    assert.equal(rgba[(80 * 17 + x + 22) * 4 + 3], 0)
  }
})
function pixels(svg: string) {
  const { pixels, width } = raster(svg)
  return (x: number, y: number) =>
    pixels
      .subarray((width * y + x) * 4, (width * y + x) * 4 + 3)
      .toString("hex")
}
test("reported reach retains skin, sleeve contour and unbroken shoulder", () => {
  const { scene, a } = probe()
  const rest = pixels(scene.renderSVG(0))
  for (let y = 160; y < 210; y++) assert.equal(rest(111, y), "ffffff")
  const end = pixels(scene.renderSVG(1))
  assert.equal(end(195, 174), "ffd2b8")
  assert.equal(end(170, 202), "ffffff")
  assert.ok(
    Array.from({ length: 50 }, (_, i) => end(170, 178 + i)).filter(
      (c) => c === "27253e",
    ).length >= 3,
  )
  a.at(2).pose({ mirror: 1 }, now)
  a.at(2)
    .release("armL", now)
    .pose(
      {
        "armL.angle": a.evaluate(1).pose["armL.angle"],
        "foreL.angle": a.evaluate(1).pose["foreL.angle"],
      },
      now,
    )
  assert.equal(pixels(scene.renderSVG(2))(114, 174), "ffd2b8")
})
test("trim remains below the wrist at intermediate times and after depth changes", () => {
  const { a, scene } = trimmed()
  for (const t of [0.31, 0.34, 0.38, 0.41, 0.46, 0.5, 1]) {
    const p = a.evaluate(t).points.handL
    const rgb = pixels(scene.renderSVG(t))
    assert.equal(rgb(Math.round(p.x), Math.round(p.y)), "0000ff")
    const finger = apply(a.evaluate(t).world.handL, { x: 0, y: 14 })
    assert.equal(rgb(Math.round(finger.x), Math.round(finger.y)), "ffd2b8")
  }
})

test("deformable strokes join without a seam and can straddle a foreground layer", () => {
  const arm = deformableLimb({
    from: "a",
    through: "b",
    to: "c",
    width: 14,
    fill: "red",
    outline: ink,
  })
  const actor = createCharacter({
    bones: { a: { x: 20, y: 10 }, b: { x: 20, y: 70 }, c: { x: 80, y: 70 } },
    parts: { upper: { art: arm.back }, lower: { art: arm.front, z: 2 } },
  })
  const scene = createScene({ width: 100, height: 100 }).add(actor)
  const joined = pixels(scene.renderSVG(0))
  for (let y = 10; y <= 70; y++) assert.equal(joined(20, y), "ff0000")
  actor.parts.panel = {
    art: '<rect width="100" height="100" fill="blue"/>',
    z: 1,
  }
  const layered = pixels(scene.renderSVG(0))

  for (const y of [10, 30, 36, 44]) assert.equal(layered(20, y), "0000ff")
  for (const x of [12, 28]) assert.equal(layered(x, 53), "000000")
  assert.equal(layered(20, 53), "ff0000")
  assert.equal(layered(65, 70), "ff0000")
  assert.equal(layered(65, 78), "000000")
})

test("shortening a straight limb preserves the shoulder interior and rounded tip", () => {
  const arm = deformableLimb({
    from: "a",
    through: "b",
    to: "c",
    width: 14,
    fill: "red",
    outline: ink,
  })
  const actor = createCharacter({
    bones: { a: { x: 20, y: 20 }, b: { x: 20 }, c: { x: 20, y: 80 } },
    parts: { upper: { art: arm.back }, lower: { art: arm.front, z: 1 } },
  })
  const scene = createScene({ width: 40, height: 100 }).add(actor)
  for (const length of [0, 0.5, 1, 2, 5, 8, 10, 15, 40, 59.9, 60]) {
    actor.at(length).pose({ "b.y": 20 + length }, now)
    const rgb = pixels(scene.renderSVG(length))
    for (let y = 14; y <= 85; y++) {
      assert.equal(rgb(20, y), "ff0000", `length ${length}, y ${y}`)
    }
    assert.equal(rgb(20, 88), "000000")
  }
})

test("a folded forearm does not draw a second crease across the upper arm", () => {
  const arm = deformableLimb({
    from: "a",
    through: "b",
    to: "c",
    width: 14,
    fill: "red",
    outline: ink,
    crease: false,
  })
  const actor = createCharacter({
    bones: { a: { x: 30, y: 15 }, b: { x: 30, y: 65 }, c: { x: 55, y: 22 } },
    parts: { upper: { art: arm.back }, lower: { art: arm.front, z: 2 } },
  })
  const scene = createScene({ width: 100, height: 100 }).add(actor)
  const joined = pixels(scene.renderSVG(0))
  for (let y = 36; y <= 49; y++) assert.equal(joined(35, y), "ff0000")
})
