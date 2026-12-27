import assert from "node:assert/strict"
import { test } from "node:test"
import { createCharacter, humanoidRig, type Point } from "asdtoon"
import { cupShot, table } from "../examples/cup.js"

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
function near(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} vs ${expected}`)
}

function renderedHandle(svg: string) {
  assert.doesNotMatch(svg, /NaN|Infinity/)
  assert.equal(svg.match(/data-cup/g)?.length, 1)
  const match = svg.match(/matrix\(([^)]+)\)"><g data-cup/)
  assert.ok(match, "missing cup transform")
  const matrix = match[1].split(" ").map(Number)
  const [a, b, c, d, x, y] = matrix
  near(a, 1)
  near(b, 0)
  near(c, 0)
  near(d, 1)
  return { x, y }
}

test("cup transfers at contact and stays on the table after release", () => {
  const { actor, scene } = cupShot()
  const release = scene.renderSVG(3)
  for (let f = 0; f <= 216; f++) {
    const t = f / 60
    const { armR, foreR, handR, gripR, tip } = actor.evaluate(t).points
    near(distance(armR, { x: 112, y: 105 }), 0)
    near(distance(armR, foreR), 36)
    near(distance(foreR, handR), 36)
    near(distance(tip, gripR), 0)
    const { x, y } = renderedHandle(scene.renderSVG(t))
    near(distance({ x, y }, f >= 60 && f < 180 ? gripR : table), 0)
    if ((f >= 54 && f <= 60) || (f >= 174 && f <= 180))
      near(distance(gripR, table), 0)
    if (f === 102) assert.ok(y < table.y - 30)
    if (f === 216) assert.ok(distance(gripR, table) > 10)
  }
  assert.equal(scene.renderSVG(3), release)
})

test("default reach targets the wrist over a full circle without stretching", () => {
  for (const radius of [50, 90]) {
    const actor = createCharacter(humanoidRig({ arm: 36 }))
    const shoulder = actor.evaluate(0).points.armR
    const target = (t: number) => ({
      x: shoulder.x + radius * Math.cos(2 * Math.PI * t),
      y: shoulder.y + radius * Math.sin(2 * Math.PI * t),
    })
    actor.at(0).reach("armR", target, { duration: 0 })
    for (let f = 0; f < 60; f++) {
      const t = f / 60
      const { armR, foreR, handR, gripR } = actor.evaluate(t).points
      near(distance(armR, shoulder), 0)
      near(distance(armR, foreR), 36)
      near(distance(foreR, handR), 36)
      near(distance(handR, target(t)), radius === 50 ? 0 : 18)
      near(distance(gripR, target(t)), radius === 50 ? 13 : 5)
    }
  }
})

test("a missed pickup leaves the cup on the table", () => {
  const { actor, scene } = cupShot(false, 195)
  assert.ok(distance(actor.evaluate(1).points.gripR, { x: 195, y: 139 }) > 4)
  for (const time of [1.7, 1, 2.95, 3]) {
    assert.deepEqual(renderedHandle(scene.renderSVG(time)), { x: 195, y: 139 })
  }
})
