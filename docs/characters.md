# Rigs and instances

The [orb](../examples/orb.ts) keeps a custom illustration intact and maps gaze to its own bone. The [strict consumer](../examples/consumer.ts) uses a humanoid rig and inferred socket names. Keep the inferred design type for completion. The instance owns its schedule and a shallow copy of its part records. Treat nested design values as shared.

## Views, attachments and reusable performance

```ts
import { createCharacter, type Design } from "asdtoon"
const design: Design = {
  bones: { pivot: {}, tip: { parent: "pivot", x: 45 } },
  parts: {},
  views: {
    base: {},
    intermediate: { offsets: { "tip.x": -10 } },
    side: { offsets: { "tip.x": -25 }, sockets: { end: { bone: "tip" } } },
  },
  performance: {
    actions: { rotate: (cue, o) => cue.pose({ "pivot.angle": 75 }, o) },
  },
}
const actor = createCharacter(design, {
  fps: 60,
  performance: { reactionDelay: 0.1 },
})
actor.attach("marker", {
  anchor: "tip",
  art: '<rect width="8" height="20"/>',
  orientation: "gravity",
  swing: { stiffness: 120, damping: 16 },
  z: 2,
})
actor.at(0).perform("rotate", { duration: 1 })
actor.at(2).turnTo("side", [{ view: "intermediate", before: 0.2 }])
actor.at(3).turnTo("base")
```

A view starts from the original design. Use a view patch to change a socket and its attached part together. Use a pose for continuous movement between beats.

`perform` applies a design’s reaction delay and dispatches its named action. Calling a gesture directly bypasses that dispatch. [Cross-design performance](../examples/celebrate.ts)
