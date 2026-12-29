import assert from "node:assert/strict"
import test from "node:test"
import { Resvg } from "@resvg/resvg-js"
import { apply, createScene, type Point } from "asdtoon"
import { writingShot, stroke } from "../../examples/writing.js"

test("isolated writing arm and pencil render at their contact points", () => {
  const { actor, scene } = writingShot()
  const { width, height } = scene.options
  for (let i = 24; i >= 0; i--) {
    const t = i / 24
    const { state, matrices } = actor.inspect(t)
    const end = stroke.sample(t).contact
    const raster = (names: string[]) => {
      const svg = createScene({ width, height })
        .add(actor.drawParts(state, names))
        .renderSVG(t)
      const { pixels } = new Resvg(svg, {
        font: { loadSystemFonts: false },
      }).render()
      return (p: Point) =>
        pixels[4 * (width * Math.floor(p.y) + Math.floor(p.x)) + 3]
    }
    const right = raster(["right"])
    assert.equal(right(state.points.gripL), 0)
    assert.equal(right(state.points.gripR), 255)
    assert.equal(right({ x: 165, y: 210 }), 0)
    const pencil = raster(["pencil"])
    assert.ok(pencil(apply(matrices.pencil, { x: 0, y: 26 })) > 120)
    assert.equal(pencil({ x: end.x, y: end.y + 4 }), 0)
  }
})
