# Connected geometry and clothing

Use bone names, socket names or a point along a link. Widths are diameters in drawing units, scaled by absolute actor scale. A number means constant width. An array supplies one width per node. Use an array for multiple intermediate joints.

```ts
import { createCharacter, limb, segments, silhouette, clipped } from "asdtoon"
const actor = createCharacter({
  bones: { a: {}, b: { parent: "a", x: 45 }, c: { parent: "b", x: 40 } },
  parts: {},
})
const outline = { color: "#222", width: 2 }
const bar = {
  from: "a",
  through: "b",
  to: "c",
  width: [20, 17, 12],
  fill: "#ccc",
}
actor.parts.link = { region: "upper", art: limb({ ...bar, outline }) }
actor.at(0).pose({ "b.angle": 70 }, { duration: 1 })
const cloth = segments({
  ...bar,
  to: { from: "b", to: "c", at: 0.8 },
  width: [25, 22, 18],
  fill: "teal",
})
actor.wear({
  covers: ["upper"],
  parts: {
    link: {
      art: silhouette(
        outline,
        {
          bone: "a",
          shape: '<rect x="-20" y="-20" width="35" height="40"/>',
          fill: "teal",
        },
        ...segments(bar),
        ...cloth,
      ),
    },
  },
})
actor.wear(
  {
    parts: {
      patch: {
        bone: "b",
        z: 2,
        art: clipped(
          "edge",
          '<circle r="7"/>',
          '<rect x="-10" width="20" height="5" fill="gold"/>',
        ),
      },
    },
  },
  "extras",
)
```

An outfit replaces its slot for all sampled times. Use a view or procedural art for a scheduled change. Bind weighted vertices in scene coordinates before scheduling motion. [Geometry example](../examples/geometry.ts)

## Foreground boundaries

Keep crossing links on independently ordered parts. Joining a whole silhouette can erase the forearm border over the torso. Shirt sleeves use link fractions, with the elbow at 1 and wrist at 2. [Occlusion example](../examples/occlusion.ts)

### Shirt drawing order

For a torso at `z: 4`, set the shirt base to 5. Trim draws at 6 and the left arm at 7. The explicit right arm depth of 9 is absolute. Omitting `z` gives a base of 0, trim at 1 and arms at 2 unless overridden.

```ts
import { rect, shirt } from "asdtoon"

const outfit = shirt({
  z: 5,
  torso: rect({ x: -50, y: -98, width: 100, height: 105 }),
  trim: rect({ x: -40, y: -60, width: 80, height: 4, fill: "teal" }),
  fill: "white",
  skin: "#ffd2b8",
  outline: { color: "#27253e", width: 3 },
  depth: { R: 9 },
})
```
