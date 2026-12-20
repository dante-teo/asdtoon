import assert from "node:assert/strict"
import test from "node:test"
import { createCharacter, frames, linear, type Part } from "asdtoon"
import { compareMotion, coverage } from "../examples/artwork-review.js"

function crane(color = "red", fps = 24) {
  const actor = createCharacter(
    {
      bones: { boom: { x: 10 }, twin: { x: 10 } },
      sockets: { tip: { bone: "boom", point: { x: 5, y: 0 } } },
      parts: {
        flag: { bone: "boom", art: `<path fill="${color}" d="M0 0h5v5Z"/>` },
      },
    },
    { fps },
  )
  actor.track.to(0, { "boom.angle": 90, signal: 1 }, { duration: 1 })
  return actor
}

test("art edits preserve independently sampled motion and active bindings", () => {
  const a = crane(),
    b = crane("blue")
  const samples = [24, 0, 12, 1, 24]
  assert.deepEqual(compareMotion(a, b, samples), [])
  assert.deepEqual(a.evaluate(frames(12)), crane().evaluate(frames(12)))
  assert.deepEqual(compareMotion(a, crane("red", 48), [0]), [
    { frame: 0, changed: ["fps"] },
  ])
  assert.ok(
    compareMotion(a, crane("red", 48), [12])[0].changed.includes("time"),
  )
  b.parts.flag.bone = "twin"
  assert.deepEqual(compareMotion(a, b, [0]), [
    { frame: 0, changed: ["bindings"] },
  ])
  const edited = crane()
  edited.track.to(0, { signal: 2 }, { duration: 1 })
  assert.deepEqual(compareMotion(a, edited, [24]), [
    { frame: 24, changed: ["timing", "pose"] },
  ])
  const moved = crane()
  moved.track.to(0, { x: 3 }, { duration: 1 })
  assert.deepEqual(compareMotion(a, moved, [24]), [
    { frame: 24, changed: ["timing", "points", "world", "pose", "bindings"] },
  ])
})

test("transparent padded raster counts boundary pixels and flags insufficient padding", () => {
  const actor = crane("red", 12)
  const size = { width: 3, height: 2 }
  const measure = (frame: number) =>
    coverage(actor, frame, size, 2, (svg) => {
      assert.match(svg, /width="7" height="6" viewBox="-2 -2 7 6"/)
      const expected = actor.inspect(frames(frame)).matrices.flag
      assert.ok(
        svg.includes(
          `<g transform="matrix(${expected.join(" ")})"><path fill="red"`,
        ),
        svg,
      )
      const pixels = new Uint8Array(7 * 6 * 4)
      pixels.fill(255, 0, 3)
      for (const [x, y] of [
        [2, 2],
        [4, 3],
        [1, 2],
        [5, 3],
        [2, 1],
        [4, 4],
        [6, 5],
      ])
        pixels[(y * 7 + x) * 4 + 3] = 1
      return { width: 7, height: 6, pixels }
    })
  assert.deepEqual(measure(12), {
    frame: 12,
    inside: 2,
    outside: 5,
    touchesMargin: true,
  })
  for (const frame of [0, 6, 12]) assert.equal(measure(frame).frame, frame)
  assert.throws(
    () =>
      coverage(actor, 0, size, 2, () => ({
        ...size,
        pixels: new Uint8Array(),
      })),
    /RGBA/,
  )
})

test("coverage reads a renderer's copying pixels getter once", () => {
  let reads = 0
  const result = coverage(crane(), 0, { width: 2, height: 2 }, 1, () => {
    const pixels = new Uint8Array(4 * 4 * 4)
    pixels[(1 * 4 + 1) * 4 + 3] = 255
    pixels[(1 * 4 + 3) * 4 + 3] = 255
    return {
      width: 4,
      height: 4,
      get pixels() {
        reads++
        return pixels.slice()
      },
    }
  })
  assert.equal(reads, 1)
  assert.deepEqual(result, { frame: 0, inside: 1, outside: 1, touchesMargin: true })
})

test("matching linear samples still expose a later stop", () => {
  const shot = (duration: number) => {
    const a = crane()
    a.track.to(0, { x: 10 * duration }, { duration, ease: linear })
    return a
  }
  const samples = Array.from({ length: 25 }, (_, i) => i)
  assert.deepEqual(
    compareMotion(shot(1), shot(2), samples),
    samples.map((frame) => ({ frame, changed: ["timing"] })),
  )
})

for (const part of [
  { bone: "tip" },
  { attachment: { anchor: "tip" } },
  { attachment: { anchor: "boom", toward: "tip" } },
]) {
  test("coincident socket reparent " + JSON.stringify(part), () => {
    const shot = (bone: string) =>
      createCharacter({
        bones: { boom: { x: 10 }, twin: { x: 10 } },
        sockets: { tip: { bone, point: { x: 5, y: 0 } } },
        parts: { flag: { ...part, art: "<path/>" } as Part },
      })
    const a = shot("boom"),
      b = shot("twin")
    assert.deepEqual(a.inspect(0).matrices, b.inspect(0).matrices)
    assert.deepEqual(compareMotion(a, b, [0]), [
      { frame: 0, changed: ["bindings"] },
    ])
  })
}

test("select stable parts while adding decoration", () => {
  const a = crane(),
    b = crane()
  b.parts.trim = { bone: "boom", art: "<path/>" }
  assert.deepEqual(compareMotion(a, b, [0]), [
    { frame: 0, changed: ["bindings"] },
  ])
  assert.deepEqual(compareMotion(a, b, [0], ["flag"]), [])
  b.parts.flag.bone = "twin"
  assert.deepEqual(compareMotion(a, b, [0], ["flag"]), [
    { frame: 0, changed: ["bindings"] },
  ])
})
