import {
  apply,
  createCharacter,
  createScene,
  humanoidRig,
  placed,
  surfaceStroke,
  transform,
  type Point,
  type State,
  type Side,
} from "asdtoon"

export const page = (t: number) => transform(64 + 6 * Math.min(t, 1), 49, -6)
export const tip = { x: 0, y: 28 }
const heart = Array.from({ length: 81 }, (_, i) => {
  const a = (Math.PI * i) / 40
  return {
    time: i / 80,
    x: 103 + 32 * Math.sin(a) ** 3,
    y:
      72 -
      2 *
        (13 * Math.cos(a) -
          5 * Math.cos(2 * a) -
          2 * Math.cos(3 * a) -
          Math.cos(4 * a)),
  }
})
const angle = 32
export const stroke = surfaceStroke(page, heart, { tip, angle })

function svgPoints(points: Point[]) {
  return points.map(({ x, y }) => x + "," + y).join(" ")
}

function arm(side: Side) {
  return (s: State) => {
    const points = svgPoints(
      ["arm", "fore", "hand", "grip"].map((key) => s.points[key + side]),
    )
    return `<g fill="none"><polyline points="${points}" stroke="#492e38" stroke-width="31"/>
      <polyline points="${points}" stroke="#ffc499" stroke-width="26"/></g>`
  }
}

export function writingShot() {
  const rig = humanoidRig({ arm: 83, shoulderWidth: 120 })
  const actor = createCharacter({
    ...rig,
    initial: { x: 170, y: 293 },
    chains: {
      write: { ...rig.chains.armR, end: "gripR", bend: -1 },
      rest: { ...rig.chains.armL, end: "gripL", bend: 1 },
    },
    parts: {
      left: { art: arm("L") },
      right: { art: arm("R") },
    },
  })
  actor
    .at(0)
    .reach("write", stroke.grip(), { duration: 0 })
    .reach("rest", (t) => apply(page(t), { x: 23, y: 87 }), { duration: 0 })
  const upright = { orientation: "world", scale: false } as const
  actor.attach("palm", {
    ...upright,
    anchor: "gripL",
    z: 1,
    art: '<path d="M-14 1V-12Q-10-20-6-12V-18Q-2-25 2-18V-14Q7-20 10-12L13 1Q16 17 1 19" stroke="#492e38" stroke-width="2" fill="#ffc499"/>',
  })
  actor.attach("pencil", {
    ...upright,
    anchor: "gripR",
    angle,
    z: 2,
    art: '<path d="M-4-58H4V17L0 28L-4 17Z" fill="#f6aa38" stroke="#492e38" stroke-width="2"/><path d="M-4 17H4L0 28Z" fill="#ffe1ad"/><path d="M-2 23H2L0 28Z" fill="#492e38"/>',
  })
  actor.attach("fingers", {
    ...upright,
    anchor: "gripR",
    z: 3,
    art: '<path d="M12 5Q-7 15-10 5Q-12 0-6-2L6-6Q14-9 18-1" fill="#ffc499" stroke="#492e38" stroke-width="2"/>',
  })
  const scene = createScene({
    width: 340,
    height: 230,
    background: "#c48f6a",
  }).add(
    ({ time }) => {
      const frame = stroke.sample(time)
      const line = svgPoints(frame.ink())
      return placed(
        frame.page,
        `<rect width="178" height="154" rx="5" fill="#fffae9"/>
        <path d="M39 0V154" stroke="#f4b8aa"/>
        <polyline points="${line}" fill="none" stroke="#b13a52" stroke-width="3"/>`,
      )
    },
    actor,
    '<rect y="219" width="340" height="11" fill="#825044"/>',
  )
  return { actor, scene }
}
