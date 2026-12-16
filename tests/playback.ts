import test from "node:test"
import assert from "node:assert/strict"
import { createCharacter, createScene, frames, linear } from "asdtoon"

test("headless binding probe: shared samples, local times and fragment references", () => {
  const actor = createCharacter({
    bones: {
      hub: { x: 20, angle: 90 },
      leaf: { parent: "hub", x: 5, pivot: { x: 2, y: 1 } },
    },
    parts: { leaf: { bone: "leaf", art: '<circle r="3"/>' } },
  })
  actor.track.to(0, { "leaf.x": 13 }, { duration: 1, ease: linear })
  actor.track.procedural(0.25, () => ({ glow: 0.5 }), { duration: 0.25 })
  const scene = createScene({ width: 40, height: 40, fps: 4 }).add(actor)
  const samples = Object.freeze(
    Array.from({ length: 5 }, (_, i) => {
      const t = frames(i)
      const state = scene.evaluate(t).actors[0]
      const transform = `matrix(${state.world.leaf.join(" ")})`
      assert.ok(
        scene.renderSVG(t).includes(`<g transform="${transform}"><circle`),
      )
      return Object.freeze({ offset: i / 4, transform, glow: state.pose.glow })
    }),
  )
  function instance(prefix: string) {
    // Host-owned illustration fixture: namespace the definition AND its use.
    const gradient = { id: `${prefix}-paint` }
    const attrs = new Map([["fill", `url(#${gradient.id})`]])
    let frame = 0
    function seek(i: number) {
      frame = i
      const sample = samples[frame]
      attrs.set("transform", sample.transform)
      if (sample.glow === undefined) attrs.delete("opacity")
      else attrs.set("opacity", String(sample.glow))
    }
    seek(0)
    return { gradient, attrs, seek, advance: (n: number) => seek(frame + n) }
  }
  const a = instance("a"),
    b = instance("b")
  const defs = [a.gradient, b.gradient]
  for (const view of [a, b]) {
    assert.deepEqual(
      defs.filter((d) => `url(#${d.id})` === view.attrs.get("fill")),
      [view.gradient],
    )
    assert.equal(view.attrs.has("opacity"), false)
  }
  b.advance(1)
  a.advance(2)
  assert.equal(a.attrs.get("opacity"), "0.5")
  a.advance(1)
  assert.equal(a.attrs.has("opacity"), false)
  assert.notEqual(a.attrs.get("transform"), b.attrs.get("transform"))
  a.seek(1)
  assert.equal(a.attrs.get("opacity"), "0.5")
  a.seek(0)
  assert.equal(a.attrs.has("opacity"), false)
  assert.equal(b.attrs.get("transform"), samples[1].transform)
  assert.equal(b.attrs.get("opacity"), "0.5")
  b.advance(1)
  assert.equal(b.attrs.get("transform"), samples[2].transform)
  assert.equal(a.attrs.get("transform"), samples[0].transform)
})
