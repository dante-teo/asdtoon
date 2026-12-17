import { Resvg } from "@resvg/resvg-js"
import { writeFileSync, mkdirSync } from "node:fs"
import { grid } from "./contours.js"
import { checks, probe } from "./occlusion.js"
import { samples } from "./geometry.js"
const directory = process.env.ASDTOON_OUTPUT_DIR ?? "output";
// Explicit destinations are exclusively claimed by one run.
mkdirSync(directory, { recursive: process.env.ASDTOON_OUTPUT_DIR === undefined });
for (const [name, svg] of Object.entries({
  checks: checks(),
  repro: probe().scene.renderSVG(1),
  contours: grid(),
  weighted: samples(),
})) {
  const raster = new Resvg(svg, { font: { loadSystemFonts: false } }).render()
  writeFileSync(directory + "/" + name + ".png", raster.asPng())
}
