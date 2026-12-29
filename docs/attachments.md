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

## Writing on a moving page

The [writing example](../examples/writing.ts) draws a heart while the other hand steadies the page. A chain can end at a socket on its lower bone or on a direct child of that bone. A grip on the hand uses the current wrist angle. The solver still rotates only the upper and lower bones. Declare the socket on the base rig. A view may override its position, provided the socket still belongs to an eligible bone.

Place the tool origin at the grip. Here the tip is 28 units below that origin in the pen artwork. Use the same angle for the stroke and the attachment. World orientation with `scale: false` keeps the pen at the stroke’s angle and size when the actor turns or scales.

```ts
import { apply, createCharacter, humanoidRig, surfaceStroke, transform } from "asdtoon"

const rig = humanoidRig()
const actor = createCharacter({
  ...rig,
  chains: {
    write: { ...rig.chains.armR, end: "gripR" },
    rest: { ...rig.chains.armL, end: "gripL" },
  },
})
const page = (t: number) => transform(-55 + 3 * t, 0, -6)
const tip = { x: 0, y: 28 }
const angle = 32
const line = surfaceStroke(page, [
  { time: 0, x: 50, y: 20 },
  { time: 1, x: 80, y: 35 },
], { tip, angle })
actor.at(0)
  .reach("write", line.grip(), { duration: 0 })
  .reach("rest", t => apply(page(t), { x: 10, y: 25 }), { duration: 0 })
actor.attach("pen", {
  anchor: "gripR", orientation: "world", scale: false, angle,
  art: '<path d="M0 -45V28" stroke="black" stroke-width="3"/>',
})
const { goals, matrices } = actor.inspect(0.5)
const actual = apply(matrices.pen, tip)
const desired = line.sample(0.5).contact
console.log(goals.map(g => [g.end, g.gap]))
console.log(Math.hypot(actual.x - desired.x, actual.y - desired.y))
```

Both grip gaps and the tip distance should be close to zero. The [complete example](../examples/writing.ts) also draws the page, arms and fingers.

### Sample a stroke

Pass a fixed surface matrix or a function of time, plus at least two `{ x, y, time }` keys. Times are nonnegative, strictly increasing seconds. Coordinates are local to the page. The stroke interpolates straight segments between keys.

| Value | What to do with it |
| --- | --- |
| `line.grip()` | Pass this target function to `reach`. For two hands on one tool, use a separate `line.grip(offset)` for each tool-local grip point and draw the tool once. |
| `frame.point` and `frame.contact` | Read the tip position in page and scene coordinates respectively, where `frame = line.sample(t)`. |
| `frame.ink()` | Draw the visible points with `frame.page` so previous marks move with the paper. Seeking backwards reconstructs the shorter stroke. |
| `frame.tool` | Map tool-local points into the scene at the requested contact. The angle is in degrees and the tool has unit scale. |
| `frame.down` | Check whether the sample is within the stroke, including both endpoints. |

Before the stroke, ink is empty. After it, the complete line remains. The target holds the nearest endpoint on the moving page outside that interval. Schedule release and lift separately. Use another stroke after a lift.

Ink follows the authored path even if the arm falls short. [Check the grip and the rendered tip](debug.md#check-a-grip) across the shot before export.

## Pick up a cup and put it back

From the checkout, run `pnpm build` and `pnpm exec tsx examples/cup-sheet.ts`. Open `output/cup.svg` to compare the table target, wrist and grip at 60 fps. [Shot source](../examples/cup.ts)

- **Table owns the cup.** The handle is the artwork origin. The default `armR` chain ends at `handR`, 13 units before `gripR`. The example uses a straight-wrist shortcut. Add an unpainted sibling of the wrist at 36 + 13 along the forearm. Target that sibling with a second chain sharing the same shoulder and elbow. For a rotating wrist, set the chain end directly to `"gripR"` as above. Only one chain drives the arm at a time.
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
