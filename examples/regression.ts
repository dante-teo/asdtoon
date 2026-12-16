import { Resvg } from "@resvg/resvg-js"
import { writeFileSync, mkdirSync } from "node:fs"
import { grid } from "./contours.js"
import { checks, probe } from "./occlusion.js"
import { samples } from "./geometry.js"
mkdirSync("output", { recursive: true })
for (const [name, svg] of Object.entries({
  checks: checks(),
  repro: probe().scene.renderSVG(1),
  contours: grid(),
  weighted: samples(),
})) {
  const raster = new Resvg(svg, { font: { loadSystemFonts: false } }).render()
  writeFileSync("output/" + name + ".png", raster.asPng())
}
