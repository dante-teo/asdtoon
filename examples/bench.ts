import { short, duration } from "./short.js"
import { frames } from "asdtoon"
import { cpus } from "node:os"
const scene = short(),
  count = duration * 60
console.log(process.version, cpus()[0].model, count, "frames per pass")
for (const mode of ["evaluate", "renderSVG"] as const) {
  let checksum = 0
  const runs = []
  for (let pass = 0; pass < 6; pass++) {
    const start = performance.now()
    for (let i = 0; i < count; i++) {
      const value = scene[mode](frames(i))
      checksum +=
        typeof value === "string" ? value.length : value.actors[0].points.head.x
    }
    if (pass) runs.push(performance.now() - start)
  }
  const median = runs.sort((a, b) => a - b)[2]
  console.log(
    mode,
    (median / count).toFixed(3),
    "ms/frame",
    Math.round((count * 1000) / median),
    "fps",
    checksum,
  )
}
