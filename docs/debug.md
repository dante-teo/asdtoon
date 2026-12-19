# Inspecting samples

```ts
import { createCharacter, createScene } from "asdtoon"
import { overlay, sheet } from "asdtoon/debug"
const a = createCharacter({
  bones: { base: {}, end: { parent: "base", x: 30 } },
  parts: {},
})
a.at(0).pose({ x: 40, y: 40 }, { duration: 0 })
const scene = createScene({ width: 140, height: 100 }).add(a)
const trace = a.inspect(0.5)
const analysis = a.explain("x", 0.5)
const grid = sheet(scene, [0, 0.25, 0.5, 1], 2)
const annotated = scene.add(overlay(a, 0.5)).renderSVG(0.5)
```

Use `explain` to identify which edit wins on a channel. Use `inspect` when the pose looks right but a layer or attachment appears in the wrong place. The overlay bounds cover joints and sockets, so inspect the rendered frame for artwork extending beyond them.

For frame-specific overlays, trails and paired measurements, [generate the M2 evidence bundle](m2/README.md#generate-the-m2-evidence-bundle).
