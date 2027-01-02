import test from "node:test"
import assert from "node:assert/strict"
import { evaluate, retargetMotion, turnBody } from "asdtoon"

const rig = {
  bones: {
    fore: { parent: "upper", x: 30 },
    upper: { angle: 15 },
    tip: { parent: "fore", x: 20 },
  },
}
const bindings = { fore: { from: "b", to: "c" }, upper: { from: "a", to: "b" } }
const a = { x: 5, y: 4 },
  b = { x: 5, y: 84 },
  c = { x: 42, y: 84 }
test("retargeting transfers parent space rotations to different bone lengths", () => {
  const [pose] = retargetMotion(rig, [{ a, b, c }], bindings)
  assert.deepEqual(pose, { "upper.angle": 90, "fore.angle": -90 })
  const tip = evaluate(rig, pose).world.tip
  assert.ok(Math.abs(tip[4] - 20) < 1e-8 && Math.abs(tip[5] - 30) < 1e-8)
})
test("unwrap across missing detections, reject weak measurements and leave long gaps for authored motion", () => {
  const left = { x: -95, y: 5 },
    right = { x: -95, y: 3 }
  const frames = [
    { a, b: left },
    { a, b: { ...b, confidence: 0.1 } },
    { a, b: right },
    {},
    {},
    { a, b },
  ]
  const track = retargetMotion(rig, frames, bindings, { maxGap: 1, radius: 0 })
  assert.ok(Math.abs(track[1]["upper.angle"] - 180) < 1e-6)
  assert.ok(track[2]["upper.angle"] > 180)
  assert.deepEqual(track[3], {})
  assert.equal(track[5]["upper.angle"], 90)
  assert.throws(() => retargetMotion(rig, [], { bad: bindings.fore }))
  assert.throws(() => retargetMotion(rig, [], bindings, { radius: -1 }))
})
test("binding axes, angular limits and collapsed links", () => {
  const result = retargetMotion(
    { bones: { leg: { limits: [-30, 30] } } },
    [
      { a, b: { x: 42, y: 4 } },
      { a, b: a },
    ],
    { leg: { from: "a", to: "b", axis: 90 } },
  )
  assert.equal(result[0]["leg.angle"], -30)
  assert.deepEqual(result[1], {})
})
test("twisted cross sections preserve profile depth, roll and surface visibility", () => {
  const row = { width: 100, depth: 60, y: 0, yaw: 0 }
  const body = turnBody([row, { ...row, y: 100, yaw: 180 }])
  assert.equal(body(0).radius, 50)
  assert.equal(body(50).radius, 30)
  assert.equal(body(50).surface(0).x, 30)
  assert.equal(body(0).surface(0).visible, true)
  assert.equal(body(100).surface(0).visible, false)
  assert.equal(body(100).surface(180).visible, true)
  assert.equal(body(50).surface(-90).depth, 50)
  const shifted = turnBody([
    row,
    { ...row, y: 100, forward: 20 },
    { ...row, y: 200, forward: 20, yaw: 180 },
  ])
  assert.equal(shifted(0).surface(0).depth, 30)
  assert.equal(shifted(50).surface(0).depth, 40)
  assert.equal(shifted(100).surface(0).depth, 50)
  assert.equal(shifted(150).surface(0).x, 50)
  assert.equal(shifted(200).surface(0).depth, -50)
  const tilted = turnBody([
    { ...row, roll: 90 },
    { ...row, y: 1 },
  ])
  assert.equal(tilted(0).outline(1).y, 50)
  assert.throws(() => turnBody([row, row]))
  assert.throws(() =>
    turnBody([
      { ...row, width: 0 },
      { ...row, y: 1 },
    ]),
  )
})

test("an untracked parent uses the same constrained rest pose as evaluation", () => {
  const limited = {
    bones: {
      upper: { angle: 80, limits: [-30, 30] as [number, number] },
      fore: { parent: "upper", x: 10 },
    },
  }
  const [pose] = retargetMotion(limited, [{ b, c }], { fore: bindings.fore })
  assert.deepEqual(pose, { "fore.angle": -30 })
  assert.ok(Math.abs(evaluate(limited, pose).world.fore[1]) < 1e-10)
  assert.throws(
    () =>
      retargetMotion({ bones: { fore: { parent: "fore" } } }, [], {
        fore: bindings.fore,
      }),
    /Cyclic/,
  )
})
