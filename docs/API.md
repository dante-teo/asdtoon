# Public API

[Rigs](characters.md) · [Geometry and clothing](clothing.md) · [Attachments](attachments.md) · [Contours](contours.md) · [Faces](faces.md) · [Actions](actions.md) · [Debug](debug.md)

Core names come from `asdtoon`. See the generated [declarations](../dist/index.d.ts) for exact signatures.

The [public consumer](../examples/consumer.ts) builds a rig, attaches art and schedules movement. Use a separate `asdtoon/node` import for file output. Scene items draw in insertion order.

## Arm poses and artwork

| Goal | API |
| --- | --- |
| Move a fixed-length arm to a target | Use `reach` with the chain endpoint. The default humanoid `armR` ends at the wrist. See [wrist and grip distances](attachments.md#wrist-and-grip-distances). |
| Reach with a grip or follow a stroke | Set the chain end to a socket. [Surface contact](attachments.md#writing-on-a-moving-page) uses `surfaceStroke` and `inspect(t).goals`. |
| [Isolate artwork](debug.md#isolate-a-drawing-layer) | `actor.drawParts(actor.evaluate(t), ["right", "fingers"])` returns a scene-space SVG fragment in resolved depth order. Include any shared definitions the selected parts reference. |
| Carry a prop | Use [`attach`](attachments.md) on a grip socket. Choose `orientation: "world"` to keep a cup upright. |
| Draw a tapered arm or a path through several joints | Use [`limb`](clothing.md) with a width per node. |
| Pose the elbow independently and draw across two layers | Animate sibling controls with `pose`. [`deformableLimb`](clothing.md#artist-directed-elbows) reads their positions for SVG or Canvas. |

## Reusable SVG artwork

You can reuse a fragment containing `id="光"` and `fill="url(#光)"` across actors. The renderer prefixes each item's IDs and local references together. Keep each definition and its uses in the same item, and choose distinct IDs for different definitions within that item.

- Quoted `id`, local `href="#…"` and `xlink:href="#…"` support Unicode names. Local `url(#…)` references work in presentation attributes, inline styles and ordinary `<style>` rules.
- Text and `data-*` attributes retain their original values. Keep stable application identifiers in `data-id` if you need to identify parts after rendering.
- CSS ID selectors, SMIL timing references and references across scene items are unsupported. Prefer a class selector for a reusable style rule. CSS classes remain global to the SVG.

## Time and conflicts

`Time` is nonnegative seconds or `frames(index)`. Scene samples use scene fps. Actor schedules use actor fps. Pass `{fps: scene.fps}` to `createCharacter` to keep both clocks aligned.

Relative starts and sequential actions correct floating-point roundoff near whole frames while preserving intentional subframe times. For example, a six-frame temporary tween starting at frame 12 samples its initial value at 12, reaches its destination at 18 and reveals the underlying pose at 19. That gives seven sampled frames including both endpoints. A zero-duration temporary change occupies just its start instant.

```ts
import { Timeline, frames } from "asdtoon"

const track = new Timeline(60, { flash: 0 })
track.to(frames(18), { flash: 1 }, { duration: 0, hold: false })
console.log([17, 18, 19].map((n) => track.at(frames(n)).flash))
```

The flash values at frames 17 through 19 are `[0, 1, 0]`.

Independent movement can occupy an additive layer. A held replacement captures the earlier pose at its start. A temporary numeric clip includes its end instant. Constraint and override envelopes use their own timed holds and releases. [Actions and interruptions](actions.md)
