# Compatible contour interpolation

The optional `asdtoon/contours` module only deals with points and numbers. Bind corresponding vertices once. Animate target names as ordinary pose channels.

```ts
import { createCharacter, createScene, path } from "asdtoon"
import { radial, resample, morph, contour } from "asdtoon/contours"
const rest = radial(32, 60)
const shape = morph(rest, {
  wide: rest.map(({ x, y }) => ({ x: x * 1.4, y: y * 0.75 })),
  polygon: resample(radial(40, 5), 60),
})
const actor = createCharacter({
  bones: { center: { x: 65, y: 55 } },
  parts: {
    loop: {
      bone: "center",
      art: (s) => path(contour(shape(s.pose), 0.8), { fill: "teal" }),
    },
  },
})
actor.at(0).pose({ wide: 1 }, { duration: 1 })
actor.at(0.6).pose({ wide: 0, polygon: 1 }, { duration: 1 })
const scene = createScene({ width: 130, height: 110 })
console.log(scene.add(actor).renderSVG(0.75).length)
```

- radial accepts a nonnegative radius or a function of radians and sample index. The default is 64 rays starting at +X, clockwise with Y down. One radius per ray represents star-shaped outlines. A function can apply localized or periodic changes.
- resample takes a closed polyline and returns evenly spaced points along its perimeter. Omit the repeated endpoint. Preserve sharp corners by choosing counts compatible with edge lengths or supply landmarks directly. Alignment is explicit. Reverse winding and rotate the array to match the first landmark where necessary. Equal sample counts alone do not establish semantic correspondence.
- morph snapshots the rest and target arrays. Each vertex is rest plus the sum of weighted differences from rest. Missing weights are zero. There is no normalization or clamping. Spring easing can overshoot. For a transition between targets, key the outgoing weight to zero and incoming weight to one together. Replacement tweens capture the current same-layer weights even when interrupted. This gives position continuity, without guaranteeing velocity continuity. A final override remains independent.
- contour emits closed SVG path data. Smoothing ranges from straight segments at zero to uniform Catmull-Rom tangents at one. Cubic smoothing can overshoot. At least three finite points are required. Mismatched counts, invalid radii and zero-perimeter resampling throw. Self-intersections, mismatched winding and collapsed targets are the author's responsibility.

## Decision

The [Bloub architecture](https://github.com/jeremy-prt/bloub/blob/main/docs/architecture.md) and [engine](https://github.com/jeremy-prt/bloub/blob/main/src/bot/engine.ts) illustrate the value of angular correspondence, separate feature transitions and preserving an interrupted composite. Our existing timeline already samples overlapping numeric changes at arbitrary times. The missing operations were generating point sets, matching sample counts, mixing vertex displacements and constructing smooth closed paths. The [fixture](../examples/contours.ts) gives two subfeatures separate controls while the outer loop changes target.

No additional clock, state machine or skeletal dependency is required. Parsing arbitrary SVG, automatically matching landmarks, inferring holes or changing topology and tweening unrelated path commands are deferred. Use custom callbacks for those mappings. Compatible Bézier controls can also be animated with ordinary numeric channels or weighted skinPath vertices.
