# Rigs and instances

A Rig contains bones, optional sockets and optional two-link chains. Each bone has parent, x, y, angle, scale, pivot and limits. Missing parents denote roots. Local points are transformed around the pivot. Joint positions represent transformed pivots. Each socket provides a bone and optional local point. Chains specify consecutive upper, lower and end bones. Invalid hierarchies fail when creating the instance.

Use `createCharacter({bones:{hub:{}, end:{parent:"hub", x:80}}})` or spread a reusable rig into a design. Add optional parts keyed by name. Each has art and optional bone or socket, z and region. Without a bone the fragment uses scene coordinates. Instance part records are shallow copies. Treat nested options, shared designs and callbacks as immutable. Mutate the instance's parts map for local replacements.

`humanoidRig({body,arm,leg,shoulderWidth,hipWidth,head})` accepts positive lengths and a head scale. Its torso origin is the hip. Arms and legs extend along local +Y. The torso and head are joined to paired arm, fore, hand, leg, shin and foot bones suffixed L or R. Chains armL/R and legL/R end at wrists and ankles. Sockets include face and gripL/R. Use the literal return type for anchor and chain completion. Widening to Design permits dynamic names.

Root x, y, angle, scale, mirror and optional scaleX and scaleY are pose channels. Rotation uses clockwise degrees. Nonuniform root scale changes bone positions and local artwork. Scene-space capsule diameters follow uniform scale only.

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

Views are discrete named patches. Each starts from the original parts and sockets. Use parts with null to hide artwork, or change z, bone and art. Offsets add to sampled channels before constraints. Maintain compatible bone names. Intermediate times count backward from the destination. Animate additional values with pose.

Use perform for delayed dispatch and per-design action overrides. Built-in dispatch supports wave and raise on R, nod, shake, blink, idle and shrug. Direct calls bypass dispatch and reactionDelay. Procedural gestures use movementSpeed, gestureAmplitude and headMotion unless overridden by explicit duration or intensity. Blink uses blinkDuration and independent intensity. Poses, custom actions and numeric tracks retain their authored timing. Use initial for resting channels and explicit cues for recurring motion.
