import {
  createCharacter,
  createScene,
  human,
  frames,
  motion,
  parallel,
  repeat,
  sequence,
  tween,
  wait,
  spring,
  type Character,
} from "asdtoon"
import { writeFrame } from "asdtoon/node"
import { mkdirSync } from "node:fs"
import { designs } from "./short.js"
const folder = "output/studies"
mkdirSync(folder, { recursive: true })
async function study(
  name: string,
  direct: (actor: Character) => void,
  others: Character[] = [],
) {
  const actor = createCharacter(human(designs[1]))
  actor.at(0).pose({ x: 202, y: 340 }, { duration: 0 })
  direct(actor)
  const scene = createScene({
    width: others.length ? 800 : 410,
    height: 550,
    background: "#ffe4ba",
  }).add(actor, ...others)
  for (const frame of [0, 15, 30, 45, 60, 90, 120])
    await writeFrame(
      scene,
      folder + "/" + name + "-" + frame + ".svg",
      frames(frame),
    )
}
await study("custom", (a) => {
  a.parts.mouth = {
    bone: "head",
    z: 15,
    art: '<path d="M-19 -26q22 29 40 -6Q6 -24 -19 -26" stroke="#291738" stroke-width="4" fill="white"/>',
  }
  a.attach(
    "badge",
    "torso",
    '<path d="M22 -47l7 12 14 1 -11 10 4 12 -14 -6 -13 6 3 -12 -10 -10 14 -1Z" fill="white"/>',
    7,
  )
  a.at(0.2).wave()
})
await study("face", (a) => {
  a.at(0)
    .expression("confused")
    .after(0.4)
    .blink()
    .after(0.4)
    .expression("happy")
    .pose({ open: 0.7 })
    .after(0.8)
    .expression({ smile: -0.6, brow: -8 })
})
await study("fk", (a) =>
  a.track.keyframes([
    { at: 0, pose: { "armL.angle": 12, "foreL.angle": 0 } },
    { at: 1, pose: { "armL.angle": 80, "foreL.angle": 73 }, ease: spring() },
    { at: 2, pose: { "armL.angle": 30, "foreL.angle": 40 } },
  ]),
)
await study("ik", (a) => {
  a.at(0)
    .reach("armR", { x: 357, y: 280 }, { duration: 0 }, -1)
    .pose({ angle: 12 }, { duration: 2 })
    .idle()
  a.parts.marker = {
    z: 25,
    art: '<circle cx="357" cy="280" r="6" fill="red"/>',
  }
})
await study("composition", (a) => {
  const bob = motion(0.5, (track, t) =>
    track.procedural(t, (u) => ({ "head.y": 10 * Math.sin(u * Math.PI) }), {
      duration: 0.5,
    }),
  )
  a.track.play(
    0,
    parallel(
      repeat(3, bob),
      sequence(wait(0.25), tween({ open: 0.8 }), wait(0.6), tween({ open: 0 })),
    ),
  )
})
await study("prop", (a) => {
  a.attach(
    "phone",
    "gripL",
    '<rect x="-16" y="-34" width="32" height="62" rx="6" fill="#344068" stroke="black" stroke-width="4"/><circle cx="-7" cy="-25" r="4" fill="#9ee"/>',
  )
  a.at(0.25).raise("L")
})
await study("procedure", (a) => {
  a.track.procedural(0, (u) => ({ halo: 15 + 8 * Math.sin(8 * u) }), {
    duration: 2,
  })
  a.attach(
    "halo",
    "head",
    ({ pose }) =>
      `<ellipse cy="-206" rx="${pose.halo + 19}" ry="9" stroke="#ef8237" stroke-width="5" fill="none"/>`,
  )
})
const friend = createCharacter(human(designs[0]))
friend.at(0).pose({ x: 580, y: 340 }, { duration: 0 })
await study(
  "interaction",
  (a) => {
    a.at(0).lookAt(friend).wave().expression("happy")
    friend.at(0.3).lookAt(a).after(0.5).expression("confused").blink()
  },
  [friend],
)
console.log("Wrote eight studies to " + folder)
