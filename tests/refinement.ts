import assert from "node:assert/strict"
import test from "node:test"
import { trimmed } from "./fixtures/art.js"
import {
  Character,
  createCharacter,
  createScene,
  humanoidRig,
  shirt,
  silhouette,
  skinPath,
  rect,
  Timeline,
  draw,
  faceRig,
  mount,
  articulated,
  circle,
  type Design,
} from "asdtoon"
import { top } from "../examples/occlusion.js"

const now = { duration: 0 }
test("shirt depth offsets trim and arms unless an arm has explicit depth", () => {
  const options = { ...top, trim: rect({ width: 40, height: 4 }) }
  const defaults = shirt(options).parts
  assert.deepEqual(
    [defaults.base.z, defaults.trim.z, defaults.armL.z, defaults.armR.z],
    [0, 1, 2, 2],
  )
  const raised = shirt({ ...options, z: 5, depth: { R: 0 } }).parts
  assert.deepEqual(
    [raised.base.z, raised.trim.z, raised.armL.z, raised.armR.z],
    [5, 6, 7, 0],
  )
})

test("trim ordering changes at the depth boundary", () => {
  const { a } = trimmed()
  assert.deepEqual(a.inspect(1).order.slice(-3), [
    "main.armR",
    "main.armL",
    "band",
  ])
  assert.deepEqual(a.inspect(2).order.slice(-3), [
    "main.armL",
    "main.armR",
    "band",
  ])
})
test("coverage hides only selected regions, garment replacement and asymmetric cuffs", () => {
  const a = createCharacter({
    ...humanoidRig({ arm: 48, shoulderWidth: 72 }),
    parts: {
      other: { region: "lower", art: "keep" },
      arbitrary: { region: "upper", art: "hide" },
    },
  })
  const scene = createScene({ width: 400, height: 400 }).add(a)
  a.wear(
    shirt({
      ...top,
      armWidth: [24, 18, 14],
      sleeves: { L: 0, R: 1.2 },
      cuffs: { R: "band", L: "absent" },
    }),
  )
  const svg = scene.renderSVG(0)
  assert.match(svg, /keep/)
  assert.match(svg, /band/)
  assert.doesNotMatch(svg, /hide|absent/)
  a.wear(shirt({ ...top, fill: "green" }))
  assert.doesNotMatch(scene.renderSVG(0), /band/)
  a.removeOutfit()
  assert.match(scene.renderSVG(0), /hide/)
})
test("non-humanoid articulated branch supports explicit rear and front order", () => {
  const a = createCharacter({
    bones: {
      root: {},
      mid: { parent: "root", x: 55 },
      tip: { parent: "mid", x: 40 },
    },
  })
  a.wear(
    articulated({
      base: { shape: circle({ r: 21 }), fill: "orange", bone: "root" },
      outline: top.outline,
      links: {
        leg: {
          upper: "root",
          lower: "mid",
          end: "tip",
          width: [20, 17, 12],
          fill: "black",
          cover: { length: 1.6, fill: "blue" },
          z: (s) => (s.time ? 3 : -1),
        },
      },
    }),
  )
  assert.deepEqual(a.inspect(0).order, ["main.leg", "main.base"])
  assert.deepEqual(a.inspect(1).order, ["main.base", "main.leg"])
})
test("layer priority, interruption and release without synthetic pose keys", () => {
  const a = createCharacter({
    ...humanoidRig(),
    initial: { look0: 41, ik0: 9 },
  })
  a.at(0)
    .lookAt({ x: -200, y: -161 }, { ...now, layer: 5 })
    .lookAt({ x: 200, y: -161 }, now)
  a.at(0.5).releaseLook({ layer: 5, duration: 1 })
  assert.equal(a.evaluate(0.2).pose.gazeX, -1)
  assert.equal(a.evaluate(1).pose.gazeX, 0)
  assert.equal(a.evaluate(1.6).pose.gazeX, 1)
  assert.equal(a.evaluate(1).pose.look0, 41)
  a.at(0)
    .reach("armL", { x: 40, y: -60 }, { layer: 4, duration: 0 })
    .reach("armL", { x: -100, y: -60 }, now)
  assert.ok(Math.abs(a.evaluate(1).points.handL.x - 40) < 1e-6)
  a.at(2).release("armL", { layer: 4, duration: 0 })
  assert.ok(Math.abs(a.evaluate(2).points.handL.x + 100) < 1e-6)
})
test("indexed replacement timeline matches mixed evaluator with late insertion", () => {
  const fast = new Timeline(),
    slow = new Timeline()
  slow.procedural(0, () => ({}), { duration: 50 })
  for (let j = 0; j < 51; j++) {
    const i = (j * 17) % 49,
      pose: Record<string, number> = i % 2 ? { x: i } : { x: -i, y: i }
    for (const t of [fast, slow]) t.to(i * 0.1, pose, { duration: 0.3 })
  }
  for (const t of [5, 0.3, 0, 2, 1.17, 4.8])
    assert.deepEqual(fast.at(t), slow.at(t))
  for (const t of [fast, slow]) t.to(0.2, { x: 20 }, { mode: "add", layer: 1 })
  assert.deepEqual(fast.at(2), slow.at(2))
})
test("arbitrary face geometry can disable tracking, blinking and whole features", () => {
  const a = createCharacter({ bones: { axis: {} } })
  const svg = faceRig({
    L: false,
    R: {
      x: 40,
      y: 0,
      blink: false,
      track: false,
      pupil: "p",
      white: "w",
      brow: "",
    },
    mouth: (s) => String(s.pose.signal),
  })
  a.at(0).pose({ signal: 11 }, now)
  const rest = draw(svg, a.evaluate(0))
  a.at(1).pose({ gazeX: 1, blink: 1 }, now)
  assert.equal(draw(svg, a.evaluate(1)), rest)
  assert.match(rest, /11/)
  assert.equal(
    draw(
      faceRig({ L: { x: 0, y: 0, art: "left" }, R: false, mouth: "" }),
      a.evaluate(1),
    ).includes("ellipse"),
    false,
  )
})
test("mirrored nonuniform attachment uses exact affine matrix and shared history", () => {
  const a = createCharacter({ bones: { root: { angle: 47 } } })
  let calls = 0
  a.track.procedural(
    0,
    (_, t) => {
      calls++
      return { x: t * 80 }
    },
    { duration: 5 },
  )
  a.at(0).pose({ mirror: 1, scaleX: 2, scaleY: 3 }, now)
  const s = a.evaluate(1)
  assert.deepEqual(
    mount({ anchor: "root" }, s, (t) => a.evaluate(t), "root"),
    s.world.root,
  )
  for (let i = 0; i < 4; i++)
    a.attach(String(i), {
      anchor: "root",
      art: "<rect/>",
      orientation: "gravity",
      swing: {},
    })
  calls = 0
  const scene = createScene({ width: 300, height: 200 }).add(a)
  const x = scene.renderSVG(1)
  assert.equal(calls, 13)
  scene.renderSVG(0.1)
  assert.equal(scene.renderSVG(1), x)
})
test("invalid references, transforms, input weights and conflicts", () => {
  for (const design of [
    { bones: { a: { parent: "missing" } } },
    { bones: { a: { parent: "b" }, b: { parent: "a" } } },
    { bones: { a: { angle: NaN } } },
    { bones: { a: {} }, sockets: { a: { bone: "a" } } },
  ] as Design[])
    assert.throws(() => createCharacter(design))
  const a = createCharacter({ bones: { p: {} } })
  assert.throws(() => a.at(0).pose({ x: Infinity }), /channel/)
  assert.throws(() => a.at(0).override({ x: 0 }, { hold: -1 }), /time/)
  type Rejected<Value, Allowed> = Value extends Allowed ? never : Value
  const anchor: Rejected<"unknown", Parameters<typeof a.attach>[1]["anchor"]> = "unknown"
  assert.throws(
    () => a.attach("x", { anchor: anchor as never, art: "" }),
    /attachment/,
  )
  a.at(0).override({ x: 4 })
  assert.throws(() => a.at(1).override({ x: 20, y: NaN }), /Invalid override y/)
  assert.equal(a.evaluate(2).pose.x, 4)
  assert.equal(a.inspect(2).overrides.length, 1)
  const b = createCharacter({ ...humanoidRig(), views: { front: {} } })
  type Direction = ReturnType<typeof b.at>
  const view: Rejected<"other", Parameters<Direction["turnTo"]>[0]> = "other"
  const chain: Rejected<"armZ", Parameters<Direction["reach"]>[0]> = "armZ"
  assert.throws(() => b.at(0).turnTo(view as never), /view/)
  assert.throws(() => b.at(0).reach(chain as never, { x: 0, y: 0 }), /chain/)
})
test("part replacements are local to an instance and view projection is stateless", () => {
  const design = { bones: { base: {} }, parts: { part: { art: "old" } } }
  const a = createCharacter(design),
    b = createCharacter(design)
  a.parts.part.art = "new"
  assert.equal(b.parts.part.art, "old")
  assert.equal(design.parts.part.art, "old")
  const track = new Timeline()
  track.procedural(0, () => ({ value: NaN }))
  assert.throws(() => track.at(0.1), /sampled channel/)
})

test("explain samples the current pose once without evaluating artwork or swing history", () => {
  const actor = createCharacter({ bones: { pivot: {} } })
  const samples: number[] = []
  actor.track.procedural(
    0,
    (_, time) => {
      samples.push(time)
      return { x: time * 10 }
    },
    { duration: 2 },
  )
  actor.at(0).override({ x: 3 }, { mode: "add" })
  actor.attach("weight", { anchor: "pivot", orientation: "gravity", art: "" })
  const trace = actor.explain("x", 1)
  assert.deepEqual(samples, [1])
  assert.equal(trace.base, 10)
  assert.equal(trace.constrained, 10)
  assert.equal(trace.value, 13)
  const snapshot = actor.inspect(1)
  assert.deepEqual(snapshot.state, actor.evaluate(1))
  assert.notEqual(snapshot.matrices.weight[1], 0)
})

test("pointAt scales the pin and releases only its own temporary gesture", () => {
  const a = createCharacter(humanoidRig())
  const target = { x: 100, y: -110 }
  const rest = a.evaluate(0).points.handR
  a.at(0).pointAt(target, "R", { intensity: 0 })
  assert.deepEqual(a.evaluate(0.5).points.handR, rest)
  a.at(1).reach("armR", { x: 50, y: -10 }, now)
  const underlying = a.evaluate(1).points.handR
  a.at(2).pointAt(target, "R", {
    duration: { frame: 6 },
    hold: false,
    intensity: 0.5,
  })
  for (const [time, weight] of [
    [2.05, 0.25],
    [2.1, 0.5],
  ]) {
    const { state, goals } = a.inspect(time)
    assert.ok(Math.abs(goals[1].weight - weight) < 1e-10)
    assert.ok(Math.abs(state.pose.pointR - weight) < 1e-10)
  }
  assert.deepEqual(a.evaluate(2.101).points.handR, underlying)
  a.at(3).pointAt(target, "R", { duration: 0, hold: false })
  assert.equal(a.inspect(3).goals.length, 2)
  assert.equal(a.inspect(3.001).goals.length, 1)
})

test("gravity starts at a view-specific socket's first available sample", () => {
  const a = createCharacter({
    bones: { root: {} },
    views: {
      side: {
        sockets: { grip: { bone: "root" } },
        parts: {
          weight: {
            art: "<rect/>",
            attachment: { anchor: "grip", orientation: "gravity" },
          },
        },
      },
    },
  })
  a.at(1).turnTo("side").pose({ x: 100 }, { duration: 1 })
  assert.equal(a.inspect(1).matrices.weight[1], 0)
  const moving = a.inspect(1.1).matrices.weight
  assert.notEqual(moving[1], 0)
  const before = a.evaluate(0)
  assert.throws(
    () => mount({ anchor: "grip" }, before, () => before, "root"),
    /Unknown joint/,
  )
  assert.deepEqual(a.inspect(1.1).matrices.weight, moving)
})

test("indexed wide poses sample each source clip once per query", () => {
  const track = new Timeline()
  let calls = 0
  const ease = (u: number) => {
    calls++
    return u
  }
  const pose = Object.fromEntries(
    Array.from({ length: 80 }, (_, i) => ["k" + i, i]),
  )
  for (let i = 0; i < 16; i++) track.to(i, pose, { ease })
  assert.deepEqual(track.at(16), pose)
  assert.equal(calls, 16)
  calls = 0
  assert.deepEqual(track.at(16), pose)
  assert.equal(calls, 1)
})

test("silhouettes paint contours before interiors without resampling shapes", () => {
  const rest = createCharacter({ bones: { root: {} } }).evaluate(0)
  const vertex = { x: 2, y: 3, weights: { root: 1 } }
  const path = skinPath(rest, [["M", vertex], ["L", vertex], ["Z"]])
  let calls = 0
  const art = silhouette(
    { color: "black", width: 2 },
    { fill: "red", shape: () => String(++calls), contour: path },
    { fill: "blue", shape: () => String(++calls) },
  )
  assert.equal(draw(art, rest),
    '<g fill="none" stroke="black" stroke-width="4"><path d="M2 3 L2 3 Z"/></g>' +
    '<g fill="black" stroke="black" stroke-width="4">2</g>' +
    '<g fill="red" stroke="none" stroke-width="0">1</g>' +
    '<g fill="blue" stroke="none" stroke-width="0">2</g>')
  assert.equal(calls, 2)
})

test("named expressions reset preset channels and preserve custom channels", () => {
  const actor = createCharacter({ bones: { root: {} } })
  actor.at(0).expression({ wide: 1, blush: 1, slope: 1, custom: 2 }, now)
  actor.at(1).expression("happy", now)
  const { wide, blush, slope, smile, custom } = actor.evaluate(1).pose
  assert.deepEqual([wide, blush, slope, smile, custom], [0, 0, 0, 1, 2])
})

test("temporary clips include both endpoints in playback and inspection", () => {
  const track = new Timeline(60, { x: 1 })
  track.procedural(1, () => ({ x: 2 }), { duration: 1 })
  for (const time of [0, 1, 2, 3]) {
    const active = time === 1 || time === 2
    assert.equal(track.at(time).x, active ? 3 : 1)
    assert.equal(track.active(time).length, active ? 1 : 0)
  }
})

test("subclass methods cannot intercept chain validation", () => {
  class Actor extends Character {
    checkChain() {
      assert.fail("unexpected call to Actor.checkChain")
    }
  }
  const actor = new Actor({ bones: {} })
  assert.throws(
    () => actor.constrain(0, { x: 0, y: 0 }, {}, "missing"),
    /Unknown chain missing/,
  )
  assert.throws(() => actor.release(0, "missing", {}), /Unknown chain missing/)
})
