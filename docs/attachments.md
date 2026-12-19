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

Local orientation preserves the full affine basis, including shear. World orientation keeps artwork upright. Gravity adds swing. For a grip, compare both the attachment origin and a transformed point on its axis with the intended hand. [Key transfer](../examples/handoff.ts)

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
