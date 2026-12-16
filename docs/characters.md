# Creating a character

Start with `const d = human({style:"puffs", body:125, arm:75, leg:80, width:42, head:0.9, eyes:1.1})`. Lengths are drawing units per segment. Width sets torso half-width. Head and eyes are multipliers. Style chooses bob, quiff or puffs. Customize skin, shirt, hair, pants, shoes, ink and stroke. The three [demo designs](../examples/short.ts) use this builder.

The torso origin is the hip. Head attaches at the neck. Local +y travels down a limb. Use torso and head, plus arm, fore, hand, leg, shin, foot and eye suffixed L or R. The armL/R and legL/R chains end at wrist and ankle. The face and gripL/R sockets are positioned inside the head and hands. Inspect `Object.keys(d.parts)` to find replacement slots, including eyebrows (browL/R), pupils, hair and clothing. Limb outlines have separate Line parts.

```ts
import { createCharacter, human } from "asdtoon"
const design = human({ style: "bob", shirt: "#57adbe" })
design.bones.foreR.limits = [-145, 145]
design.bones.antenna = { parent: "head", y: -156 }
design.parts.aerial = {
  bone: "antenna",
  z: 12,
  art: '<path d="M0 0q20 -38 0 -48" stroke="#372140" stroke-width="6" fill="none"/>',
}
const actor = createCharacter(design)
actor.attach(
  "mouth",
  "head",
  ({ pose }) =>
    `<ellipse cy="-23" rx="9" ry="${2 + pose.open * 10}" fill="#281738"/>`,
  15,
)
actor.at(0).pose({ "antenna.angle": 20, open: 0.7 })
```

## Build from scratch

A Design is a Rig with parts and optional initial channels. This small pendulum has a custom pivot and a mount for interchangeable artwork.

```ts
import { createCharacter, type Design } from "asdtoon"
const pendulum: Design = {
  bones: { rod: { x: 160, y: 30, pivot: { x: 10, y: 5 }, limits: [-65, 65] } },
  sockets: { end: { bone: "rod", point: { x: 10, y: 100 } } },
  parts: {
    rod: {
      bone: "rod",
      art: '<path d="M10 5V100" stroke="#384364" stroke-width="6"/>',
    },
  },
}
const actor = createCharacter(pendulum)
actor.attach(
  "weight",
  "end",
  '<path d="M-20 0L0 -25L20 0L0 25Z" fill="#e75a42"/>',
)
actor.track.procedural(
  0,
  (u) => ({ "rod.angle": 50 * Math.sin(u * 8 * Math.PI) }),
  { duration: 5 },
)
```

Bone x/y locate its pivot in parent coordinates. Animate `name.x`, `name.y`, `name.angle` and `name.scale`. Root x, y, angle, scale and numeric mirror (1 flips horizontally) affect all bones. Snap mirror with duration 0. A part without a bone uses scene coordinates. Lower z draws first, ties keep declaration order. Use fractional z to insert art. Callbacks receive evaluated State. Scope IDs uniquely within one actor and use trusted markup.

For IK, declare `chains: {armR:{upper:"armR",lower:"foreR",end:"handR",bend:1}}`. Use a direct upper → lower → end joint hierarchy. Keep both segments nonzero.

Angles in `limits` are inclusive local degrees. For two equal links aligned along local +y at rest, use `bend: 1` with lower-joint limits `[0, 180]` for a positive fold, or `bend: -1` with `[-180, 0]` for a negative fold. Targeting the shoulder folds the elbow to the permitted half turn. At half weight from a straight pose, the elbow reaches +90° or −90° respectively. If the links differ in length, the wrist cannot get closer to the shoulder than the length difference.

To lock a tool tip, define a chain ending at a socket fixed on the lower link. A rotating hand beyond the wrist adds another degree of freedom. Animate that angle separately.
