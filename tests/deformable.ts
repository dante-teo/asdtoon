import assert from "node:assert/strict"
import test from "node:test"
import { createCharacter, deformableLimb, evaluate, apply } from "asdtoon"

const rig = {
  bones: { shoulder: {}, elbow: { y: 40 }, hand: { x: 38, y: 40 } },
  sockets: { grip: { bone: "hand", point: { x: 2, y: 0 } } },
}
const options = {
  from: "shoulder",
  through: "elbow",
  to: "grip",
  width: 12,
  fill: "red",
  outline: { color: "black", width: 2 },
}

test("directing a bend preserves the grip and its attachment across seeks", () => {
  const actor = createCharacter(rig)
  const arm = deformableLimb(options)
  actor.attach("prop", { anchor: "grip", art: "" })
  actor.at(0).pose({ "elbow.x": -20, "elbow.y": 25 }, { duration: 1 })
  const original = arm.strokes(actor.evaluate(0))
  for (const t of [1, 0.25, 0.75, 0]) {
    const { state, matrices } = actor.inspect(t)
    const expected = { x: 40, y: 40 }
    assert.deepEqual(apply(matrices.prop), expected)
    const { front } = arm.strokes(state)
    const body = front.find((line) => line.color === options.fill)!
    assert.ok(body.d.endsWith(" L40 40"))
    const { x, y } = state.points.elbow
    assert.ok(body.d.includes(` Q${x} ${y} `))
    if (t) assert.notDeepEqual(front, original.front)
    else assert.deepEqual(front, original.front)
    assert.deepEqual(state.points.grip, expected)
  }
})

test("SVG and host strokes share scene coordinates, scale and optional folds", () => {
  const arm = deformableLimb(options)
  const s = evaluate(rig, { mirror: 1, scale: 2, x: 100 })
  const strokes = arm.strokes(s)
  const { front, back } = strokes
  assert.deepEqual(
    front.map(({ lineCap }) => lineCap),
    ["butt", "butt", "round", "butt", "round", "round"],
  )
  assert.equal(front[1].width, 32)
  assert.equal(back[0].width, 32)
  assert.equal(front[3].width, 24)
  assert.ok(front[3].d.endsWith(" L20 80"))
  for (const side of ["front", "back"] as const) {
    const svg = arm[side](s)
    assert.equal(
      svg.match(/stroke-linecap="butt"/g)?.length ?? 0,
      strokes[side].filter((line) => line.lineCap === "butt").length,
    )
    for (const { d, width, color } of strokes[side]) {
      assert.ok(svg.includes(`stroke="${color}"`))
      assert.ok(svg.includes('d="' + d + '"'))
      assert.ok(svg.includes('stroke-width="' + width + '"'))
    }
  }
  assert.deepEqual(
    deformableLimb({ ...options, crease: false }).strokes(s).front,
    front.slice(0, -1),
  )
  assert.deepEqual(
    deformableLimb({ ...options, outline: undefined }).strokes(s).front,
    front.filter((line) => line.color === options.fill),
  )
})

test("collapsed, straight and fully folded limbs omit the crease", () => {
  const arm = deformableLimb(options)
  for (const [elbow, tip] of [
    [0, 0],
    [0, 40],
    [40, 40],
    [40, 80],
    [40, 0],
  ]) {
    const s = evaluate(rig, { "elbow.y": elbow, "hand.x": -2, "hand.y": tip })
    const front = arm.strokes(s).front
    assert.equal(front.length, elbow && tip ? 5 : 2)
    assert.deepEqual(
      front,
      deformableLimb({ ...options, crease: false }).strokes(s).front,
    )
    assert.doesNotMatch(arm.front(s) + arm.back(s), /NaN|Infinity/)
  }
  for (const width of [0, -1, NaN, Infinity])
    assert.throws(() => deformableLimb({ ...options, width }))
  assert.throws(() =>
    deformableLimb({ ...options, outline: { color: "black", width: -1 } }),
  )
  assert.throws(
    () =>
      deformableLimb({ ...options, through: "missing" }).front(
        evaluate(rig, {}),
      ),
    /Unknown/,
  )
})
