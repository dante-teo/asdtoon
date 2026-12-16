import assert from "node:assert/strict"
import {
  createCharacter,
  humanoidRig,
  createScene,
  articulated,
  rect,
  circle,
  ellipse,
  group,
  faceRig,
  shirt,
} from "asdtoon"
import { morph, radial, contour } from "asdtoon/contours"
import { sheet } from "asdtoon/debug"
import { writeFrame } from "asdtoon/node"

const rig = humanoidRig({ arm: 48, leg: 56, shoulderWidth: 80 })
const actor = createCharacter({
  ...rig,
  views: { front: {}, side: { offsets: { "head.x": 8 } } },
  performance: {
    actions: { pulse: (q) => q.override({ signal: 1 }, { hold: 0.2 }) },
  },
})
assert.deepEqual(actor.parts, {})
const outline = { color: "#202020", width: 2 },
  torso = rect({ x: -48, y: -95, width: 96, height: 100, rx: 12 })
const link = articulated({
  base: { bone: "torso", shape: torso, fill: "white" },
  outline,
  region: "upper",
  links: {
    bar: { ...rig.chains.armL, width: [24, 20, 16], fill: "white", z: 3 },
  },
})
actor.wear(link)
actor
  .at(0)
  .pose({ x: 140, y: 220 }, { duration: 0 })
  .reach("armL", { x: 170, y: 154 })
const scene = createScene({ width: 300, height: 360 }).add(actor)
assert.match(scene.renderSVG(0.5), /path/)
const garment = { torso, outline, skin: "gray", sleeves: { L: 1.6, R: 0.5 } }
actor.wear(shirt({ ...garment, fill: "teal" }))
assert.match(scene.renderSVG(0.5), /teal/)
actor.wear(shirt({ ...garment, fill: "navy" }))
assert.doesNotMatch(scene.renderSVG(0.5), /teal/)
actor.attach("marker", {
  anchor: "gripL",
  orientation: "world",
  art: rect({ width: 5, height: 10 }),
})
actor.attach("swing", {
  anchor: "gripR",
  orientation: "gravity",
  art: rect({ width: 7, height: 11 }),
})
actor.parts.sensor = {
  bone: "head",
  z: 5,
  art: faceRig({
    L: { x: -12, y: 0, pupil: circle({ r: 3 }) },
    R: false,
    mouth: "",
  }),
}
actor
  .at(0)
  .pose({ "armR.angle": 65 }, { duration: 0.4 })
  .lookAt((t) => ({ x: 300 + t * 100, y: 120 }))
actor
  .at(1)
  .override({ gazeX: -1 }, { hold: 0.3, release: 0.2 })
  .perform("pulse")
actor.at(2).turnTo("side")
assert.equal(actor.inspect(0.2).matrices.marker[1], 0)
assert.notEqual(actor.inspect(0.2).matrices.swing[1], 0)
assert.equal(actor.explain("gazeX", 1.1).value, -1)
assert.equal(actor.evaluate(1.1).pose.signal, 1)
assert.equal(actor.inspect(2).view, "side")
assert.equal(
  actor.explain("gazeX", 2).value,
  actor.explain("gazeX", 2).constrained,
)
assert.ok(actor.evaluate(2).pose.gazeX > 0.8)
assert.match(sheet(scene, [0, 0.25, 0.5, 1.1]), /circle/)
actor.parts.sensor.art = group(ellipse({ rx: 6, ry: 3 }), '<path d="M0 0H4"/>')
const geometry = morph(radial(12), { signal: radial(18) })
assert.match(contour(geometry(actor.evaluate(1.1).pose), 1), /^M18 /)
await writeFrame(scene, "probe.svg", 2)
console.log("15 public authoring tasks passed")
