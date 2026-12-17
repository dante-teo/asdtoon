import { test } from "node:test"
import assert from "node:assert/strict"
import { Resvg } from "@resvg/resvg-js"
import {
  createCharacter,
  createScene,
  humanoidRig,
  limb,
  faceRig,
  draw,
  shirt,
  mount,
  frames,
  apply,
  segments,
  silhouette,
  type Design,
} from "asdtoon"
import { sheet, overlay } from "asdtoon/debug"

const raster = (svg: string) =>
  new Resvg(svg, { font: { loadSystemFonts: false } }).render()

const ink = { color: "black", width: 3 }
const now = { duration: 0 }
const near = (a: number, b: number) =>
  assert.ok(Math.abs(a - b) < 1e-7, a + " != " + b)
test("continuous outline suppresses inner strokes at the elbow and shared shoulder", () => {
  const design: Design = {
    bones: { a: { x: 20, y: 20 }, b: { x: 65, y: 20 }, c: { x: 65, y: 70 } },
    parts: {},
  }
  const o = {
    from: "a",
    through: "b",
    to: "c",
    width: [24, 20, 14],
    fill: "red",
    outline: ink,
  }
  const sample = (art: ReturnType<typeof limb>) => {
    const a = createCharacter(design)
    a.parts.limb = { art }
    const rgba = raster(
      createScene({ width: 100, height: 100 }).add(a).renderSVG(0),
    ).pixels
    return (x: number, y: number) => rgba[(100 * y + x) * 4]
  }
  const joined = sample(
    silhouette(
      ink,
      { bone: "a", shape: '<circle r="16"/>', fill: "red" },
      ...segments(o),
    ),
  )
  for (let x = 20; x <= 65; x++) assert.equal(joined(x, 20), 255)
  for (let y = 20; y <= 70; y++) assert.equal(joined(65, y), 255)
  assert.equal(sample(limb({ ...o, connection: "segmented" }))(54, 20), 0)
  assert.throws(() => limb({ ...o, width: [1] }), /width/)
  assert.doesNotMatch(
    draw(limb({ ...o, to: "b" }), createCharacter(design).evaluate(0)),
    /NaN/,
  )
})
test("wear replaces a slot while preserving attachments, animation and other instances", () => {
  const d = humanoidRig(),
    a = createCharacter(d),
    b = createCharacter(d)
  const top = shirt({
    skin: "red",
    torso: '<rect x="-44" y="-90" width="88" height="100"/>',
    fill: "teal",
    outline: ink,
    sleeves: { L: 0, R: 1.85 },
  })
  a.wear(top).wear(
    { parts: { jewel: { bone: "handR", art: "<title>gold</title>" } } },
    "extras",
  )
  const scene = createScene({ width: 500, height: 500 }).add(a)
  a.at(0).wave()
  assert.match(scene.renderSVG(0), /teal/)
  assert.notEqual(
    draw(top.parts.armR.art, a.evaluate(0)),
    draw(top.parts.armR.art, a.evaluate(0.55)),
  )
  a.removeOutfit()
  assert.match(scene.renderSVG(1), /gold/)
  assert.doesNotMatch(scene.renderSVG(1), /teal/)
  assert.equal(b.inspect(1).order.includes("extras.jewel"), false)
})
test("custom face maps asymmetric controls, wink and expression intensity", () => {
  const a = createCharacter(humanoidRig())
  a.at(0).expression(
    { blinkL: 2, browR: 8, custom: 6 },
    { duration: 0, intensity: 0.5 },
  )
  const svg = draw(
    faceRig({
      L: { x: 0, y: 0, lid: "closed" },
      R: { x: 23, y: 0, pupil: (s) => "p" + s.pose.custom },
    }),
    a.evaluate(0),
  )
  assert.match(svg, /closed/)
  assert.match(svg, /p3/)
  assert.match(svg, /23 0/)
  assert.match(svg, /-19/)
})
test("overrides compose after directed gaze and return to a moving target in arbitrary order", () => {
  const a = createCharacter(humanoidRig())
  a.at(0).lookAt((t) => ({ x: 500 - t * 200, y: -161 }), now)
  a.at(1)
    .override({ gazeX: -1 }, { duration: 0.2, hold: 1, release: 0.4 })
    .override({ gazeX: 0.2, custom: 2 }, { layer: 4, mode: "add" })
  a.at(1.4).releaseOverride("gazeX", 0.2, 4)
  for (const [t, v] of [
    [3, -1],
    [1.3, -0.8],
    [1.5, -0.9],
    [1.8, -1],
    [0.2, 1],
    [1.3, -0.8],
  ])
    near(a.evaluate(t).pose.gazeX, v)
  assert.equal(a.explain("gazeX", 1.3).overrides.length, 2)
  assert.equal(a.evaluate(4).pose.custom, 2)
  a.at(4).releaseLook(now).pose({ gazeX: 0.44 }, now)
  near(a.evaluate(4).pose.gazeX, 0.44)
})
test("mirrored IK, interrupted override, FK recomputation and frame timing", () => {
  const a = createCharacter(humanoidRig())
  a.at(0)
    .pose({ mirror: 1 }, now)
    .reach("armR", { x: -132, y: 0 }, now)
    .lookAt({ x: 500, y: -161 }, now)
  const old = a.evaluate(0)
  a.at(0).override({ "armR.angle": 90 }, { duration: frames(60) })
  a.at(0.5).releaseOverride("armR.angle", 0.5)
  near(
    a.evaluate(0.75).pose["armR.angle"],
    old.pose["armR.angle"] * 0.75 + 22.5,
  )
  assert.deepEqual(a.evaluate(1).points, old.points)
  assert.notDeepEqual(a.evaluate(0.5).points.gripR, old.points.gripR)
  assert.equal(old.pose.gazeX, -1)
  assert.equal(a.explain("armR.angle", 0.4).goals.length, 1)
})
test("world orientation, local inheritance, fixed size and random access sway", () => {
  const a = createCharacter(humanoidRig())
  a.at(0).pose({ mirror: 1, scale: 2 }, now).shrug()
  const sample = (t: number) => a.evaluate(t)
  const state = sample(0.48),
    o = { anchor: "gripR", orientation: "world" as const }
  assert.deepEqual(apply(mount(o, state, sample, "handR")), state.points.gripR)
  near(mount({ ...o, scale: false }, state, sample, "handR")[0], 1)
  near(
    mount({ ...o, orientation: "local" }, state, sample, "handR")[1],
    state.world.handR[1],
  )
  const swing = (t: number) =>
    mount({ ...o, swing: {} }, sample(t), sample, "handR")
  const m = swing(0.18)
  assert.notEqual(m[1], 0)
  swing(1)
  assert.deepEqual(m, swing(0.18))
  near(swing(2)[1], 0)
})
test("view swaps sockets and draw order while sharing gesture state", () => {
  const d: Design = humanoidRig()
  d.views = {
    half: { offsets: { "head.x": -8 } },
    left: {
      sockets: { gripR: { bone: "head" } },
      parts: {
        hair: null,
        profile: { art: "left", z: (s) => (s.time < 2 ? -1 : 100) },
      },
    },
  }
  const a = createCharacter(d)
  a.at(0)
    .wave()
    .after(1)
    .turnTo("left", [{ before: 0.3, view: "half" }])
  assert.equal(a.evaluate(0.8).pose["head.x"], -8)
  assert.deepEqual(a.evaluate(1).points.gripR, a.evaluate(1).points.head)
  assert.equal(a.inspect(1).order[0], "profile")
  assert.equal(a.inspect(2).order.at(-1), "profile")
  assert.throws(() => a.at(0).turnTo("oops"), /Unknown view/)
})
test("performance defaults respect explicit timing and amplitude, custom dispatch", () => {
  const a = createCharacter(humanoidRig(), {
    performance: {
      gestureAmplitude: 0.3,
      movementSpeed: 2,
      reactionDelay: 0.2,
      actions: { wave: (q) => q.pose({ custom: 1 }, now) },
    },
  })
  a.at(0).perform("wave").nod({ duration: 0.62, intensity: 1 })
  const b = createCharacter(humanoidRig())
  b.at(0).nod()
  assert.equal(a.evaluate(0.1).pose.custom, undefined)
  near(a.evaluate(0.2).pose.custom, 1)
  near(a.evaluate(0.15).pose["head.angle"], b.evaluate(0.15).pose["head.angle"])
  a.at(1).nod()
  b.at(1).nod()
  near(
    a.evaluate(1.1).pose["head.angle"],
    0.3 * b.evaluate(1.2).pose["head.angle"],
  )
})
test("debug overlay, serializable snapshots and shuffled synthetic samples", () => {
  const a = createCharacter({
    bones: { root: { x: 30, y: 20 }, tip: { parent: "root", y: 60 } },
    parts: {
      line: { art: limb({ from: "root", to: "tip", width: 10, fill: "red" }) },
    },
  })
  a.at(0).pose({ "root.angle": 120 }, { duration: 15 })
  a.attach("block", {
    anchor: "tip",
    orientation: "gravity",
    swing: {},
    art: '<rect width="10" height="15"/>',
  })
  const scene = createScene({ width: 160, height: 90 }).add(a)
  assert.match(overlay(a, 0), /tip/)
  const expected = scene.renderSVG(11.22)
  for (const t of [17, 5.4, 0, 8.8, 12])
    assert.ok(
      JSON.parse(JSON.stringify(scene.evaluate(t))).actors[0].points.tip,
    )
  assert.equal(scene.renderSVG(11.22), expected)
  const svg = sheet(scene, [0, 2, 4, 6], 2, { width: 320, height: 180 })
  assert.equal(raster(svg).height, 360)
})
import { bindVertex, skinPath } from "asdtoon"
import { fixture, samples } from "../examples/geometry.js"
test("bind weights normalize, rotate and mirror independently of sampling order", () => {
  const scene = fixture(),
    get = (t: number) => scene.evaluate(t).actors[0]
  const rest = get(0),
    v = { x: 152, y: 68, weights: { base: 2, hinge: 2 } }
  const bound = bindVertex(rest, v)
  assert.deepEqual(bound(rest), { x: 152, y: 68 })
  near(bound(get(1)).x, (152 + get(1).points.tip.x) / 2)
  near(bound(get(2)).x, 210 - bound(get(1)).x)
  assert.match(
    draw(skinPath(rest, [["M", v], ["C", v, v, v], ["Z"]]), rest),
    /M152 68 C152 68/,
  )
  assert.throws(
    () => bindVertex(rest, { ...v, weights: { base: 0 } }),
    /positive/,
  )
  assert.throws(
    () => bindVertex(rest, { ...v, weights: { other: 1 } }),
    /bind bone/,
  )
  assert.equal(raster(samples()).width, 840)
})
test("nonzero layer constraint releases, mapped face and two point axis", () => {
  const a = createCharacter({
    bones: {
      head: {},
      root: {},
      mid: { parent: "root", x: 10 },
      end: { parent: "mid", x: 10 },
    },
    chains: { link: { upper: "root", lower: "mid", end: "end" } },
    parts: {},
  })
  a.at(0)
    .reach("link", { x: 10, y: 10 }, { layer: 8, duration: 0 })
    .lookAt({ x: 500, y: 0 }, { layer: 9, duration: 0 })
  a.at(0.1).override({ gazeX: -1 }, { hold: 0.2, release: 0.1 })
  a.at(0.5).release("link", now).releaseLook(now)
  const d = a.explain("gazeX", 0.2)
  near(d.constrained, 1)
  near(d.value, -1)
  assert.equal(a.inspect(0.6).looks.length + a.inspect(0.6).goals.length, 0)
  const sample = (t: number) => a.evaluate(t)
  near(
    mount({ anchor: "root", toward: "end" }, sample(0), sample, "root")[0],
    Math.SQRT1_2,
  )
  const art = faceRig({
    map: (p) => ({ blinkL: p.gazeX }),
    L: { x: 0, y: 0, lid: "wink" },
  })
  assert.match(draw(art, sample(0)), /wink/)
})
import { clipped } from "asdtoon"
test("arbitrary gaze axes and clipped sheets preserve metadata and isolate ids", () => {
  const actor = createCharacter({
    bones: { axis: { x: 12, y: 12 } },
    gaze: { bone: "axis" },
    parts: {
      panel: {
        art: clipped(
          "edge",
          '<rect width="20" height="20"/>',
          '<circle data-test="asd0_text" cx="20" cy="20" r="10"/>',
        ),
      },
    },
  })
  actor.at(0).lookAt({ x: 100, y: 12 }, now)
  near(actor.evaluate(0).pose.gazeX, 1)
  actor.at(1).tiltHead(90, now)
  near(actor.evaluate(1).pose.gazeY, -1)
  const svg = sheet(
    createScene({ width: 40, height: 40 }).add(actor),
    [0, 1],
    2,
  )
  assert.match(svg, /url\(#sample1asd0_edge\)/)
  assert.match(svg, /data-test="asd0_text"/)
  const rgba = raster(svg).pixels
  for (const x of [0, 40]) {
    assert.equal(rgba[(80 * 17 + x + 17) * 4 + 3], 255)
    assert.equal(rgba[(80 * 17 + x + 22) * 4 + 3], 0)
  }
})
test("full replacement preserves exact authored values against moving constraints", () => {
  const a = createCharacter({ bones: { head: {} }, parts: {} })
  a.at(0).lookAt((t) => ({ x: 200 - 45 * t, y: 25 }))
  a.at(1).override({ gazeX: -1 }, { duration: 0.15, hold: 0.5, release: 0.2 })
  assert.equal(a.evaluate(1.4).pose.gazeX, -1)
})

test("round artwork maps blink, directed gaze and a replacement idle", () => {
  const design: Design = {
    bones: { body: { x: 0, y: 0 } },
    parts: {
      eye: {
        bone: "body",
        art: (s) => `<ellipse ry="${1 - (s.pose.blink ?? 0)}"/>`,
      },
    },
  }
  const stock = createCharacter(design)
  stock.at(0).idle().blink()
  assert.deepEqual(stock.evaluate(1).world.body, stock.evaluate(0).world.body)
  assert.match(
    createScene({ width: 8, height: 8 }).add(stock).renderSVG(0.08),
    /ry="0"/,
  )
  stock.at(0).lookAt({ x: 100, y: 0 })
  assert.throws(() => stock.evaluate(1), /Unknown gaze bone head/)
  const custom = createCharacter(
    { ...design, gaze: { bone: "body" } },
    {
      performance: {
        actions: {
          idle(cue) {
            cue.actor.track.procedural(
              cue.time,
              (u) => ({ "body.scale": 1 + u }),
              { duration: 2 },
            )
          },
        },
      },
    },
  )
  custom.at(0).perform("idle").lookAt({ x: 100, y: 0 })
  assert.ok(custom.evaluate(1).world.body[0] > 1)
  assert.ok(custom.evaluate(1).pose.gazeX > 0)
})

test("child bone and world-mounted detail use different bases", () => {
  const actor = createCharacter({
    bones: {
      body: { x: 10, y: 20, angle: 90 },
      detail: { parent: "body", x: 5, y: 0 },
    },
  })
  const sample = (t: number) => actor.evaluate(t)
  const s = sample(0)
  const prop = mount(
    { anchor: "body", orientation: "world" },
    s,
    sample,
    "body",
  )
  assert.deepEqual(apply(prop, { x: 5, y: 0 }), { x: 15, y: 20 })
  near(s.points.detail.x, 10)
  near(s.points.detail.y, 25)
})

test("authored endpoints can match across a large displayed loop seam", () => {
  const a = createCharacter({ bones: { hub: {} } })
  a.at(0).pose({ x: 60 }, { duration: 1, ease: t => t })
  a.at(1).pose({ x: 0 }, { duration: 0 })
  const x = (frame: number) => a.evaluate(frames(frame)).points.hub.x
  near(x(60), x(0))
  near(x(59) - x(0), 59)
})

test("finite bone matrices do not certify socket points or bound artwork", () => {
  const a = createCharacter({
    bones: { hub: { scale: 1e200 } },
    sockets: { tip: { bone: "hub", point: { x: 1e200, y: 0 } } },
    parts: { marker: { bone: "tip", art: '<circle r="1"/>' } },
  })
  const { state, matrices } = a.inspect(0)
  assert.ok(state.world.hub.every(Number.isFinite))
  assert.equal(state.points.tip.x, Infinity)
  assert.ok(!matrices.marker.every(Number.isFinite))
})
