import { mkdir, writeFile } from "node:fs/promises"
import { createCharacter, createScene, deformableLimb } from "asdtoon"
import { sheet } from "asdtoon/debug"
import {
  arms,
  beats,
  canvas,
  cup,
  design,
  landing,
  release,
} from "../skills/asdtoon-animator/examples/fixtures/contact.js"

const actor = createCharacter(design)
for (const options of arms) {
  const arm = deformableLimb(options)
  actor.parts[options.from] = { z: 1, art: arm.back }
  actor.parts[options.through] = { z: 3, art: arm.front }
}
actor.attach("cup", { anchor: "gripR", orientation: "world", z: 4, art: cup })
for (const { at, pose, duration } of beats) {
  if (at < release) actor.at(at).pose(pose, { duration })
}
const scene = createScene(canvas).add(actor)
await mkdir("output", { recursive: true })
await writeFile(
  "output/directed-elbows.svg",
  sheet(scene, [0, landing / 2, landing, release], 4),
)
