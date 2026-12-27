import {
  createCharacter,
  createScene,
  humanoidRig,
  placed,
  transform,
  type Point,
} from "asdtoon"

export const table = { x: 175, y: 139 }
export const pickup = 1,
  putdown = 3
const mug = `<g data-cup="1">
  <path d="M12 -8H8A8 8 0 0 0 8 8H12" fill="none" stroke="#b84129" stroke-width="5"/>
  <path d="M9 -13H39V9Q39 16 32 16H16Q9 16 9 9Z" fill="#ee623c"/>
  <ellipse cx="24" cy="-13" rx="14" ry="3" fill="#673729" stroke="#ff9761" stroke-width="2"/>
  <path d="M15 -7V6" stroke="#ffac73" stroke-width="3" stroke-linecap="round"/>
</g>`

export function cupShot(debug = false, handleX = table.x) {
  const target = { x: handleX, y: table.y }
  const arm = 36
  const rig = humanoidRig({ arm, body: 80, shoulderWidth: 54 })

  const tip = {
    parent: rig.chains.armR.lower,
    y: arm + rig.sockets.gripR.point!.y,
  }
  const actor = createCharacter({
    ...rig,
    bones: { ...rig.bones, tip },
    chains: {
      ...rig.chains,
      handle: { ...rig.chains.armR, end: "tip", bend: -1 as const },
    },
  })
  const rest = { "armR.angle": 14, "foreR.angle": -87 }
  actor
    .at(0)
    .pose({ x: 85, y: 153, ...rest }, { duration: 0 })
    .lookAt(target, { duration: 0 })
  actor.at(0.4).reach("handle", target, { duration: 0.5 })

  actor
    .at(pickup)
    .pose({ "armR.angle": -35, "foreR.angle": -96 }, { duration: 0 })
    .release("handle", { duration: 0.55 })
    .lookAt({ x: 260, y: 35 })
  actor.at(1.12).blink()

  actor.at(1.55).pose({ open: 1, tilt: -6 }, { duration: 0.16 })
  actor.at(1.71).pose({ open: 0.35, tilt: 3 }, { duration: 0.21 })
  actor.at(1.92).pose({ open: 0, tilt: 0 }, { duration: 0.18 })
  actor.at(2.35).lookAt(target).reach("handle", target, { duration: 0.55 })
  actor
    .at(putdown)
    .pose(rest, { duration: 0 })
    .release("handle", { duration: 0.55 })

  const touches = (time: number) => {
    const grip = actor.evaluate(time).points.gripR
    return Math.hypot(grip.x - target.x, grip.y - target.y) < 1e-6
  }
  const acquired = touches(pickup)
  if (acquired && !touches(putdown))
    throw Error("Restage the return before releasing the cup")
  const held = (time: number) => acquired && time >= pickup && time < putdown

  const sleeve = `<path d="M0 0V${arm}" stroke="#146864" stroke-width="21" stroke-linecap="round"/>`
  actor.parts.body = {
    bone: "torso",
    art: '<rect x="-37" y="-58" width="74" height="85" rx="19" fill="#19827c"/><path d="M-13 -80V-58Q0 -29 13 -58V-80" fill="#ffbc88"/>',
  }
  actor.parts.head = {
    bone: "head",
    z: 1,
    art: ({ pose: p }) => `
    <circle cy="-26" r="37" fill="#302639"/>
    <rect x="-26" y="-48" width="62" height="56" rx="24" fill="#ffbc88"/>
    <path d="M-32 -13Q-45 -62 0 -62Q34 -62 37 -39Q16 -36 4 -45Q-5 -29 -24 -28Z" fill="#302639"/>
    <circle cx="-24" cy="-14" r="8" fill="#ffbc88"/>
    <g fill="#302639" transform="translate(${3 * (p.gazeX ?? 0)} ${3 * (p.gazeY ?? 0) - 21}) scale(1 ${1 - 0.9 * (p.blink ?? 0)})">
      <ellipse rx="3" ry="5"/><ellipse cx="23" rx="3" ry="5"/>
    </g>
    <ellipse cx="12" cy="-6" rx="6" ry="${1 + 5 * (p.open ?? 0)}" fill="#762e35"/>`,
  }
  actor.parts.surface = {
    z: 2,
    art: `<path d="M0 148H240V190H0Z" fill="#e6b57a"/><ellipse cx="${handleX + 24}" cy="155" rx="21" ry="4" fill="#c28a58"/>`,
  }
  actor.parts.upper = { bone: "armR", z: 3, art: sleeve }
  actor.parts.lower = {
    bone: "foreR",
    z: 4,
    art:
      sleeve +
      '<path d="M0 31V48" stroke="#ffbc88" stroke-width="13" stroke-linecap="round"/>',
  }
  const resting = placed(transform(target.x, target.y), mug)
  actor.parts.resting = {
    z: 5,
    art: ({ time }) => (held(time) ? "" : resting),
  }
  actor.attach("carried", {
    anchor: "gripR",
    orientation: "world",
    z: 5,
    art: ({ time }) => (held(time) ? mug : ""),
  })
  actor.parts.fingers = {
    bone: "gripR",
    z: 6,
    art: '<ellipse rx="9" ry="7" fill="#ffbc88"/><path d="M-5 2H0" stroke="#d48058" stroke-linecap="round"/>',
  }
  const scene = createScene({
    width: 240,
    height: 190,
    background: "#faf0dc",
  }).add(actor, '<path d="M0 166H240V190H0Z" fill="#8e5141"/>')
  if (debug)
    scene.add(({ time, actors: [s] }) => {
      const mark = (p: Point, r: number, color: string) =>
        `<circle cx="${p.x}" cy="${p.y}" r="${r}" stroke="${color}" stroke-width="2" fill="none"/>`
      return (
        mark(target, 7, "#ad005c") +
        mark(s.points.handR, 4, "#1641ba") +
        mark(s.points.gripR, 3, "#005632") +
        `<text x="10" y="182" font-family="monospace" font-size="12" fill="white">F${Math.round(time * scene.fps)}  ${held(time) ? "HELD" : "TABLE"}</text>`
      )
    })
  return { actor, scene }
}
