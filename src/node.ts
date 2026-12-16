import { mkdir, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { frames, type Scene, type Size, type Time } from "./index.js"
export async function writeFrame(
  scene: Scene,
  path: string,
  time: Time,
  size?: Size,
) {
  await writeFile(path, scene.renderSVG(time, size))
}
export async function writeSequence(
  scene: Scene,
  dir: string,
  start: number,
  count: number,
  size?: Size,
) {
  if (![start, count].every((n) => Number.isSafeInteger(n) && n >= 0))
    throw Error("Expected nonnegative frame indices")
  await mkdir(dir, { recursive: true })
  for (let i = start; i < start + count; i++)
    await writeFrame(
      scene,
      join(dir, String(i).padStart(6, "0") + ".svg"),
      frames(i),
      size,
    )
}
