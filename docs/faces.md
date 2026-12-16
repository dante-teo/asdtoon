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

The map returns a local patch for drawing. It leaves evaluation unchanged. Each eye accepts white, pupil (including highlights), lid, brow and browY. Use SVG strings or functions receiving the mapped State. Supply cheek, mouth, mouthAt and ink on the rig. Empty strings hide features. Each control accepts an additive L or R suffix for gazeX, gazeY, blink, wide, squint, brow, slope, curve, browAngle, asym and blush. Positive Y is down, browAngle uses degrees. Gaze clamps each axis independently within range. Eye opening scales the drawing vertically, then switches to the lid near closure. Use clipped artwork for nonrectangular travel limits.

Smile and open bend the default mouth. Smirk moves its right corner in drawing units. For custom mouths use the mapped pose directly. Named expressions reset the original preset channels. Explicitly reset custom channels, or use temporary overrides. The optional design gaze bone supplies the local reference for tracking, tilt and tiltHead. Set gaze.origin to a socket or bone for an offset origin. Without configuration tracking uses head and the optional face socket.

Set L or R to false to omit that eye and its dependent features. Eye.art replaces the complete local feature with a static fragment or callback. Set track or blink to false to opt out of pupil translation or automatic aperture scaling independently. The pose remains available to custom drawing callbacks.
