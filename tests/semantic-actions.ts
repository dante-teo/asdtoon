import test from "node:test"
import assert from "node:assert/strict"
import { Timeline, createCharacter } from "asdtoon"

test("same-time replacement samples from its predecessor", () => {
  for (const intensity of [undefined, 0.5]) {
    const track = new Timeline()
    track.to(0, { x: 10 }, { duration: 0 })
    track.to(0, { x: 20 }, { duration: 0, intensity })
    assert.equal(track.at(0).x, intensity === undefined ? 20 : 15)
  }
})

test("consumer phase recipe distinguishes starts, repeats across seeks", () => {
  const instance = (seed: number) => (frame: number) =>
    Math.sin(2 * Math.PI * (frame / 60 + (seed % 16) / 16))
  const a = instance(2),
    b = instance(2)
  for (const frame of [0, 15, 60, 7]) assert.equal(a(frame), b(frame))
  assert.ok(Math.abs(a(0) - instance(4)(0)) > 0.25)
})

test("consumer beat cutoff preserves the earlier turn but cancels its delayed successor", () => {
  const compile = (cutoff: number) => {
    const actor = createCharacter({
      bones: {},
      parts: {},
      views: { work: {}, done: {} },
    })
    for (const [offset, view] of [
      [0, "work"],
      [30, "done"],
    ] as const) {
      const frame = 30 + offset
      if (frame < cutoff) actor.turn(frame / 60, view)
    }
    return actor
  }
  const interrupted = compile(45),
    complete = compile(Infinity)
  for (const frame of [75, 30, 59, 60, 29]) {
    assert.equal(interrupted.view(frame / 60), frame < 30 ? undefined : "work")
    assert.equal(
      complete.view(frame / 60),
      frame >= 60 ? "done" : interrupted.view(frame / 60),
    )
  }
})
