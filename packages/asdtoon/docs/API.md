# Public API

[Rigs](characters.md) · [Geometry and clothing](clothing.md) · [Attachments](attachments.md) · [Contours](contours.md) · [Faces](faces.md) · [Actions](actions.md) · [Debug](debug.md)

Core names come from `asdtoon`. See the generated [declarations](../dist/index.d.ts) for exact signatures.

The [public consumer](../examples/consumer.ts) builds a rig, attaches art and schedules movement. Use a separate `asdtoon/node` import for file output. Scene items draw in insertion order.

## Arm poses and artwork

| Goal | API |
| --- | --- |
| Move a fixed-length arm to a target | Use `reach` with the chain endpoint. The default humanoid `armR` ends at the wrist. See [wrist and grip distances](attachments.md#wrist-and-grip-distances). |
| Reach with a grip or follow a stroke | Set the chain end to a socket. [Surface contact](attachments.md#writing-on-a-moving-page) uses `surfaceStroke` and `inspect(t).goals`. |
| [Hide selected parts behind a prop](clothing.md#hide-a-palm-behind-a-moving-phone) | Set `occludes: { parts: ["palm"], shape }` on a part or attachment. Use `actor.drawOccluders(state)` to see the mask in scene coordinates. |
| [Check active contacts](debug.md#audit-contacts-and-export-cues) | `actor.contacts(t)` measures full-weight reaches. `scene.auditContacts({ start: 0, end: 71, maxGap: 1 })` reports misses over an inclusive range of scene frames. |
| [Isolate artwork](debug.md#isolate-a-drawing-layer) | `actor.drawParts(actor.evaluate(t), ["right", "fingers"])` returns a scene-space SVG fragment in resolved depth order. Include any shared definitions the selected parts reference. |
| Carry a prop | Use [`attach`](attachments.md) on a grip socket. Choose `orientation: "world"` to keep a cup upright. |
| Draw a tapered arm or a path through several joints | Use [`limb`](clothing.md) with a width per node. |
| Pose the elbow independently and draw across two layers | Animate sibling controls with `pose`. [`deformableLimb`](clothing.md#artist-directed-elbows) reads their positions for SVG or Canvas. |

## Event markers

Call `scene.mark("tap", frames(8))` during setup. A number such as `0.25` means seconds and rounds to the nearest scene frame. At 30 fps that puts the tap on frame 8. Sampling poses still supports subframes.

- `scene.eventsAt(frames(8))` returns a copy of the names in insertion order, including repeats.
- `scene.events()` returns a snapshot of `{ fps, events: [{ name, frame }] }` sorted by zero-based frame. In ASD2D, add the shot start to a local frame to get the exported label.

See the [typing study](verification.md#review-laptop-typing) for a contact sheet and JSON export.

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

### Secondary motion

`springTrack(targets, fps, { damping: 9, frequency: 16 })` returns one filtered number per input sample. Targets are equally spaced and move linearly between samples. The follower starts at rest at the first target. Damping is the exponential decay rate per second and frequency is the damped angular frequency in radians per second. Both parameters are positive. Use continuous angles across turns, such as 350 to 370 degrees. Repeat the last target to allow settling. Compute once and index by frame when scrubbing.

### Multi-angle deformation

`turnBody(sections)` creates a function that samples elliptical body sections at a local SVG height. Supply at least two sections in increasing `y` order. Each has a full `width`, full `depth` and continuous `yaw` in degrees. Optional `x`, `forward` (offset along the facing direction) and `roll` (degrees) default to zero. Heights outside the range clamp to the ends. Use 350 to 370 degrees to cross zero without reversing.

For example, `const torso = turnBody([{ y: 0, width: 100, depth: 60, yaw: 90 }, { y: 120, width: 76, depth: 54, yaw: 0 }])` turns the shoulders while keeping the hips forward. Use `torso(0).outline(-1)` and `torso(0).outline(1)` for silhouette edges. The profile spans 60 units. Use `torso(0).surface(-90)` for the near shoulder. Surface longitude starts at the front and increases toward screen right at zero yaw. Use `visible` to hide markings on the back of a section. The caller handles occlusion between sections.

For draw order, paint smaller `surface(...).depth` values first. Larger values are closer to the viewer. The input `depth` is the full thickness of the section. With a thickness of 60 and zero yaw, the front point at `surface(0)` has depth 30. Setting `forward: 20` moves it to depth 50. At 90° yaw the same offset moves the point 20 units to the right instead. The projection is orthographic, so moving toward the viewer does not enlarge the outline.

### Retargeting joint tracks

`retargetMotion(rig, frames, bindings, options)` returns one SDK pose per frame. Each input frame maps landmark names to screen-space points with optional confidence from 0 to 1. The application supplies detections. Each binding maps a target bone name to `{ from, to, axis }`, where the first two fields name the source joints. The axis is the bone’s local tip direction at zero rotation, in clockwise degrees from positive x. Use 90 for a downward limb. For example, `retargetMotion(rig, frames, { forearm: { from: "elbow", to: "wrist", axis: 90 } })` transfers forearm direction while preserving the target rig’s lengths.

Processing uses a centered smoothing radius of one frame, minimum confidence of 0.5 and gap interpolation up to three frames. Override with `radius`, `minConfidence` and `maxGap`. Longer gaps omit the affected angle so an authored pose can supply it. Parent rotations and joint limits are applied in hierarchy order. Untracked parents use their rest angles clamped to the rig’s joint limits. Use unmirrored coordinates with positive bone scales. The returned channels control rotation. Root translation, contacts and out-of-plane turns remain independent.
