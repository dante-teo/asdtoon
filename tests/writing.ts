import assert from "node:assert/strict"
import test from "node:test"
import {
  apply,
  createCharacter,
  humanoidRig,
  surfaceStroke,
  transform,
  type Point,
} from "asdtoon"
import { writingShot, stroke, tip } from "../examples/writing.js"

function near(a: Point, b: Point) {
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-7)
}

test("surface stroke keeps ink local through lifts, seeks and affine motion", () => {
  const keys = [
    { time: 1, x: 2, y: 4 },
    { time: 2, x: 6, y: 10 },
    { time: 4, x: 8, y: 0 },
  ]
  const line = surfaceStroke((t) => transform(t, 3, 90, 2, 3), keys, {
    tip: { x: 2, y: 0 },
    angle: 90,
  })
  assert.deepEqual(line.sample(0).ink(), [])
  assert.equal(line.sample(0).down, false)
  assert.deepEqual(line.sample(1).ink(), [{ x: 2, y: 4 }])
  assert.equal(line.sample(4).down, true)
  assert.equal(line.sample(5).down, false)
  assert.deepEqual(line.sample(5).ink(), line.sample(4).ink())
  const frame = line.sample(3)
  assert.deepEqual(frame.ink(), [
    { x: 2, y: 4 },
    { x: 6, y: 10 },
    { x: 7, y: 5 },
  ])
  near(frame.contact, { x: -12, y: 17 })
  near(line.grip()(3), { x: -12, y: 15 })
  near(line.grip({ x: 5, y: 0 })(3), { x: -12, y: 20 })
  assert.throws(() => surfaceStroke(transform(), keys.reverse()), /increasing/)
  assert.throws(() => line.sample(NaN), /time/)
})

test("grip endpoint follows wrist rotation and reports misses after limits and overrides", () => {
  const rig = humanoidRig()
  const chain = { ...rig.chains.armR, end: "gripR" }
  const design = { ...rig, chains: { hold: chain } }
  assert.throws(
    () =>
      createCharacter({ ...rig, chains: { bad: { ...chain, end: "gripL" } } }),
    /two-link/,
  )
  const target = { x: 10, y: 10 }
  const actor = createCharacter(design)
  actor
    .at(0)
    .pose({ "handR.angle": 45 }, { duration: 0 })
    .reach("hold", target, { duration: 0 })
  near(actor.inspect(0).goals[0].actual, target)
  actor.at(1).override({ "armR.angle": 90 }, { duration: 0 })
  assert.ok(actor.inspect(1).goals[0].gap > 1)
  rig.bones.foreR.limits = [0, 0]
  const limited = createCharacter(design)
  limited.at(0).reach("hold", target, { duration: 0 })
  const { state, goals } = limited.inspect(0)
  assert.equal(state.pose["foreR.angle"], 0)
  assert.equal(goals[0].end, "gripR")
  assert.ok(goals[0].gap > 10)
  near(goals[0].actual, state.points.gripR)
})

test("both hands follow one moving page and the rendered tip ends on ink", () => {
  const { actor, scene } = writingShot()
  const last = scene.renderSVG(1)
  for (let i = 120; i >= 0; i--) {
    const t = i / 120,
      frame = stroke.sample(t)
    const { state, matrices, goals } = actor.inspect(t)
    assert.equal(goals.length, 2)
    for (const g of goals) assert.ok(g.gap < 1e-7)
    near(state.points.gripL, apply(frame.page, { x: 23, y: 87 }))
    const end = apply(frame.page, frame.ink().at(-1)!)
    near(apply(matrices.pencil, tip), end)
  }
  assert.equal(scene.renderSVG(1), last)
})

test("two grips share one rigid tool across a mirrored pose", () => {
  const rig = humanoidRig()
  const actor = createCharacter({
    ...rig,
    initial: { mirror: 1 },
    chains: {
      left: { ...rig.chains.armL, end: "gripL" },
      right: { ...rig.chains.armR, end: "gripR" },
    },
  })
  const line = surfaceStroke(
    transform(),
    [
      { time: 0, x: -8, y: 6 },
      { time: 1, x: 8, y: 12 },
    ],
    { angle: 15 },
  )
  const handle = { x: 40, y: 0 }
  actor
    .at(0)
    .reach("right", line.grip(), { duration: 0 })
    .reach("left", line.grip(handle), { duration: 0 })
  actor.attach("tool", {
    anchor: "gripR",
    orientation: "world",
    scale: false,
    angle: 15,
    art: "<path/>",
  })
  for (const t of [0, 0.5, 1]) {
    const { matrices, state } = actor.inspect(t)
    near(apply(matrices.tool), line.sample(t).contact)
    near(apply(matrices.tool, handle), state.points.gripL)
  }
})
