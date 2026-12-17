import test from "node:test"
import assert from "node:assert/strict"
import { radial, resample, contour, morph } from "asdtoon/contours"
import { outline, unit, contourFixture } from "../examples/contours.js"
import { Timeline, linear } from "asdtoon"
test("radial, ellipse and polygon correspondence with explicit winding", () => {
  assert.equal(unit.length, 60)
  assert.deepEqual(outline({}), unit)
  assert.equal(outline({ wide: 1 })[0].x, 34 * 1.4)
  assert.equal(outline({ polygon: 1 })[0].x, 42)
  assert.equal(outline({ wide: 0.5 })[0].x, 34 * 1.2)
  assert.equal(radial((a, i) => (i === 0 ? 8 : 4))[0].x, 8)
  const square = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 },
  ]
  assert.deepEqual(resample([square[0], ...square, square[0]], 4), square)
  assert.equal(contour(square), "M0 0L10 0L10 10L0 10Z")
  assert.equal(contour(square, 1).match(/C/g)?.length, 4)
  assert.throws(() => morph(unit, { bad: square }), /count/)
  assert.throws(() => radial(-1), /radius/)
  assert.throws(() => resample(Array(3).fill(square[0])), /perimeter/)
  assert.throws(() => contour(square, 2), /Smoothing/)
})
test("interrupted composite morph uses current shape, independent channels and temporary overrides", () => {
  const { actor, scene } = contourFixture()
  const points = (t: number) => outline(actor.evaluate(t).pose)
  assert.deepEqual(points(0.6), outline({ wide: 0.6 }))
  assert.ok(Math.abs(points(0.6 - 1e-8)[0].x - points(0.6 + 1e-8)[0].x) < 1e-5)
  assert.deepEqual(points(1.6), outline({ polygon: 1, wide: 0 }))
  const features = actor.evaluate(0.7).pose
  assert.equal(features.feature0, 0.7)
  assert.ok(features.feature1 < 0.11)
  const expected = scene.renderSVG(0.82)
  actor.at(0.75).override({ feature1: 0 }, { hold: 0.1, release: 0.05 })
  assert.notEqual(scene.renderSVG(0.82), expected)
  assert.equal(scene.renderSVG(0.91), contourFixture().scene.renderSVG(0.91))
  const times = [0.1, 0.6, 0.82, 1.5, 2]
  const refs = times.map((t) => scene.renderSVG(t))
  for (const i of [4, 0, 3, 1, 2])
    assert.equal(scene.renderSVG(times[i]), refs[i])
  const t = new Timeline()
  t.keyframes([
    { at: 0, pose: { wide: 0 } },
    { at: 1, pose: { wide: 1 }, ease: linear },
  ])
  assert.deepEqual(outline(t.at(0.4)), outline({ wide: 0.4 }))
})
