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

Inspect reports base and constrained poses, final state, view, sorted part names, resolved part matrices, active clips including held samples, IK goals, gaze targets and weighted overrides. Explain reports direct contributors to one property without resolving drawing order or attachment history. It does not infer dependencies inside arbitrary callbacks. Timeline.active returns sampled clips in evaluation order. Keep callbacks pure. Inspect samples the same pose as explain and can also evaluate earlier times for swinging attachments.

Overlay emits one static fragment at a timestamp. Cyan links and labels identify joints, red and green show local axes, gold marks sockets and magenta marks IK goals. Bounds cover joint and socket positions only. Sheet uses rows of nested SVGs with separate ID scopes. Sizes are per cell. Use asdtoon/node for frame sequences.

For frame-specific overlays, trails and paired measurements, [generate the M2 evidence bundle](m2/README.md#generate-the-m2-evidence-bundle).
