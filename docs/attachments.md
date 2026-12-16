# Attachments

```ts
import { createCharacter, rect } from "asdtoon"
const actor = createCharacter({
  bones: { pivot: {}, tip: { parent: "pivot", x: 48 } },
})
actor.attach("block", {
  anchor: "tip",
  orientation: "world",
  art: rect({ x: -6, width: 12, height: 18 }),
  offset: { y: 4 },
})
actor.at(0).pose({ "pivot.angle": 90 }, { duration: 1 })
console.log(actor.inspect(0.5).matrices.block)
```

Local orientation inherits the full basis, including reflection and nonuniform scale. World keeps the axes upright. Gravity adds damped swing to world orientation. Pass swing with stiffness and damping to tune it or add swing to another orientation. Position and scale default to true. Set either to false to decouple it. Toward aims +X at a second anchor. Offset uses the resulting axes before applying the extra angle. Set z for depth.

The current pose and up to 12 earlier samples at 50 ms intervals determine angular displacement from horizontal travel. A damped cosine weights it and the result is limited to 32 degrees. Samples are shared across attachments within one layer evaluation and then released. No playback cache is retained. Decoupled rotation reconstructs perpendicular axes from basis lengths, so shear is lost. Use local without swing for exact affine inheritance.

## View-specific sockets

If a socket exists only in one view, put the attachment in that view’s `parts` so they appear and disappear together.

```ts
import { createCharacter, rect } from "asdtoon"

const actor = createCharacter({
  bones: { root: {} },
  views: {
    front: {},
    side: {
      sockets: { hook: { bone: "root", point: { x: 12, y: 0 } } },
      parts: {
        tag: {
          art: rect({ width: 4, height: 12 }),
          attachment: { anchor: "hook", orientation: "gravity" },
        },
      },
    },
  },
})
actor.at(1).turnTo("side").pose({ x: 100 }, { duration: 1 })
actor.at(2).turnTo("front")
```

Swing history stops at the first earlier sample without the anchor. The tag starts upright at 1 second and swings as the root moves. An attachment still needs a valid anchor in the current view. If two views share a socket name, an abrupt position change can produce a swing.
