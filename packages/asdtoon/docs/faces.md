# Mapping controls to artwork

```ts
import { createCharacter, faceRig } from "asdtoon"
const dot = '<circle r="4" fill="black"/>'
const actor = createCharacter({
  bones: { axis: {} },
  gaze: { bone: "axis" },
  parts: {
    features: {
      bone: "axis",
      art: faceRig({
        L: { x: -16, y: 0, pupil: dot, range: { x: 3, y: 2 } },
        R: { x: 16, y: 0, pupil: dot },
        map: (p) => ({ browL: (p.browL ?? 0) - 6 * (p.accent ?? 0) }),
      }),
    },
  },
})
actor.at(0).expression("happy", { intensity: 0.5 })
actor.at(1).expression({ accent: 1, blinkR: 1, smile: -0.2 })
actor.at(2).expression({ accent: 0, blinkR: 0 })
```

The mapping affects drawing. A custom channel such as `accent` persists until you reset or release it. Set a custom gaze bone on headless rigs. For nonrectangular pupil travel, clip the artwork to its eye shape.
