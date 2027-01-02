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

Match winding and starting landmarks before interpolating. Two loops with the same vertex count can still pair the wrong features. Keep sharp corners aligned when resampling. Key the outgoing weight to zero as the incoming one approaches one. Spring easing can push vertices beyond either outline.

The [contour example](../examples/contours.ts) animates two subfeatures independently during an interrupted transition. Shapes with different topology need an authored correspondence.
