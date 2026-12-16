import { createHash } from "node:crypto"
const sdk: typeof import("asdtoon") = await import(process.argv[2] ?? "asdtoon")
const rig = {
  bones: { a: {}, b: { parent: "a", x: 55 }, c: { parent: "b", x: 55 } },
  chains: { hinge: { upper: "a", lower: "b", end: "c" } },
}
const art = sdk.limb({
  from: "a",
  through: "b",
  to: "c",
  width: [25, 20, 14],
  fill: "teal",
  outline: { color: "black", width: 2 },
})
const scene = sdk.createScene({ width: 800, height: 240 })
for (let i = 0; i < 4; i++) {
  const actor = sdk.createCharacter({ ...rig, parts: { link: { art } } })
  actor
    .at(0)
    .pose({ x: 100 + i * 180, y: 110 }, { duration: 0 })
    .pose({ "a.angle": 80 }, { duration: 2 })
  scene.add(actor)
}
const times = Array.from({ length: 120 }, (_, i) => i / 60),
  seek = times.map((_, i) => times[(i * 47) % 120])
const states = times.map((t) => scene.evaluate(t))
let sum = 0
function measure(name: string, fn: (i: number) => number, n = 12) {
  const runs = []
  for (let pass = 0; pass < 8; pass++) {
    const t = performance.now()
    for (let j = 0; j < n; j++) for (let i = 0; i < 120; i++) sum += fn(i)
    if (pass) runs.push((performance.now() - t) / n)
  }
  console.log(name, runs.sort((a, b) => a - b)[3].toFixed(3))
}
measure("sequential", (i) => scene.evaluate(times[i]).actors[0].points.c.x)
measure("permuted", (i) => scene.evaluate(seek[i]).actors[0].points.c.x)
measure("FK", (i) => sdk.evaluate(rig, { "a.angle": i }).points.c.x)
measure(
  "FK+IK",
  (i) =>
    sdk.evaluate(rig, { "a.angle": i }, 0, [
      { chain: "hinge", target: { x: 50, y: i } },
    ]).points.c.x,
)
measure("geometry", (i) =>
  states[i].actors.reduce((n, s) => n + sdk.draw(art, s).length, 0),
)
measure("SVG", (i) => scene.renderSVG(times[i]).length)
const test = sdk.createCharacter({ ...rig, parts: {} })
test.at(0).reach("hinge", (t) => ({ x: 50, y: t * 40 }), { duration: 0 })
measure("reach", (i) => test.evaluate(times[i]).points.c.x)
const history = sdk.createScene({ width: 200, height: 200 }).add(test)
for (let n = 0; n < 3; n++)
  test.attach("rect" + n, {
    anchor: "c",
    art: "<rect/>",
    orientation: "gravity",
    swing: {},
  })
measure("3 swings", (i) => history.renderSVG(times[i]).length, 3)
const track = new sdk.Timeline()
for (let i = 0; i < 500; i++) track.to(i / 250, { x: i })
const start = performance.now()
track.at(0)
console.log("prepare500", performance.now() - start)
measure("500 clips", (i) => track.at(times[i]).x, 2)
console.log(
  process.version,
  process.resourceUsage().maxRSS,
  sum,
  createHash("sha256")
    .update(times.map((t) => scene.renderSVG(t)).join(""))
    .digest("hex"),
)
