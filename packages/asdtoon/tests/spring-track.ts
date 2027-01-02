import assert from "node:assert/strict"
import test from "node:test"
import { springTrack } from "asdtoon"

test("spring track preserves rest, trails motion and settles", () => {
  assert.deepEqual(springTrack([], 24), [])
  assert.deepEqual(springTrack([7, 7, 7], 24), [7, 7, 7])
  const target = Object.freeze([0, ...Array(48).fill(10)])
  const values = springTrack(target, 24)
  assert.ok(values[1] > 0 && values[1] < 10)
  assert.ok(Math.max(...values) > 10)
  assert.ok(Math.abs(values.at(-1)! - 10) < 1e-5)
})

test("subdividing a ramp preserves the spring response", () => {
  const coarse = springTrack([0, 50, 100, 0, 0], 24)
  const fine = springTrack([0, 25, 50, 75, 100, 50, 0, 0, 0], 48)
  coarse.forEach((value, i) => assert.ok(Math.abs(value - fine[i * 2]) < 1e-9))
  assert.throws(() => springTrack([NaN], 24))
  assert.throws(() => springTrack([1], 0))
  assert.throws(() => springTrack([1], 24, { frequency: Infinity }))
})
