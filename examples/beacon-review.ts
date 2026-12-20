import { Resvg } from "@resvg/resvg-js"
import { createCharacter } from "asdtoon"
import { compareMotion, coverage } from "./artwork-review.js"

function beacon(radius: number) {
  const actor = createCharacter(
    {
      bones: { lamp: { x: 24, y: 24 } },
      parts: {
        light: { bone: "lamp", art: `<circle r="${radius}" fill="orange"/>` },
      },
    },
    { fps: 24 },
  )
  actor.track.to(0, { x: 32 }, { duration: 1 })
  return actor
}

const original = beacon(6),
  revised = beacon(12)
const samples = Array.from({ length: 25 }, (_, i) => i)
console.log("Motion differences", compareMotion(original, revised, samples))
const measure = (actor: typeof original, frame: number) =>
  coverage(actor, frame, { width: 64, height: 48 }, 16, (svg) =>
    new Resvg(svg, { font: { loadSystemFonts: false } }).render(),
  )

console.table(
  samples.flatMap((frame) => {
    const before = measure(original, frame),
      after = measure(revised, frame)
    const delta = after.inside - before.inside
    return after.outside ||
      !after.inside ||
      Math.abs(delta) > before.inside * 0.25
      ? [{ ...after, delta }]
      : []
  }),
)
