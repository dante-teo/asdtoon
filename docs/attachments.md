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

## Pick up a cup and put it back

From the checkout, run `pnpm build` and `pnpm exec tsx examples/cup-sheet.ts`. Open `output/cup.svg` to compare the table target, wrist and grip at 60 fps. [Shot source](../examples/cup.ts)

- **Table owns the cup.** The handle is the artwork origin. The default `armR` chain ends at `handR`, 13 units before `gripR`. With a straight wrist, add an unpainted sibling of the wrist at 36 + 13 along the forearm. Target that sibling with a second chain sharing the same shoulder and elbow. The solver places the wrist for you. Only one chain drives the arm at a time.
- **Frame 60.** Switch to the upright attachment on `gripR`. Fade the reach to the authored lifting pose. Releasing a reach frees the arm to move while the hand still carries the cup. The table surface sits behind the arm, the fingers cover the handle and the near edge covers the lower body.
- **Frame 174.** The grip returns to the table target. At frame 180 switch back to the fixed cup and fade the reach so the hand withdraws. The time interval determines ownership even when seeking backwards.

Try `cupShot(true, 195)` for a missed pickup. The example checks contact before rendering and leaves the cup on the table if the hand falls short. An unreachable return after a successful pickup raises an error so you can restage it.

### Wrist and grip distances

For `humanoidRig({ arm: 36 })` at unit scale with a straight wrist, the default `reach("armR", …)` gives these distances in drawing units. The regression test samples 60 directions at each radius.

| Shoulder to target | Wrist to target | Grip to target |
| ---: | ---: | ---: |
| 50 | 0 | 13 |
| 90 | 18 | 5 |

At radius 50 the wrist lands on the target and the grip extends 13 units past the wrist. At radius 90 both arm segments are fully extended. The wrist reaches 72 and the grip reaches 85.

The example’s `handle` chain aims at the grip. Its effective lengths are 36 and 49, so the grip can reach radii from 13 to 85 with unrestricted bending. A handle too close to the shoulder can also miss. This calculation assumes the hand stays aligned with the forearm. If the wrist rotates independently, check the actual `actor.evaluate(t).points.gripR` against the handle before switching ownership.

### Two hands on one cup

In the [artist-directed elbow study](clothing.md#artist-directed-elbows), attach the cup once to `gripR`. Its other contact point is 32 units to the left in cup coordinates. While carrying, read `{ state, matrices }` from `actor.inspect(t)` and compare `apply(matrices.cup, { x: -32, y: 0 })` with `state.points.gripL`. This measures both positions in scene space even if the cup rotates.

At release, use the fixed table transform for the visible cup. The attachment can still have a matrix after its artwork returns an empty string. Check that exactly one cup is visible and that it stays still as the hands withdraw.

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
