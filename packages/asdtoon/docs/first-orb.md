# First character: give an illustration a gaze

Start with [orb.ts](../examples/orb.ts), a consumer function, not an SDK preset. Copy it beside your ESM entry point. Keep the plum group intact in the `face` part; the art callback changes just the black eye and lid. A cue changes numbers, not pixels: `blink` shrinks the eye's vertical radius from 4 to 0 and reveals the line, while `gazeX/Y` move its centre up to three art units. Change those mappings to suit your drawing.

```ts
import { createScene } from 'asdtoon'
import { orb } from './orb.js'
const actor = orb(), twin = orb()
actor.at(1).lookAt({ x: 100, y: 30 }, { duration: 0 }).blink({ duration: 1 })
actor.at(3).pose({ 'orb.angle': 90 }, { duration: 0 })
const scene = createScene({ width: 120, height: 80 }).add(actor)
for (const t of [0, 1.45, 2.1]) console.log(scene.renderSVG(t))
```

`at(1)` means one second; `frames(60)` addresses frame 60 (one second at 60 fps). Chained cues start at the same address. Each instance has its own track. The world matrix is parent × translation × rotation × scale × negative pivot: first subtract the art pivot (4,3), then scale, rotate and place it at (40,30). Local rim (18,3) therefore moves from (54,30) to (40,44) at +90° in SVG's downwards Y. The target is in scene space; the pupil uses the direction in the orb basis.

| Intent or symptom | First probe | Where to go next |
|---|---|---|
| Missing `head` on a headless rig | Schedule `lookAt` and evaluate. Without `gaze`, it looks for `head`; declare `gaze: { bone: 'orb' }`, not a dummy head. | [Runnable failure and corrected samples](m1/check.mts) |
| Eye doesn't move | Inspect `evaluate(t).pose.gazeX`, then the emitted `cx`. Check that the callback reads final state. | [Strict consumer, including custom action dispatch](../examples/consumer.ts); `perform` dispatches, a direct cue bypasses it. |
| Replace motion for one beat | Base track/view → IK/gaze → overrides. `actor.at(2.2).override({ gazeX: -1 }, { duration: 0, hold: 0.1, release: 0 })` temporarily looks left. Inspect `explain('gazeX', 2.25)` for conflicting edits (layer, start, insertion order). | [Actions](actions.md); final joint edits rebuild FK, not IK. |
| Bend a glyph instead | Rigid local art inherits its bone matrix. Render weighted **scene-space** output unbound or it moves twice. | [Geometry](../examples/geometry.ts), [compatible outline morphs](../examples/contours.ts), [API reference](API.md) |
