import assert from "node:assert/strict"
import test from "node:test"
import { createCharacter, createScene } from "asdtoon"

function score(t: number) {
  const u = Math.min(1, Math.max(0, 2 * (t - 1)))
  const turn = u * u * (3 - 2 * u)
  const a = 20 * Math.min(1, t),
    b = 15 * Math.min(1, Math.max(0, t - 1.5))
  const x = a + 10 * turn,
    y = 10 * turn + b,
    angle = 90 * turn
  const rad = (angle * Math.PI) / 180
  return {
    a,
    b,
    x,
    y,
    angle,
    grip: { x: x + 4 * Math.cos(rad), y: y + 4 * Math.sin(rad) },
  }
}

function fixture() {
  const hand = createCharacter({
    bones: {
      head: { y: -10 },
      arm: { x: -15 },
      fore: { parent: "arm", x: 32 },
      end: { parent: "fore", x: 32 },
    },
    chains: { link: { upper: "arm", lower: "fore", end: "end" } },
    sockets: { grip: { bone: "end" } },
  })
  hand
    .at(0)
    .reach("link", (t) => score(t).grip, { duration: 0 })
    .lookAt((t) => score(t), { duration: 0 })
  hand.attach("ribbon", {
    anchor: "grip",
    orientation: "gravity",
    swing: {},
    art: '<path d="M0 0v8"/>',
  })
  const scene = createScene({ width: 100, height: 100 }).add(
    hand,
    ({ time }) => {
      const { a, b, x, y, angle } = score(time)
      return `<path stroke="black" d="M0 0h${a} M30 10v${b}"/><path stroke="red" transform="translate(${x} ${y}) rotate(${angle})" d="M0 0h6"/>`
    },
  )
  return (t: number) => {
    const { state, matrices } = hand.inspect(t),
      { grip } = score(t)
    assert.ok(
      Math.hypot(state.points.grip.x - grip.x, state.points.grip.y - grip.y) <
        0.01,
    )
    return {
      svg: scene.renderSVG(t),
      grip: state.points.grip,
      swing: matrices.ribbon,
    }
  }
}

test("two disconnected strokes and a swinging grip attachment survive random access", () => {
  const e = 1 / 240
  const times = [
    0,
    0.5,
    1 - e,
    1,
    1 + e,
    1.25,
    1.5 - e,
    1.5,
    1.5 + e,
    2,
    2.5 - e,
    2.5,
    2.5 + e,
  ]
  const expected = times.map(fixture()),
    shuffled = fixture()
  assert.match(expected[5].svg, /M0 0h20 M30 10v0/)
  assert.match(expected[9].svg, /M0 0h20 M30 10v7.5/)
  assert.match(expected[12].svg, /M0 0h20 M30 10v15/)
  assert.ok(Math.abs(expected[5].swing[1]) > 0.001)
  for (let n = 0; n < times.length; n++) {
    const i = (7 * n) % times.length
    assert.deepEqual(fixture()(times[i]), expected[i])
    assert.deepEqual(shuffled(times[i]), expected[i])
  }
})
