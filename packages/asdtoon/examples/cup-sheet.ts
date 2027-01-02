import { mkdir, writeFile } from "node:fs/promises"
import { sheet } from "asdtoon/debug"
import { cupShot, pickup, putdown } from "./cup.js"

const { scene } = cupShot(true)
const start = pickup * scene.fps,
  end = putdown * scene.fps
const frames = [
  0,
  45,
  start - 1,
  start,
  75,
  102,
  156,
  174,
  end - 1,
  end,
  195,
  216,
]
await mkdir("output", { recursive: true })
const grid = sheet(
  scene,
  frames.map((f) => f / scene.fps),
  4,
)
await writeFile(
  "output/cup.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="610">
<rect width="960" height="40" fill="#fff9ed"/>
<g font-family="monospace" font-size="14" font-weight="bold">
<text x="12" y="25" fill="#302639">Cup contact / ${scene.fps} fps</text>
<text x="260" y="25" fill="#ad005c">Table target</text>
<text x="500" y="25" fill="#1641ba">Wrist / handR</text>
<text x="740" y="25" fill="#005632">Grip / gripR</text>
</g><g transform="translate(0 40)">${grid}</g></svg>`,
)
