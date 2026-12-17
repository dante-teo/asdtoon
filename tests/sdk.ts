import test from "node:test"
import assert from "node:assert/strict"
import { SaxesParser } from "saxes"
import { syncBuiltinESMExports } from "node:module"
import fs, { access, mkdtemp, readFile, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import {
  apply,
  local,
  multiply,
  transform,
  evaluate,
  createCharacter,
  humanoidRig,
  createScene,
  Timeline,
  frames,
  linear,
  blend,
  repeat,
  parallel,
  tween,
  wait,
  sequence,
  spring,
  type Rig,
  type Point,
} from "asdtoon"
import { writeSequence } from "asdtoon/node"

function near(a: Point, b: Point) {
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-7, JSON.stringify([a, b]))
}
const rig: Rig = {
  bones: {
    tip: { parent: "second", y: 30 },
    second: { parent: "first", y: 40 },
    first: { x: 5 },
  },
  chains: { arm: { upper: "first", lower: "second", end: "tip" } },
}
test("composition, pivot, inverse, out of order FK", () => {
  const m = multiply(
    transform(40, 60, 90, 2),
    transform(5, 0, 0, 1, 1, { x: 1, y: 1 }),
  )
  near(apply(m, { x: 1, y: 1 }), { x: 40, y: 70 })
  near(local(m, apply(m, { x: 34, y: 21 })), { x: 34, y: 21 })
  near(evaluate(rig, { "first.angle": 90, "second.angle": -90 }).points.tip, {
    x: -35,
    y: 30,
  })
  assert.throws(() => evaluate({ bones: { a: { parent: "a" } } }, {}))
})
test("two IK branches, transformed and mirrored, limits and singular poses", () => {
  for (const mirror of [0, 1])
    for (const bend of [-1, 1] as const) {
      const target = { x: 41, y: 51 }
      const state = evaluate(
        rig,
        { mirror, angle: 32, scale: 1.3, x: 10, y: 16 },
        0,
        [{ chain: "arm", target, bend }],
      )
      near(state.points.tip, target)
      assert.equal(Math.sign(state.pose["second.angle"]), bend)
    }
  near(evaluate(rig, { mirror: 1 }).points.tip, { x: -5, y: 70 })
  for (const [y, expected] of [
    [100, 70],
    [0, 10],
    [1, 10],
  ]) {
    const p = evaluate(rig, {}, 0, [{ chain: "arm", target: { x: 5, y } }])
      .points.tip
    assert.ok(Math.abs(Math.hypot(p.x - 5, p.y) - expected) < 1e-6)
  }
  const r = structuredClone(rig)
  r.bones.second.limits = [-10, 10]
  assert.equal(
    evaluate(r, {}, 0, [{ chain: "arm", target: { x: 10, y: 25 } }]).pose[
      "second.angle"
    ],
    10,
  )
  r.bones.second.y = 0
  near(
    evaluate(r, {}, 0, [{ chain: "arm", target: { x: 5, y: 60 } }]).points.tip,
    { x: 5, y: 30 },
  )
})
test("world pins track the wrist and ankle during torso motion", () => {
  const a = createCharacter(humanoidRig({ arm: 65, leg: 87 }))
  a.at(0)
    .reach("armR", { x: 100, y: -110 }, { duration: 0 })
    .reach("legL", { x: -30, y: 140 }, { duration: 0 })
    .idle()
  a.at(1).pose({ x: 31, angle: 10 })
  for (const t of [2, 0.2, 1.14, 0]) {
    const { points } = a.evaluate(t)
    near(points.handR, { x: 100, y: -110 })
    near(points.footL, { x: -30, y: 140 })
  }
  a.at(3).release("armR")
  assert.notEqual(a.evaluate(4).points.handR.x, 100)
})
test("absolute keyframes, interruption, holds, layers and blending", () => {
  const track = new Timeline(24, { x: 2 })
  track.to(1, { x: 0 }, { duration: 1, ease: linear })
  track.to(0, { x: 10 }, { duration: 2, ease: linear })
  assert.equal(track.at(frames(24)).x, 6)
  assert.equal(track.at(1.5).x, 3)
  assert.equal(track.at(10).x, 0)
  track.to(1, { x: 2 }, { duration: 0, mode: "add", layer: 1 })
  track.to(1, { x: 14 }, { duration: 1, hold: false, layer: 2 })
  assert.equal(track.at(1.5).x, 11)
  assert.equal(track.at(2.1).x, 2)
  assert.deepEqual(blend({ a: 1, b: 5 }, { b: 9 }, 0.5), { a: 1, b: 7 })
  track.keyframes([
    { at: 1, pose: { y: 3 } },
    { at: frames(72), pose: { y: 13 }, ease: linear },
  ])
  assert.equal(track.at(2).y, 8)
  assert.equal(spring()(1), 1)
})
test("sequence cursor, parallel duration and repeat", () => {
  const t = new Timeline()
  t.play(
    1,
    repeat(
      2,
      sequence(
        wait(0.5),
        parallel(tween({ x: 5 }, { duration: 0.5, mode: "add" }), wait(1)),
      ),
    ),
    tween({ y: 7 }, { duration: 0 }),
  )
  assert.equal(t.at(2).x, 5)
  assert.equal(t.at(3.5).x, 10)
  assert.equal(t.at(3.9).y, undefined)
  assert.equal(t.at(4).y, 7)
})
test("multiple instances, sockets, XML, ID scopes, output dimensions, fps", () => {
  const d = humanoidRig()
  const a = createCharacter(d),
    b = createCharacter(d)
  a.attach("test", {
    anchor: "gripR",
    art: '<defs><path id="m" d="M0 0h3"/></defs><use href="#m"/>',
  })
  b.attach("test", { anchor: "gripR", art: a.parts.test.art })
  a.at(0).raise().expression("happy")
  for (const fps of [24, 30, 60]) {
    const s = createScene({ width: 400, height: 500, fps }).add(a, b)
    const [first, second] = s.evaluate(frames(fps)).actors
    assert.notDeepEqual(first.points.gripR, second.points.gripR)
    near(first.points.gripR, apply(first.world.handR, { x: 0, y: 13 }))
    const svg = s.renderSVG(1, { width: 800, height: 1000 })
    assert.match(svg, /width="800" height="1000" viewBox="0 0 400 500"/)
    assert.match(svg, /id="asd0_m"/)
    assert.match(svg, /href="#asd1_m"/)
    assert.ok(svg.includes(first.points.gripR.x + " " + first.points.gripR.y))
    new SaxesParser({ xmlns: true }).write(svg).close()
    assert.equal(s.renderSVG(frames(fps)), s.renderSVG(1))
  }
})
test("random access and repeated hinge motion continuity", () => {
  const a = createCharacter(rig)
  a.track.procedural(0, (u) => ({ "first.angle": 90 * Math.sin(u * 20) }), {
    duration: 18,
  })
  a.parts.tip = { bone: "tip", art: '<circle r="5"/>' }
  const s = createScene({ width: 160, height: 160 }).add(a)
  const times = [0, 2.91, 4.1, 8.8, 11.21, 13.05, 17.99]
  const refs = times.map((t) => s.renderSVG(t))
  for (const i of [5, 1, 4, 0, 2, 6, 3, 4])
    assert.equal(s.renderSVG(times[i]), refs[i])
  let last = s.evaluate(0)
  for (let i = 1; i < 1080; i++) {
    const next = s.evaluate(frames(i))
    next.actors.forEach((a, j) => {
      for (const key of Object.keys(a.points)) {
        const p = a.points[key],
          q = last.actors[j].points[key]
        const limit = 3
        assert.ok(
          Math.hypot(p.x - q.x, p.y - q.y) < limit,
          "frame " + i + " " + key,
        )
      }
    })
    last = next
  }
})
async function withSequenceDir(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "asd-"))
  try {
    await run(dir)
  } finally {
    await rm(dir, { recursive: true })
    await assert.rejects(access(dir), { code: "ENOENT" })
  }
}

test("independent concurrent Node sequences", async (t) => {
  await withSequenceDir((first) =>
    withSequenceDir(async (second) => {
      const pending = new Set(
        [first, second].map((dir) => join(dir, "000008.svg")),
      )
      let release!: () => void
      const gate = new Promise<void>((resolve) => {
        release = resolve
      })
      const writeFile = fs.writeFile
      let expired = false
      const guard = setTimeout(() => {
        expired = true
        release()
      }, 30_000)
      const hook = t.mock.method(
        fs,
        "writeFile",
        async (...args: Parameters<typeof writeFile>) => {
          if (typeof args[0] === "string" && pending.delete(args[0])) {
            if (!pending.size) release()
            await gate
            assert.ok(!expired, "Timed out waiting for both first-frame writes")
          }
          return writeFile(...args)
        },
      )
      try {
        syncBuiltinESMExports()
        const exports = [first, second].map(async (dir, index) => {
          const width = [100, 120][index]
          const actor = createCharacter(rig)
          actor.parts.tip = { bone: "tip", art: '<circle r="5"/>' }
          actor.at(0).pose({ x: 30 }, { duration: 1 })
          const scene = createScene({ width, height: 100, fps: 30 }).add(actor)
          await writeSequence(scene, dir, 8, 2)
          const names = ["000008.svg", "000009.svg"]
          assert.deepEqual((await readdir(dir)).sort(), names)
          for (const [i, name] of names.entries())
            assert.equal(
              await readFile(join(dir, name), "utf8"),
              scene.renderSVG((8 + i) / 30),
            )
        })
        for (const result of await Promise.allSettled(exports))
          if (result.status === "rejected") throw result.reason
        assert.equal(pending.size, 0, "both exports reached the write barrier")
      } finally {
        clearTimeout(guard)
        hook.mock.restore()
        syncBuiltinESMExports()
      }
    }),
  )
})

test("partial sequence is cleaned up after a render error", async () => {
  await assert.rejects(
    withSequenceDir(async (dir) => {
      const scene = createScene({ width: 100, height: 100, fps: 30 }).add(
        ({ time }) => {
          if (time === 9 / 30) throw Error("second frame rejected")
          return '<circle r="1"/>'
        },
      )
      try {
        await writeSequence(scene, dir, 8, 2)
      } finally {
        assert.equal(
          await readFile(join(dir, "000008.svg"), "utf8"),
          scene.renderSVG(8 / 30),
        )
      }
    }),
    /second frame rejected/,
  )
})

test("relative starts, repeated waits and inclusive ends land on exact frames", () => {
  const actor = createCharacter(humanoidRig())
  actor.at(frames(6)).after(frames(12)).pose({ x: 50 }, { duration: 0 })
  assert.equal(actor.evaluate(frames(18)).pose.x, 50)
  assert.equal(actor.evaluate(frames(17)).pose.x, undefined)
  for (const fps of [24, 30, 60]) {
    const track = new Timeline(fps)
    track.play(
      0,
      repeat(1000, wait(frames(1))),
      tween({ x: 1 }, { duration: 0 }),
    )
    assert.equal(track.at(frames(1000)).x, 1)
    assert.equal(track.at(frames(999.999)).x, undefined)
    track.to(
      frames(1),
      { y: 10 },
      { duration: frames(5), hold: false, ease: linear },
    )
    assert.equal(track.at(frames(6)).y, 10)
    assert.equal(track.at(frames(7)).y, undefined)
  }
})
test("IK folds to either signed half turn within limits", () => {
  const r = structuredClone(rig)
  r.bones.tip.y = 40
  for (const bend of [1, -1] as const) {
    r.bones.second.limits = bend === 1 ? [0, 180] : [-180, 0]
    const goal = { chain: "arm", target: { x: 5, y: 0 }, bend }
    const folded = evaluate(r, {}, 0, [goal])
    near(folded.points.tip, goal.target)
    assert.equal(folded.pose["second.angle"], bend * 180)
    assert.equal(
      evaluate(r, {}, 0, [{ ...goal, weight: 0.5 }]).pose["second.angle"],
      bend * 90,
    )
  }
})
test("SVG scopes Unicode IDs and references without changing custom attributes", () => {
  const fragment = `<text>url(#ü色)</text><style>.a{fill:url(#ü色)}</style><defs><linearGradient id="ü色"/><path id='形' d="M0 0"/></defs><use data-id="abc" data-href="#形" href="#形" xlink:href='#形' fill="url(#ü色)" style="stroke:url('#ü色')"/>`
  const svg = createScene({ width: 1, height: 1 })
    .add(fragment, fragment)
    .renderSVG(0)
  new SaxesParser({ xmlns: true }).write(svg).close()
  assert.ok(svg.includes("<text>url(#ü色)</text>"))
  for (const prefix of ["asd0_", "asd1_"]) {
    assert.ok(svg.includes(".a{fill:url(#" + prefix + "ü色)}"))
    assert.ok(svg.includes(`id="${prefix}ü色"`))
    assert.ok(svg.includes(`id='${prefix}形'`))
    assert.ok(
      svg.includes(
        `data-id="abc" data-href="#形" href="#${prefix}形" xlink:href='#${prefix}形'`,
      ),
    )
    assert.ok(
      svg.includes(
        `fill="url(#${prefix}ü色)" style="stroke:url('#${prefix}ü色')"`,
      ),
    )
  }
})

test("actor parts share one ID scope; selector and timing text remain literal", () => {
  const actor = createCharacter({
    bones: {},
    parts: {
      panel: { art: '<rect id="panel"/>' },
      detail: {
        art: '<style>#panel{fill:red}</style><use href="#panel"/><animate begin="panel.click"/>',
      },
    },
  })
  const svg = createScene({ width: 8, height: 8 }).add(actor).renderSVG(0)
  assert.match(svg, /id="asd0_panel"/)
  assert.match(svg, /href="#asd0_panel"/)
  assert.match(svg, /#panel\{fill:red\}/)
  assert.match(svg, /begin="panel.click"/)
})
