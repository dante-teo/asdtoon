# ASDTOON animation guide

A TypeScript SDK for frame-addressable 2D animation. Sample joints and numeric channels independently of rendering, or combine geometric primitives, procedural artwork and trusted SVG. ESM, no runtime dependencies.

[Public API](#public-api) · [Visual checks](#visual-checks) · [Migration](#breaking-changes-from-020) · [Sunstep](#sunstep-choreography)

## Character animation skill

Install the animation lessons in your agent project with `pnpm dlx skills install https://github.com/dante-teo/asdtoon/tree/main/packages/asdtoon --skill asdtoon-animator`. Copy the installed skill’s `examples/` directory, then run `pnpm install --frozen-lockfile` and `pnpm lessons` there to generate the reference sheets.

For hand animation, [compare the two studies](#review-the-wave-and-cup-studies). In `output/wave.png`, watch the elbow, wrist and palm as the hand waves. In `output/contact.png`, follow both grips as the cup lands and the hands let go.

## Quick start

Use Node 22+ in an ESM project. Install the SDK with `pnpm add asdtoon` and install tools with `pnpm add -D typescript tsx @types/node`. Save as `probe.mts` and run `pnpm exec tsx probe.mts`.

```ts
import { createCharacter, createScene, humanoidRig, rect, shirt } from "asdtoon"
import { writeFrame } from "asdtoon/node"

const actor = createCharacter(humanoidRig())
actor.wear(
  shirt({
    torso: rect({ x: -50, y: -98, width: 100, height: 105, rx: 18 }),
    fill: "white",
    skin: "#ccc",
    outline: { color: "#222", width: 3 },
    sleeves: { L: 1.7, R: 1.7 },
  }),
)
actor.at(0).pose({ x: 155, y: 245 }, { duration: 0 })
actor.at(0.1).reach("armL", { x: 190, y: 181 }, { duration: 0.4 })
const scene = createScene({ width: 310, height: 360 }).add(actor)
await writeFrame(scene, "probe.svg", 1)
```

## Guides

New to custom rigs? [Animate a grouped orb without a template](#give-an-illustration-a-gaze).

- [Rigs and views](#rigs-and-instances) · [Geometry, clothing and occlusion](#connected-geometry-and-clothing)
- [Animation and overrides](#authoring-an-action) · [Attachments](#attachments)
- [Pick up a cup with fixed-length arms](#pick-up-a-cup-and-put-it-back) · [Pose elbows independently with both hands on a cup](#artist-directed-elbows)
- [Mask a palm behind a phone](#hide-a-palm-behind-a-moving-phone) · [Review laptop typing and export tap events](#review-laptop-typing)
- [Draw on a moving page](#writing-on-a-moving-page) · [Check grip accuracy and isolate artwork](#check-a-grip)
- [Facial controls](#mapping-controls-to-artwork) · [Optional contours](#compatible-contour-interpolation)
- [Debugging](#inspecting-samples) · [Public consumer exercise](../packages/asdtoon/examples/consumer.ts)

Run SDK example and test commands below from `packages/asdtoon` after [workspace setup](../README.md#run-sunstep-from-source). For the CLI and shot format see the [studio guide](../README.md#first-production).

## Public API

[Rigs](#rigs-and-instances) · [Geometry and clothing](#connected-geometry-and-clothing) · [Attachments](#attachments) · [Contours](#compatible-contour-interpolation) · [Faces](#mapping-controls-to-artwork) · [Actions](#authoring-an-action) · [Debug](#inspecting-samples)

Core names come from `asdtoon`. See the generated declarations in `dist/index.d.ts` after building for exact signatures.

The [public consumer](../packages/asdtoon/examples/consumer.ts) builds a rig, attaches art and schedules movement. Use a separate `asdtoon/node` import for file output. Scene items draw in insertion order.

### Arm poses and artwork

| Goal | API |
| --- | --- |
| Move a fixed-length arm to a target | Use `reach` with the chain endpoint. The default humanoid `armR` ends at the wrist. See [wrist and grip distances](#wrist-and-grip-distances). |
| Reach with a grip or follow a stroke | Set the chain end to a socket. [Surface contact](#writing-on-a-moving-page) uses `surfaceStroke` and `inspect(t).goals`. |
| [Hide selected parts behind a prop](#hide-a-palm-behind-a-moving-phone) | Set `occludes: { parts: ["palm"], shape }` on a part or attachment. Use `actor.drawOccluders(state)` to see the mask in scene coordinates. |
| [Check active contacts](#audit-contacts-and-export-cues) | `actor.contacts(t)` measures full-weight reaches. `scene.auditContacts({ start: 0, end: 71, maxGap: 1 })` reports misses over an inclusive range of scene frames. |
| [Isolate artwork](#isolate-a-drawing-layer) | `actor.drawParts(actor.evaluate(t), ["right", "fingers"])` returns a scene-space SVG fragment in resolved depth order. Include any shared definitions the selected parts reference. |
| Carry a prop | Use [`attach`](#attachments) on a grip socket. Choose `orientation: "world"` to keep a cup upright. |
| Draw a tapered arm or a path through several joints | Use [`limb`](#connected-geometry-and-clothing) with a width per node. |
| Pose the elbow independently and draw across two layers | Animate sibling controls with `pose`. [`deformableLimb`](#artist-directed-elbows) reads their positions for SVG or Canvas. |

### Event markers

Call `scene.mark("tap", frames(8))` during setup. A number such as `0.25` means seconds and rounds to the nearest scene frame. At 30 fps that puts the tap on frame 8. Sampling poses still supports subframes.

- `scene.eventsAt(frames(8))` returns a copy of the names in insertion order, including repeats.
- `scene.events()` returns a snapshot of `{ fps, events: [{ name, frame }] }` sorted by zero-based frame. In ASD2D, add the shot start to a local frame to get the exported label.

See the [typing study](#review-laptop-typing) for a contact sheet and JSON export.

### Reusable SVG artwork

You can reuse a fragment containing `id="光"` and `fill="url(#光)"` across actors. The renderer prefixes each item's IDs and local references together. Keep each definition and its uses in the same item, and choose distinct IDs for different definitions within that item.

- Quoted `id`, local `href="#…"` and `xlink:href="#…"` support Unicode names. Local `url(#…)` references work in presentation attributes, inline styles and ordinary `<style>` rules.
- Text and `data-*` attributes retain their original values. Keep stable application identifiers in `data-id` if you need to identify parts after rendering.
- CSS ID selectors, SMIL timing references and references across scene items are unsupported. Prefer a class selector for a reusable style rule. CSS classes remain global to the SVG.

### Time and conflicts

`Time` is nonnegative seconds or `frames(index)`. Scene samples use scene fps. Actor schedules use actor fps. Pass `{fps: scene.fps}` to `createCharacter` to keep both clocks aligned.

Relative starts and sequential actions correct floating-point roundoff near whole frames while preserving intentional subframe times. For example, a six-frame temporary tween starting at frame 12 samples its initial value at 12, reaches its destination at 18 and reveals the underlying pose at 19. That gives seven sampled frames including both endpoints. A zero-duration temporary change occupies just its start instant.

```ts
import { Timeline, frames } from "asdtoon"

const track = new Timeline(60, { flash: 0 })
track.to(frames(18), { flash: 1 }, { duration: 0, hold: false })
console.log([17, 18, 19].map((n) => track.at(frames(n)).flash))
```

The flash values at frames 17 through 19 are `[0, 1, 0]`.

Independent movement can occupy an additive layer. A held replacement captures the earlier pose at its start. A temporary numeric clip includes its end instant. Constraint and override envelopes use their own timed holds and releases. [Actions and interruptions](#authoring-an-action)

#### Secondary motion

`springTrack(targets, fps, { damping: 9, frequency: 16 })` returns one filtered number per input sample. Targets are equally spaced and move linearly between samples. The follower starts at rest at the first target. Damping is the exponential decay rate per second and frequency is the damped angular frequency in radians per second. Both parameters are positive. Use continuous angles across turns, such as 350 to 370 degrees. Repeat the last target to allow settling. Compute once and index by frame when scrubbing.

#### Multi-angle deformation

`turnBody(sections)` creates a function that samples elliptical body sections at a local SVG height. Supply at least two sections in increasing `y` order. Each has a full `width`, full `depth` and continuous `yaw` in degrees. Optional `x`, `forward` (offset along the facing direction) and `roll` (degrees) default to zero. Heights outside the range clamp to the ends. Use 350 to 370 degrees to cross zero without reversing.

For example, `const torso = turnBody([{ y: 0, width: 100, depth: 60, yaw: 90 }, { y: 120, width: 76, depth: 54, yaw: 0 }])` turns the shoulders while keeping the hips forward. Use `torso(0).outline(-1)` and `torso(0).outline(1)` for silhouette edges. The profile spans 60 units. Use `torso(0).surface(-90)` for the near shoulder. Surface longitude starts at the front and increases toward screen right at zero yaw. Use `visible` to hide markings on the back of a section. The caller handles occlusion between sections.

For draw order, paint smaller `surface(...).depth` values first. Larger values are closer to the viewer. The input `depth` is the full thickness of the section. With a thickness of 60 and zero yaw, the front point at `surface(0)` has depth 30. Setting `forward: 20` moves it to depth 50. At 90° yaw the same offset moves the point 20 units to the right instead. The projection is orthographic, so moving toward the viewer does not enlarge the outline.

#### Retargeting joint tracks

`retargetMotion(rig, frames, bindings, options)` returns one SDK pose per frame. Each input frame maps landmark names to screen-space points with optional confidence from 0 to 1. The application supplies detections. Each binding maps a target bone name to `{ from, to, axis }`, where the first two fields name the source joints. The axis is the bone’s local tip direction at zero rotation, in clockwise degrees from positive x. Use 90 for a downward limb. For example, `retargetMotion(rig, frames, { forearm: { from: "elbow", to: "wrist", axis: 90 } })` transfers forearm direction while preserving the target rig’s lengths.

Processing uses a centered smoothing radius of one frame, minimum confidence of 0.5 and gap interpolation up to three frames. Override with `radius`, `minConfidence` and `maxGap`. Longer gaps omit the affected angle so an authored pose can supply it. Parent rotations and joint limits are applied in hierarchy order. Untracked parents use their rest angles clamped to the rig’s joint limits. Use unmirrored coordinates with positive bone scales. The returned channels control rotation. Root translation, contacts and out-of-plane turns remain independent.

## Give an illustration a gaze

Start with [orb.ts](../packages/asdtoon/examples/orb.ts), a consumer function, not an SDK preset. Copy it beside your ESM entry point. Keep the plum group intact in the `face` part; the art callback changes just the black eye and lid. A cue changes numbers, not pixels: `blink` shrinks the eye's vertical radius from 4 to 0 and reveals the line, while `gazeX/Y` move its centre up to three art units. Change those mappings to suit your drawing.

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
| Missing `head` on a headless rig | Schedule `lookAt` and evaluate. Without `gaze`, it looks for `head`; declare `gaze: { bone: 'orb' }`, not a dummy head. | [Runnable failure and corrected samples](../packages/asdtoon/docs/m1/check.mts) |
| Eye doesn't move | Inspect `evaluate(t).pose.gazeX`, then the emitted `cx`. Check that the callback reads final state. | [Strict consumer, including custom action dispatch](../packages/asdtoon/examples/consumer.ts); `perform` dispatches, a direct cue bypasses it. |
| Replace motion for one beat | Base track/view → IK/gaze → overrides. `actor.at(2.2).override({ gazeX: -1 }, { duration: 0, hold: 0.1, release: 0 })` temporarily looks left. Inspect `explain('gazeX', 2.25)` for conflicting edits (layer, start, insertion order). | [Actions](#authoring-an-action); final joint edits rebuild FK, not IK. |
| Bend a glyph instead | Rigid local art inherits its bone matrix. Render weighted **scene-space** output unbound or it moves twice. | [Geometry](../packages/asdtoon/examples/geometry.ts), [compatible outline morphs](../packages/asdtoon/examples/contours.ts), [API reference](#public-api) |

## Rigs and instances

The [orb](../packages/asdtoon/examples/orb.ts) keeps a custom illustration intact and maps gaze to its own bone. The [strict consumer](../packages/asdtoon/examples/consumer.ts) uses a humanoid rig and inferred socket names. Keep the inferred design type for completion. The instance owns its schedule and a shallow copy of its part records. Treat nested design values as shared.

### Views, attachments and reusable performance

```ts
import { createCharacter, type Design } from "asdtoon"
const design: Design = {
  bones: { pivot: {}, tip: { parent: "pivot", x: 45 } },
  parts: {},
  views: {
    base: {},
    intermediate: { offsets: { "tip.x": -10 } },
    side: { offsets: { "tip.x": -25 }, sockets: { end: { bone: "tip" } } },
  },
  performance: {
    actions: { rotate: (cue, o) => cue.pose({ "pivot.angle": 75 }, o) },
  },
}
const actor = createCharacter(design, {
  fps: 60,
  performance: { reactionDelay: 0.1 },
})
actor.attach("marker", {
  anchor: "tip",
  art: '<rect width="8" height="20"/>',
  orientation: "gravity",
  swing: { stiffness: 120, damping: 16 },
  z: 2,
})
actor.at(0).perform("rotate", { duration: 1 })
actor.at(2).turnTo("side", [{ view: "intermediate", before: 0.2 }])
actor.at(3).turnTo("base")
```

A view starts from the original design. Use a view patch to change a socket and its attached part together. Use a pose for continuous movement between beats.

`perform` applies a design’s reaction delay and dispatches its named action. Calling a gesture directly bypasses that dispatch. [Cross-design performance](../packages/asdtoon/examples/celebrate.ts)

## Authoring an action

Choose a lasting pose for a change of attitude and a temporary additive curve for a reaction. Keep offsets at zero on both ends to avoid a jump. Here is a reusable double take.

```ts
import {
  createCharacter,
  humanoidRig,
  motion,
  parallel,
  sequence,
  wait,
  tween,
  repeat,
} from "asdtoon"
const actor = createCharacter(humanoidRig())
const recoil = (amount: number) =>
  motion(0.4, (track, start) => {
    track.procedural(
      start,
      (u) => {
        const pulse = Math.sin(Math.PI * u) ** 2 * amount
        return {
          "head.y": -8 * pulse,
          "head.angle": 9 * pulse,
          wide: 0.24 * pulse,
        }
      },
      { duration: 0.4, layer: 12 },
    )
  })
actor.track.play(
  1,
  parallel(
    sequence(recoil(1), wait(0.12), recoil(0.48)),
    tween({ open: 0.8, brow: -6 }, { duration: 0.22 }),
  ),
  wait(0.45),
  tween({ open: 0, brow: 0 }),
)
actor.at(2.4).blink()
actor.track.play(3, repeat(2, sequence(recoil(0.3), wait(0.3))))
```

The action builder runs once to schedule clips. Its callback's start is in seconds. The procedural sampler runs on demand, including when computing baselines. Never depend on how often it runs. Compute noise from a seed and frame index. Give custom channels an initial value via design.initial when zero is unsuitable.

For a custom expression use `actor.at(0).expression({asym:.8,smile:-.4,brow:3})`. Then override one feature with `actor.at(.2).pose({open:.5})`. To follow a moving prop use `actor.at(1).reach("armR", t=>({x:90,y:-65+12*Math.sin(t)}))`. Fade the pin with `actor.at(3).release("armR")`. If a wrist flips during a partial blend, check whether the target crossed the shoulder or the ±180° rotation boundary. Adjust the approach pose, bend or staging. Compare the frame before and after contact.

### Temporary pointing

`pointAt` combines an arm reach with a numeric channel for your hand artwork. Read `state.pose.pointR ?? 0` for the right hand or `state.pose.pointL ?? 0` for the left. The channel targets 1. The rig supplies no finger artwork.

```ts
import { createCharacter, humanoidRig, frames } from "asdtoon"

const actor = createCharacter(humanoidRig(), { fps: 60 })
actor.at(0).reach("armR", { x: 50, y: -10 }, { duration: 0 })
actor.at(frames(60)).pointAt({ x: 100, y: -110 }, "R", {
  duration: frames(6),
  intensity: 0.5,
  hold: false,
})

console.log(actor.inspect(frames(66)).goals.length)
console.log(actor.inspect(frames(67)).goals.length)
```

The actor has two goals at frame 66 and one at frame 67.

The arm and finger share duration, easing and intensity. By default both hold after the transition. With `hold: false`, the last sample still includes the gesture. At the next sample the earlier reach continues and the finger returns to its underlying value without a fade. A zero-duration temporary gesture affects only its start instant.

### Post-constraint layers

```ts
import { createCharacter } from "asdtoon"
const a = createCharacter({ bones: { head: {} }, parts: {} })
a.at(0).lookAt((t) => ({ x: 200 - 45 * t, y: 25 }))
a.at(1).override({ gazeX: -1 }, { duration: 0.15, hold: 0.5, release: 0.2 })
a.at(1.2).override({ gazeY: 0.1 }, { mode: "add", layer: 2 })
a.at(2).releaseOverride("gazeY", 0.2, 2)
a.at(3).releaseLook({ duration: 0.25 })
console.log(a.explain("gazeX", 1.4))
```

An override blends against the live lower layer. Its entry takes `duration`, its plateau takes `hold`, and its fade takes `release`. The fade end is exclusive. Releasing a specific layer preserves another author’s edits to the same channel. A final bone edit rebuilds world points after IK and can move a contact.

[One cue on three rigs](#one-cue-three-readings) · [Scored interruption and replay](../packages/asdtoon/examples/intention-replay.ts)

## Attachments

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

Local orientation preserves the full affine basis, including shear. World orientation keeps artwork upright. Gravity adds swing. For a grip, compare both the attachment origin and a transformed point on its axis with the intended hand. [Key transfer](../packages/asdtoon/examples/handoff.ts)

### Writing on a moving page

The [writing example](../packages/asdtoon/examples/writing.ts) draws a heart while the other hand steadies the page. A chain can end at a socket on its lower bone or on a direct child of that bone. A grip on the hand uses the current wrist angle. The solver still rotates only the upper and lower bones. Declare the socket on the base rig. A view may override its position, provided the socket still belongs to an eligible bone.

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

Both grip gaps and the tip distance should be close to zero. The [complete example](../packages/asdtoon/examples/writing.ts) also draws the page, arms and fingers.

#### Sample a stroke

Pass a fixed surface matrix or a function of time, plus at least two `{ x, y, time }` keys. Times are nonnegative, strictly increasing seconds. Coordinates are local to the page. The stroke interpolates straight segments between keys.

| Value | What to do with it |
| --- | --- |
| `line.grip()` | Pass this target function to `reach`. For two hands on one tool, use a separate `line.grip(offset)` for each tool-local grip point and draw the tool once. |
| `frame.point` and `frame.contact` | Read the tip position in page and scene coordinates respectively, where `frame = line.sample(t)`. |
| `frame.ink()` | Draw the visible points with `frame.page` so previous marks move with the paper. Seeking backwards reconstructs the shorter stroke. |
| `frame.tool` | Map tool-local points into the scene at the requested contact. The angle is in degrees and the tool has unit scale. |
| `frame.down` | Check whether the sample is within the stroke, including both endpoints. |

Before the stroke, ink is empty. After it, the complete line remains. The target holds the nearest endpoint on the moving page outside that interval. Schedule release and lift separately. Use another stroke after a lift.

Ink follows the authored path even if the arm falls short. [Check the grip and the rendered tip](#check-a-grip) across the shot before export.

### Pick up a cup and put it back

From `packages/asdtoon`, run `pnpm build` and `pnpm exec tsx examples/cup-sheet.ts`. Open `output/cup.svg` to compare the table target, wrist and grip at 60 fps. [Shot source](../packages/asdtoon/examples/cup.ts)

- **Table owns the cup.** The handle is the artwork origin. The default `armR` chain ends at `handR`, 13 units before `gripR`. The example uses a straight-wrist shortcut. Add an unpainted sibling of the wrist at 36 + 13 along the forearm. Target that sibling with a second chain sharing the same shoulder and elbow. For a rotating wrist, set the chain end directly to `"gripR"` as above. Only one chain drives the arm at a time.
- **Frame 60.** Switch to the upright attachment on `gripR`. Fade the reach to the authored lifting pose. Releasing a reach frees the arm to move while the hand still carries the cup. The table surface sits behind the arm, the fingers cover the handle and the near edge covers the lower body.
- **Frame 174.** The grip returns to the table target. At frame 180 switch back to the fixed cup and fade the reach so the hand withdraws. The time interval determines ownership even when seeking backwards.

Try `cupShot(true, 195)` for a missed pickup. The example checks contact before rendering and leaves the cup on the table if the hand falls short. An unreachable return after a successful pickup raises an error so you can restage it.

#### Wrist and grip distances

For `humanoidRig({ arm: 36 })` at unit scale with a straight wrist, the default `reach("armR", …)` gives these distances in drawing units. The regression test samples 60 directions at each radius.

| Shoulder to target | Wrist to target | Grip to target |
| ---: | ---: | ---: |
| 50 | 0 | 13 |
| 90 | 18 | 5 |

At radius 50 the wrist lands on the target and the grip extends 13 units past the wrist. At radius 90 both arm segments are fully extended. The wrist reaches 72 and the grip reaches 85.

The example’s `handle` chain aims at the grip. Its effective lengths are 36 and 49, so the grip can reach radii from 13 to 85 with unrestricted bending. A handle too close to the shoulder can also miss. This calculation assumes the hand stays aligned with the forearm. If the wrist rotates independently, check the actual `actor.evaluate(t).points.gripR` against the handle before switching ownership.

#### Two hands on one cup

In the [artist-directed elbow study](#artist-directed-elbows), attach the cup once to `gripR`. Its other contact point is 32 units to the left in cup coordinates. While carrying, read `{ state, matrices }` from `actor.inspect(t)` and compare `apply(matrices.cup, { x: -32, y: 0 })` with `state.points.gripL`. This measures both positions in scene space even if the cup rotates.

At release, use the fixed table transform for the visible cup. The attachment can still have a matrix after its artwork returns an empty string. Check that exactly one cup is visible and that it stays still as the hands withdraw.

### View-specific sockets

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

## Connected geometry and clothing

Use bone names, socket names or a point along a link. Widths are diameters in drawing units, scaled by absolute actor scale. A number means constant width. An array supplies one width per node. For `limb`, use an array for multiple intermediate joints.

```ts
import { createCharacter, limb, segments, silhouette, clipped } from "asdtoon"
const actor = createCharacter({
  bones: { a: {}, b: { parent: "a", x: 45 }, c: { parent: "b", x: 40 } },
  parts: {},
})
const outline = { color: "#222", width: 2 }
const bar = {
  from: "a",
  through: "b",
  to: "c",
  width: [20, 17, 12],
  fill: "#ccc",
}
actor.parts.link = { region: "upper", art: limb({ ...bar, outline }) }
actor.at(0).pose({ "b.angle": 70 }, { duration: 1 })
const cloth = segments({
  ...bar,
  to: { from: "b", to: "c", at: 0.8 },
  width: [25, 22, 18],
  fill: "teal",
})
actor.wear({
  covers: ["upper"],
  parts: {
    link: {
      art: silhouette(
        outline,
        {
          bone: "a",
          shape: '<rect x="-20" y="-20" width="35" height="40"/>',
          fill: "teal",
        },
        ...segments(bar),
        ...cloth,
      ),
    },
  },
})
actor.wear(
  {
    parts: {
      patch: {
        bone: "b",
        z: 2,
        art: clipped(
          "edge",
          '<circle r="7"/>',
          '<rect x="-10" width="20" height="5" fill="gold"/>',
        ),
      },
    },
  },
  "extras",
)
```

An outfit replaces its slot for all sampled times. Use a view or procedural art for a scheduled change. Bind weighted vertices in scene coordinates before scheduling motion. [Geometry example](../packages/asdtoon/examples/geometry.ts)

### Artist-directed elbows

Use `deformableLimb` when the drawing can stretch or shorten in projection. The [two-handed cup example](../packages/asdtoon/examples/directed-elbows.ts) lowers the cup, then moves the elbows with both grips stationary. The [shot fixture](../packages/asdtoon/skills/asdtoon-animator/examples/fixtures/contact.ts) also supplies the standalone animator lesson. Run `pnpm build` and `pnpm exec tsx examples/directed-elbows.ts` to generate `output/directed-elbows.svg`.

```ts
import { createCharacter, deformableLimb } from "asdtoon"

const actor = createCharacter({
  bones: { shoulder: { x: 40, y: 20 }, elbow: { x: 30, y: 60 }, palm: { x: 70, y: 50 } },
  sockets: { grip: { bone: "palm" } },
})
const arm = deformableLimb({
  from: "shoulder", through: "elbow", to: "grip",
  width: 14, fill: "peachpuff", outline: { width: 2, color: "black" },
})
actor.parts.upper = { art: arm.back, z: 1 }
actor.parts.lower = { art: arm.front, z: 3 }
actor.at(0).pose({ "elbow.x": 48, "elbow.y": 72 }, { duration: 0.5 })
```

Give all three controls the same parent to move them independently. Each anchor accepts a bone name, a socket name or a point along a link such as `{ from: "shoulder", to: "elbow", at: 0.5 }`. Supply one `through` anchor. It controls the curve, so the painted centerline can round the corner without touching the elbow marker. The stroke ends at `to`. This artwork reads the evaluated pose and leaves bone lengths, reach constraints and sockets alone. For fixed-length contact, see [the wrist and grip example](#pick-up-a-cup-and-put-it-back).

Draw both parts in scene space without a part bone. Place a table at z = 2 between the upper arm and the forearm. Use opaque fills. The layers overlap farther up the arm for tight bends. When the upper arm collapses, the front layer draws the whole bend.

Supply a finite positive `width` for the fill diameter. The optional `outline.width` must be finite and nonnegative. Both scale with absolute actor scale. A visible outline adds an inner fold when the bend has room for it. Set `crease: false` to omit the fold. Use `limb` for tapered segments.

The inner edges meet at a distance of `r × cot(angle / 2)` from the elbow, where `r` is the radius to the middle of the outline. The crease fades as that intersection leaves either link. The overlap still accounts for the bend when the crease is disabled.

Canvas hosts can call `arm.strokes(actor.evaluate(t))`. Each of `back` and `front` is an ordered array of strokes. The stroke count can change with the pose. Apply each stroke’s `lineCap` to keep the join flat and the hand rounded. Preserve the order of strokes within a layer, including repeated colors. Draw the intervening artwork between calls for the back and front layers.

```js
function drawLayer(ctx, lines) {
  ctx.save()
  ctx.lineJoin = "round"
  for (const { d, color, width, lineCap } of lines) {
    if (!width) continue
    ctx.lineCap = lineCap
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke(new Path2D(d))
  }
  ctx.restore()
}
```

### Foreground boundaries

Keep crossing links on independently ordered parts. Joining a whole silhouette can erase the forearm border over the torso. Shirt sleeves use link fractions, with the elbow at 1 and wrist at 2. [Occlusion example](../packages/asdtoon/examples/occlusion.ts)

#### Shirt drawing order

For a torso at `z: 4`, set the shirt base to 5. Trim draws at 6 and the left arm at 7. The explicit right arm depth of 9 is absolute. Omitting `z` gives a base of 0, trim at 1 and arms at 2 unless overridden.

```ts
import { rect, shirt } from "asdtoon"

const outfit = shirt({
  z: 5,
  torso: rect({ x: -50, y: -98, width: 100, height: 105 }),
  trim: rect({ x: -40, y: -60, width: 80, height: 4, fill: "teal" }),
  fill: "white",
  skin: "#ffd2b8",
  outline: { color: "#27253e", width: 3 },
  depth: { R: 9 },
})
```

### Hide a palm behind a moving phone

Use depth alone when the entire prop sits in front of the arm. For a grip, split the thumb from the palm. Reuse one unpainted SVG shape for the phone and its mask. Leave the thumb out of the target list so it can cross the glass.

```ts
import { createCharacter, humanoidRig } from "asdtoon"

const phone = '<rect x="-17" y="-54" width="34" height="64" rx="5"/>'
const actor = createCharacter({
  ...humanoidRig(),
  parts: {
    palm: { bone: "gripR", art: '<circle r="19" fill="tan"/>' },
    thumb: { bone: "gripR", z: 2, art: '<circle cx="9" r="6" fill="tan"/>' },
  },
})
actor.attach("phone", {
  anchor: "gripR",
  z: -1,
  art: '<g fill="#273147">' + phone + '</g>',
  occludes: { parts: ["palm"], shape: phone },
})
```

The mask uses the prop’s local coordinates and follows its transform. Use unpainted geometry so the renderer can fill the silhouette black for masking and pink for debugging. For a changing mask, supply a function of state. Return an empty string to switch it off.

- Target part names on the same character. Include wardrobe names such as `coat.cuff` and any separate speed-line or trail parts that should disappear behind the prop.
- If a view removes the phone, the palm becomes visible. If you isolate the palm with `drawParts`, its mask still applies even when you omit the phone artwork.
- To see the masked area, append `scene.add(({ actors }) => actor.drawOccluders(actors[0]))` when this character is first in the scene. Remove the overlay before delivery.

The [typing study](../packages/asdtoon/examples/typing.ts) masks both sleeves and palms with one laptop lid. A raised hand reappears as it crosses the top edge. The same mask works when you combine fragments from different poses in one scene callback.

## Mapping controls to artwork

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

## Compatible contour interpolation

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

The [contour example](../packages/asdtoon/examples/contours.ts) animates two subfeatures independently during an interrupted transition. Shapes with different topology need an authored correspondence.

## Inspecting samples

```ts
import { createCharacter, createScene } from "asdtoon";
import { overlay, sheet } from "asdtoon/debug";
const a = createCharacter({
  bones: { base: {}, end: { parent: "base", x: 30 } },
  parts: {},
});
a.at(0).pose({ x: 40, y: 40 }, { duration: 0 });
const scene = createScene({ width: 140, height: 100 }).add(a);
const trace = a.inspect(0.5);
const analysis = a.explain("x", 0.5);
const grid = sheet(scene, [0, 0.25, 0.5, 1], 2);
const annotated = scene.add(overlay(a, 0.5)).renderSVG(0.5);
```

Use `explain` to identify which edit wins on a channel. Use `inspect` when the pose looks right but a layer or attachment appears in the wrong place. The overlay bounds cover joints and sockets, so inspect the rendered frame for artwork extending beyond them.

For frame-specific overlays, trails and paired measurements, [generate the M2 evidence bundle](#generate-the-m2-evidence-bundle).

### Check a grip

During a hold, find the active reach by chain name in `actor.inspect(t).goals`. An absent goal means there is no active reach for that chain. For each active reach, `end` names the bone or socket, `actual` gives its final scene position, and `gap` measures its distance from `target` after overrides.

- **The gap grows.** Check the goal weight first. A fade allows separation. At full weight, check joint limits, target distance, other reaches on the same arm and later bone overrides.
- **The gap is small but the pen misses.** Check whether `end` names the wrist or the grip. Then compare `apply(matrices.pen, tip)` with the [stroke contact](#writing-on-a-moving-page). A different angle, attachment offset or inherited scale can move the tip while the grip stays put.
- **Both measurements pass but the drawing looks wrong.** Inspect elbow placement, finger artwork and the order of the layers around the prop.

### Audit contacts and export cues

Run `scene.auditContacts({ start: 0, end: 71, maxGap: 1 })` to check 72 local frames. A gap greater than one scene unit produces a record like this one.

```json
{"actor":0,"frame":12,"chain":"armL","end":"handL","gap":3.5}
```

`actor` counts characters in scene insertion order from zero. The `end` field identifies the bone or socket measured after overrides. To exempt a deliberate miss, add `ignore: issue => issue.chain === "armL" && issue.frame === 12` to the options.

Use `actor.contacts(t)` to check one pose. Only the highest-priority active reach on each chain counts. A fading reach still takes precedence over a lower layer, so the scan skips that chain until the winning reach has full weight. Use `actor.inspect(t).goals` to inspect all active reaches during a transition.

An empty report can also mean there was no active reach. Check the rendered artwork separately for fingers crossing a prop or a mask hiding the wrong layer. The [typing walkthrough](#review-laptop-typing) shows how to select frames from tap markers and export the event list.

### Isolate a drawing layer

In the [writing shot](../packages/asdtoon/examples/writing.ts), `actor.drawParts(actor.evaluate(t), ["right", "pencil", "fingers"])` returns an SVG fragment with the arm, pencil and fingers in their resolved depth order. Names select parts, so changing the order of the list leaves the overlap unchanged. Use `actor.inspect(t).order` to find available names. An empty list draws nothing and omitting the list draws all visible character parts.

The fragment already includes scene transforms. Add it directly to a transparent scene with the original dimensions. Include any separate parts supplying referenced SVG definitions. The page and desk edge are separate scene items and stay outside the fragment. [Render the isolated shot](#writing-and-grip-contact) to check for stray pixels.

### Scan a hold

After `pnpm build`, run this from `packages/asdtoon` in a directory with no existing draft.svg or fixed.svg. The [telescoping robot](../packages/asdtoon/examples/contact.ts) reaches for an orange weight, carries it during [1, 2) seconds and retracts with a deliberate wrist snap.

```sh
node --import tsx --input-type=module <<'JS'
import { inspectFrame, review } from "./examples/contact.ts"
import { writeFileSync } from "node:fs"
const fps = 20
const context = new Set([0, fps, 2*fps, 2.5*fps, 3*fps])
for (const draft of [true, false]) {
  const name = draft ? "draft" : "fixed"
  for (let f = 0; f <= 3*fps; f++) {
    const errors = inspectFrame(f, fps, draft)
    if (!Object.keys(errors).length) continue
    console.log(name, f, errors)
    for (const i of [f-1, f, f+1]) context.add(i)
  }
  const frames = [...context].sort((a,b) => a-b)
  console.log(name, frames)
  writeFileSync(name+".svg", review(frames, fps, draft), {flag:"wx"})
}
JS
```

Read both strips left to right in printed frame order. Outside the hold, compare the handle with its resting point (70, 30) before pickup or (110, 30) after release. Proximity to the tip is fine. At 20 fps the weight follows the tip too early on frames 16–19 and again on 41–43. Remove that extra following. The box offset separates the handle from the gold tip by 10 units on frames 24–25. The base shifts 6 units on 30–31. The wrist turns 90° on 35 and back on 37, so the gap on 35–36 comes from rotation. Remove the offset, base shift and stray wrist key together. Keep the snap on 50 and the released weight in place.

Substitute any two points in the same space, including a local artwork mark mapped with `apply`. Compare a plant against its first planted sample to catch cumulative drift. For IK compare the solved end with the goal and inspect the elbow too, since different bend choices can reach the same point. The turn here measures the shortest change of the world x axis per sample during the hold. For a speed limit use degrees per second and account for fps. Sample more densely for brief events or large turns. Passing samples cannot establish contact between frames or a convincing silhouette.

### Evaluation and tradeoffs

`evaluate` supplies world-space bone and socket points and transforms at any time; `apply` maps an authored artwork point into that same space. An agent can scan a chosen interval, print every failing frame and use `sheet` or `overlay` to review nearby poses. The robot recipe combines these primitives for contact, a planted base, orientation changes and a released prop. Its draft and fixed versions keep the deliberate snap. The accompanying test checks both forward and reverse seeks at 20 and 60 fps. This reduces the work of assembling a scan, but authors must still choose points, intervals, tolerances and a sampling rate, and interpret the images. In particular, a sample can miss a short event between frames and a small numerical gap does not prove a good silhouette.

For a character attachment, `inspect(t).matrices[name]` maps a point in the prop artwork to scene space; compare that point with `inspect(t).state.points[socket]` during the intended hold. Socket offsets and attachment offsets are different things: both can place the artwork away from the visible hand. The [attachment guide](#attachments) covers local, world and gravity orientations and view-specific sockets; the [handoff example](../packages/asdtoon/examples/handoff.ts) shows a transfer between owners. An attached prop follows its anchor, so a pickup or release still needs authored staging and interval logic. In the [animator skill's roll lesson](../packages/asdtoon/skills/asdtoon-animator/examples/roll.ts), the broom and pan use grip sockets and attachment matrices; its checks deliberately vary attachment and socket offsets, inspect layering, and compare seeks at 30 and 60 fps.

IK solves a two-link chain toward a target with a selected bend; joint limits, unreachable targets, blends and subsequent bone overrides can affect the result. A reached target alone does not establish a plausible elbow or connected artwork. Compare the end to the goal, inspect the intermediate joint and its orientation over time, and review the surrounding frames. See [actions](#authoring-an-action) for reach and override behavior.

The reported production symptoms suggest authoring issues to investigate: a spoon missing a mouth, premature pickup, sliding feet and lost grips can result from timing, targets or artwork alignment; unnatural elbows and apparently disconnected limbs can also arise from bend choices or drawing geometry. These are hypotheses from the production description, not diagnoses of particular shots. The optional day-off project was not available for inspection in this evaluation, so no conclusions about its implementation are claimed. The recurring SDK friction is discoverability and composition of interval checks and visual context, not evidence that the solver should decide what motion is correct.

### Review an artwork change

After building the SDK, run `pnpm exec tsx examples/beacon-review.ts` from `packages/asdtoon`. The [beacon](../packages/asdtoon/examples/beacon-review.ts) grows while its motion stays the same. Its center stays in frame even as the right edge of the light crosses the border. The example uses the optional development renderer `@resvg/resvg-js`.

Reuse the [Node helpers](../packages/asdtoon/examples/artwork-review.ts) with your own characters. Call `compareMotion(before, after, samples)` with frame numbers on each actor's own clock. Include cue boundaries and adjacent frames. It compares exact sampled values and the ordered clip start and end times exposed by inspection. Adding a clip can therefore produce a timing difference even with identical poses. Matching samples give no guarantee between frames.

By default every active part is checked by name, including socket parents for bindings, anchors and orientation targets. Artwork and paint order can change freely. When adding decorative layers, pass stable names as a fourth argument, for example `["lamp", "handle"]`. This limits only the binding check.

For coverage, supply a transparent RGBA renderer. The helper isolates one actor and expands the viewport without scaling. Use absolute SVG coordinates because percentages can shift with viewport size. Counts measure pixels with nonzero alpha at this resolution, including antialiasing. Review outside pixels, disappearing ink and large changes in visible area. The beacon's 25% threshold is a review hint. If ink touches the padded edge, increase padding and measure again. Even a clear margin can miss detached shapes beyond the raster or artwork hidden by internal masks. Inspect flagged frames in the full composition.

## Visual checks

### Review laptop typing

The [typing study](../packages/asdtoon/examples/typing.ts) alternates hands four times per second. At 30 fps each beat spans 7.5 frames. Rounding each beat from the start gives frames 0, 8, 15 and 23. The hand targets interpolate between these same frames, so the tap and its marker stay aligned.

After `pnpm build`, run this from `packages/asdtoon`. It prints the path to a new directory with a three-frame SVG sheet and the complete event list.

```sh
pnpm exec node --import=tsx --input-type=module <<'JS'
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { frames } from "asdtoon"
import { sheet } from "asdtoon/debug"
import { typingShot } from "./examples/typing.ts"

const { scene } = typingShot({ fps: 30 })
const cues = scene.events()
const samples = cues.events.slice(0, 3).map(event => frames(event.frame))
const out = mkdtempSync(join(tmpdir(), "typing-"))
writeFileSync(join(out, "tap.svg"), sheet(scene, samples, 3))
writeFileSync(join(out, "events.json"), JSON.stringify(cues, null, 2))
console.log(out, scene.auditContacts({ start: 0, end: 89, maxGap: 0.01 }))
JS
```

Expect an empty list of contact misses. At frames 0 and 15 the laptop hides the left palm. In the middle image at frame 8, the right palm disappears and the left hand rises above the lid. To inspect the mask, destructure `actor` alongside `scene` and add `scene.add(({ actors }) => actor.drawOccluders(actors[0]))` before calling `sheet`.

Run `pnpm test tests/typing.ts` to check the tap frames at 24, 25, 30 and 60 fps and verify that overlapping reaches respect layer priority.

### Cup contact and elbow layers

Run these checks from `packages/asdtoon` with dependencies installed.

```sh
pnpm build
pnpm test tests/cup.ts tests/deformable.ts
pnpm test:integration tests/integration/pixels.ts
pnpm exec node --import=tsx examples/cup-sheet.ts
pnpm exec node --import=tsx examples/directed-elbows.ts
```

- In `output/cup.svg`, compare frames 59 and 60, then 179 and 180. The green grip ring should sit inside the magenta target at each handoff. The blue wrist remains offset. By frame 216 the hand should have moved away from the stationary cup.
- In `output/directed-elbows.svg`, compare the last two poses. Both grips and the cup should stay put while the elbows move. Check where the table covers the upper arms and where the forearms cross in front. The pixel tests also cover seams, shortened arms and tight folds.

### Review the wave and cup studies

Run `pnpm lessons` in a [copy of the animator examples](#character-animation-skill). Read each sheet left to right, top row first.

- **Wave** (`output/wave.png`). Compare the top-right and bottom-left poses (frames 18 and 25 at 30 fps). The elbow stays put while the fingertips swing from one side of the wrist to the other. The lesson checks the fingertip position and the palm control. At delivery size, check that the thumb and crease make the open palm easy to recognize.
- **Cup** (`output/contact.png`). Compare the same two cells. The cup lands at 1 s and the hands release at 1.5 s. The elbows move while both grips stay fixed. In the last two cells, the hands withdraw and the cup stays on the table.

For the cup, check the printed renderer name. The pinned SDK runs `limb fallback`, which exercises the handoff with a single layer. A build exporting `deformableLimb` exercises both layers.

### Writing and grip contact

Run these checks from `packages/asdtoon`. The fast test samples 121 times in reverse order, checking both grips and the transformed tip against the ink. The integration test rasterizes the right arm and pencil separately at 25 times. Keep Resvg imports under `tests/integration/` so the fast suite stays independent of the native renderer.

```sh
node scripts/check-test-boundaries.mjs
pnpm test tests/writing.ts
pnpm test:integration tests/integration/writing.ts
```

To compare the full shot with the isolated writing hand, build the SDK and run the following command. It prints a fresh temporary directory containing two SVG files at the same scale and time.

```sh
pnpm build
pnpm exec node --import=tsx --input-type=module <<'JS'
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createScene } from "asdtoon"
import { writingShot } from "./examples/writing.ts"

const dir = mkdtempSync(join(tmpdir(), "asdtoon-writing-"))
const { actor, scene } = writingShot()
const { width, height } = scene.options
const t = 0.75
const arm = actor.drawParts(actor.evaluate(t), ["right", "pencil", "fingers"])
const isolated = createScene({ width, height }).add(arm)
writeFileSync(join(dir, "scene.svg"), scene.renderSVG(t))
writeFileSync(join(dir, "arm.svg"), isolated.renderSVG(t))
console.log(dir)
JS
```

Check that the index finger covers the shaft and the pencil tip meets the end of the ink in `scene.svg`. In `arm.svg`, the left arm, desk and paper should be absent. See [grip diagnostics](#check-a-grip) if the tip drifts.

## Sample and inspect a scene

`pnpm build && pnpm exec tsx docs/m2/generate.mjs` writes the clean and annotated sheets, sampled measurements, trail and diagnostics under `output/m2/`. Pass `--reverse` to inspect the same frames in reverse display order.

### Finite geometry gate

Run measurements in the success callback of [checkGeometry](../packages/asdtoon/docs/m2/geometry.ts). The named actor’s frame rate determines the sample time. Pass that time in seconds when rendering a scene with a different frame rate. The failing bone in a target callback can belong to another actor.

[comparePosition](../packages/asdtoon/docs/m2/motion.ts) compares the authored endpoint and the displayed loop seam independently. Choose tolerances in scene units for the subject and mark intentional cuts explicitly. Sampling individual frames leaves subframe motion unmeasured.

### Generate the M2 evidence bundle

To retain multiple runs, give each generator invocation its own nonexistent child directory in `ASDTOON_OUTPUT_DIR`. The [performance measurements](#m2-rendering-cost-and-retained-heap) use a separate workload.

## One cue, three readings

![Rows: orb, cat, robot. Columns: start, peak, end.](../packages/asdtoon/docs/m4/celebrate.svg)

From `packages/asdtoon`, run `pnpm build` then `node --import tsx docs/m4/generate.ts` to regenerate this sheet. The [recipe](../packages/asdtoon/examples/celebrate.ts) dispatches `actor.at(1).perform("celebrate", {duration: 0.6, intensity: 0.8})` on three breathing instances. The map schedules a duration-bearing action at the already delayed cue time; it doesn't advance the caller. The orb rises, the cat fans its ears and curls its tail, and only the robot's lamp lights up.

[Scored interruption and replay](../packages/asdtoon/examples/intention-replay.ts)

## Evaluated playback on a layered lantern

The [lantern](../packages/asdtoon/docs/m5/lantern.svg) keeps its own gradient, clip paths and paint. [Host setup](../packages/asdtoon/docs/m5/host.ts) namespaces each copy. [Binding](../packages/asdtoon/docs/m5/binding.ts) converts the sampled world matrix to the carrier’s parent space. This preserves the artwork’s existing transform when a parent is already rotated or scaled.

Each copy has its own [transport](../packages/asdtoon/docs/m5/transport.ts). A host supplies a clock, display callback and optional motion preference. Use live evaluation for changing inputs and rebuild frozen samples when their inputs change. A full SVG render also supports changes in topology.

Run `pnpm test tests/m5-fixture.ts tests/playback.ts tests/m5-transport.ts` for the fixture, coordinate and lifecycle checks. These use a headless attribute tree. Browser appearance and native interpolation need separate visual evaluation.

## Choosing a secondary response

Use the [scored phase, analytical response and bounded lookback examples](../packages/asdtoon/examples/secondary.ts) to compare a stepped cue with a continuously moving target. Holding the target only at cue boundaries missed motion before the first cue. A two-second lookback met the angular tolerance for this trace. Other gains, damping and trajectories need their own measurement.

After building, run `pnpm exec tsx docs/m6/measure.mjs` for the midpoint comparison. The [recorded summary](../packages/asdtoon/docs/m6/summary.json) includes peak errors and timings.

## M2 rendering cost and retained heap

After `pnpm build`, run `node docs/m2/performance.mjs`. Compare runs on the same machine with the same runtime and loading path. The [recorded results](../packages/asdtoon/docs/m2/performance-results.json) include per-pass times and environment details. Peak RSS includes startup and rendering. Retained JavaScript heap measures the whole isolate after collection.

## Breaking changes from 0.2.0

| Previous call                        | 0.3.0                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| `createCharacter(human(), 30)`       | `createCharacter(humanoidRig(), {fps:30})`                                      |
| `actor.attach("tag","gripL",svg,10)` | `actor.attach("tag",{anchor:"gripL",art:svg,z:10})`                             |
| `actor.wear({band:{art:svg}})`       | `actor.wear({parts:{band:{art:svg}}})`                                          |
| `actor.wear({})`                     | `actor.removeOutfit()`                                                          |
| Temporary look with boolean hold     | `actor.at(1).lookAt(target,{hold:0.5,release:0.2})`                             |
| Global silhouette for a crossing arm | `actor.wear(articulated({base,outline,links}))` or `actor.wear(shirt(options))` |

The humanoid rig has no illustration. Replace the old half-width setting with explicit full shoulder and hip widths. Supply artwork through parts or garments. Shirt now creates a base and independent branches. Use depth and handLayer for overlap. Outfit part names are scoped as slot.name. Mark anatomy with region and use covers to suppress it.

Use world for exact upright orientation. Gravity enables swing by default. The positional attach overload and numeric fps overload are removed. Constraints use timed holds and optional layer-specific release. Generated IK and look keys no longer exist. Missing neutral expression channels can be undefined until first authored. Read optional channels with a zero fallback. The former illustrated demo, studies and movie encoder examples were removed. Preview now displays a technical fixture.

The package is ESM. Use the local archive from pnpm pack. No compatibility entry points or deprecated aliases are included.

## One score for two actors and a pencil

[`spatialScene()`](../packages/asdtoon/examples/spatial-score.ts) binds one pure `sample(seconds, board)` to the hand’s reach, both actors’ gaze, the pencil transform and the ink. To move a mark, pass two start/end pairs to `spatialScene` (see the endpoint edit in [the test](../packages/asdtoon/tests/interaction.ts)); keep the strokes nonzero and the rotated grip within reach. No renderer or rig binding needs the new coordinates.

Board coordinates are scene units, +y down, with no board transform. The pencil’s local tip is its origin; its grip is `(4,0)`. Translate to the sampled tip after rotating the pencil by the sampled heading (degrees clockwise). Aim eyes at the **tip**, but solve the explicit two-link chain for the **rotated grip**. Its hand socket has zero endpoint offset. Change the pencil art in that basis; changing the rig requires naming the corresponding chain and socket. The gravity ribbon is mounted on the solved hand, not on the pencil.

| Seconds | Tip | Ink |
|---|---|---|
| 0–1 | Along A | Extend A only |
| 1–1.5 | Lift and smoothstep to B, turning toward its heading | Hold A; B empty |
| 1.5–2.5 | Along B | Extend B independently |
| 2.5 onward | Lift and hold B’s end and heading | Hold both full prefixes |

Intervals include their left endpoint. During travel the hand stays pinned and a shadow indicates lift. On completion the hand releases over 0.3 s and the observer has a scheduled nod; nothing fires as a side effect of crossing a frame. Customize timing in the sample and align any release/reaction clips to the new completion time.

From `packages/asdtoon`, after `pnpm install --frozen-lockfile`:

```sh
pnpm test tests/interaction.ts docs/m2/samples.test.mjs
pnpm build
mkdir -p output
pnpm exec tsx examples/spatial-sheet.ts > output/spatial-sheet.svg
node docs/m2/baseline.mjs > output/m2-baseline.json
```

The headless sheet contains the 13 sequential probes, including both sides of each transition. Tests check sampled contents, transformed grip error while pinned, and cold/reused shuffled seeks; appearance and lift readability are not verified. This example needs neither a general open-path sampler nor simulation.

## Artwork at delivery size

![Pip before and after an edit and a reed bending in the wind](../packages/asdtoon/audit/artwork.png)

Compare the five poses at 50, 100 and 200 pixels per tile. Check that the collar, blink and expression remain legible, the fringe clears the eyes and the reed stays planted. Keep the head outline and reed base fixed while weighting local coordinates by turn or wind.

## Sunstep choreography

- [Pose keys](../packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/motion.ts) use zero-based frame indices. The body track uses smoothed landmark measurements with corrections where the dancer turns out of view. The arm and leg keys keep the dancer’s right side first throughout each turn.
- [Choreography](../packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/move.ts) interpolates the poses. Rotation uses seconds and continuous degrees. Each row of `plants` in `motion.ts` specifies an ankle index, start frame, anchor frame and end frame. The ankle follows the same courtyard point between three-frame blends. Hair uses the SDK’s `springTrack` at 24 fps, baked once for reversible playback. To retime the forward kick, adjust the leg keys around frame 187, the support foot curve and the sole reveal together.
- [Dancer](../packages/asd2d/examples/Sunstep.asd2d/characters/dancer/index.ts) draws each pose around the waist. Change the clothing paths, facial expression or hair motion here.
- [Courtyard](../packages/asd2d/examples/Sunstep.asd2d/scenes/courtyard/setup.ts) uses a fixed seed for the foliage. The shot applies camera movement and drifting leaves.

### Editing the motion data

The animation uses a 540 × 960 stage and a 24 fps choreography clock. Shot frame 188 is key index 187. The first column in each track gives the sample time.

| Track | Time | Remaining columns |
| --- | --- | --- |
| `body` | Frames | Waist x and y, zoom, spine lean and belt roll in degrees |
| `arms` | Frames | Upper arm and forearm angles from downward vertical, right then left |
| `legs` | Frames | Right ankle x and lift, left ankle x and lift, right and left knee offsets |
| `rotation`, `toss`, `gazeOffset` | Seconds | Continuous degrees |
| `reach` | Frames | Right and left arm reach factors |
| `kick` | Frames | Visibility of the shoe sole |

The separate 12 Hz landmark rows contain pairs of x and y offsets. They follow the right arm, left arm, right leg and left leg in that order. Each limb has two vectors from the body toward the extremity.

### How the rig works

[Tracking](../packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/tracking.ts) passes 12 Hz relative joint vectors from [landmarks.ts](../packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/landmarks.ts) to ASDTOON’s `retargetMotion`. Each vector is a pair of offsets in screen coordinates. Zero-length pairs mark missing observations. The animation samples the resulting directions at 24 fps and blends them with authored poses, downweighting conflicts such as a swapped wrist. It keeps the contact constraints on the supporting shoe. The measurements contain no frames or sound.

[The dancer](../packages/asd2d/examples/Sunstep.asd2d/characters/dancer/index.ts) uses `turnBody` to project the shoulders, ribs and waist from their own dimensions and orientations. Edit these sections to adjust the silhouette. Surface anchors position sleeves, seams and the shirt emblem. Rotation keys supply depth cues that a single camera cannot resolve reliably.
