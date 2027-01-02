# Inspecting samples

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

For frame-specific overlays, trails and paired measurements, [generate the M2 evidence bundle](m2/README.md#generate-the-m2-evidence-bundle).

## Check a grip

During a hold, find the active reach by chain name in `actor.inspect(t).goals`. An absent goal means there is no active reach for that chain. For each active reach, `end` names the bone or socket, `actual` gives its final scene position, and `gap` measures its distance from `target` after overrides.

- **The gap grows.** Check the goal weight first. A fade allows separation. At full weight, check joint limits, target distance, other reaches on the same arm and later bone overrides.
- **The gap is small but the pen misses.** Check whether `end` names the wrist or the grip. Then compare `apply(matrices.pen, tip)` with the [stroke contact](attachments.md#writing-on-a-moving-page). A different angle, attachment offset or inherited scale can move the tip while the grip stays put.
- **Both measurements pass but the drawing looks wrong.** Inspect elbow placement, finger artwork and the order of the layers around the prop.

## Audit contacts and export cues

Run `scene.auditContacts({ start: 0, end: 71, maxGap: 1 })` to check 72 local frames. A gap greater than one scene unit produces a record like this one.

```json
{"actor":0,"frame":12,"chain":"armL","end":"handL","gap":3.5}
```

`actor` counts characters in scene insertion order from zero. The `end` field identifies the bone or socket measured after overrides. To exempt a deliberate miss, add `ignore: issue => issue.chain === "armL" && issue.frame === 12` to the options.

Use `actor.contacts(t)` to check one pose. Only the highest-priority active reach on each chain counts. A fading reach still takes precedence over a lower layer, so the scan skips that chain until the winning reach has full weight. Use `actor.inspect(t).goals` to inspect all active reaches during a transition.

An empty report can also mean there was no active reach. Check the rendered artwork separately for fingers crossing a prop or a mask hiding the wrong layer. The [typing walkthrough](verification.md#review-laptop-typing) shows how to select frames from tap markers and export the event list.

## Isolate a drawing layer

In the [writing shot](../examples/writing.ts), `actor.drawParts(actor.evaluate(t), ["right", "pencil", "fingers"])` returns an SVG fragment with the arm, pencil and fingers in their resolved depth order. Names select parts, so changing the order of the list leaves the overlap unchanged. Use `actor.inspect(t).order` to find available names. An empty list draws nothing and omitting the list draws all visible character parts.

The fragment already includes scene transforms. Add it directly to a transparent scene with the original dimensions. Include any separate parts supplying referenced SVG definitions. The page and desk edge are separate scene items and stay outside the fragment. [Render the isolated shot](verification.md#writing-and-grip-contact) to check for stray pixels.

## Scan a hold

After `pnpm build`, run this from the checkout in a directory with no existing draft.svg or fixed.svg. The [telescoping robot](../examples/contact.ts) reaches for an orange weight, carries it during [1, 2) seconds and retracts with a deliberate wrist snap.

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

## Evaluation and tradeoffs

`evaluate` supplies world-space bone and socket points and transforms at any time; `apply` maps an authored artwork point into that same space. An agent can scan a chosen interval, print every failing frame and use `sheet` or `overlay` to review nearby poses. The robot recipe combines these primitives for contact, a planted base, orientation changes and a released prop. Its draft and fixed versions keep the deliberate snap. The accompanying test checks both forward and reverse seeks at 20 and 60 fps. This reduces the work of assembling a scan, but authors must still choose points, intervals, tolerances and a sampling rate, and interpret the images. In particular, a sample can miss a short event between frames and a small numerical gap does not prove a good silhouette.

For a character attachment, `inspect(t).matrices[name]` maps a point in the prop artwork to scene space; compare that point with `inspect(t).state.points[socket]` during the intended hold. Socket offsets and attachment offsets are different things: both can place the artwork away from the visible hand. The [attachment guide](attachments.md) covers local, world and gravity orientations and view-specific sockets; the [handoff example](../examples/handoff.ts) shows a transfer between owners. An attached prop follows its anchor, so a pickup or release still needs authored staging and interval logic. In the [animator skill's roll lesson](../skills/asdtoon-animator/examples/roll.ts), the broom and pan use grip sockets and attachment matrices; its checks deliberately vary attachment and socket offsets, inspect layering, and compare seeks at 30 and 60 fps. The skill supplies useful runnable examples but its entry point does not explain this interval diagnostic workflow, which is why this guide connects the pieces.

IK solves a two-link chain toward a target with a selected bend; joint limits, unreachable targets, blends and subsequent bone overrides can affect the result. A reached target alone does not establish a plausible elbow or connected artwork. Compare the end to the goal, inspect the intermediate joint and its orientation over time, and review the surrounding frames. See [actions](actions.md) for reach and override behavior.

The reported production symptoms suggest authoring issues to investigate: a spoon missing a mouth, premature pickup, sliding feet and lost grips can result from timing, targets or artwork alignment; unnatural elbows and apparently disconnected limbs can also arise from bend choices or drawing geometry. These are hypotheses from the production description, not diagnoses of particular shots. The optional day-off project was not available for inspection in this evaluation, so no conclusions about its implementation are claimed. The recurring SDK friction is discoverability and composition of interval checks and visual context, not evidence that the solver should decide what motion is correct.

No core API change is needed for this example. This recipe was chosen over a new constraint framework, anatomy rules or automatic corrections: the existing sampled geometry and rendering primitives express the checks while leaving coordinate systems, custom rigs, timing, intentional discontinuities and tolerances with the author. A generic interval abstraction may become worthwhile if repeated independent uses expose a common need, but this example alone does not establish one.

## Review an artwork change

After building the SDK, run `pnpm exec tsx examples/beacon-review.ts` from the repository. The [beacon](../examples/beacon-review.ts) grows while its motion stays the same. Its center stays in frame even as the right edge of the light crosses the border. The example uses the optional development renderer `@resvg/resvg-js`.

Reuse the [Node helpers](../examples/artwork-review.ts) with your own characters. Call `compareMotion(before, after, samples)` with frame numbers on each actor's own clock. Include cue boundaries and adjacent frames. It compares exact sampled values and the ordered clip start and end times exposed by inspection. Adding a clip can therefore produce a timing difference even with identical poses. Matching samples give no guarantee between frames.

By default every active part is checked by name, including socket parents for bindings, anchors and orientation targets. Artwork and paint order can change freely. When adding decorative layers, pass stable names as a fourth argument, for example `["lamp", "handle"]`. This limits only the binding check.

For coverage, supply a transparent RGBA renderer. The helper isolates one actor and expands the viewport without scaling. Use absolute SVG coordinates because percentages can shift with viewport size. Counts measure pixels with nonzero alpha at this resolution, including antialiasing. Review outside pixels, disappearing ink and large changes in visible area. The beacon's 25% threshold is a review hint. If ink touches the padded edge, increase padding and measure again. Even a clear margin can miss detached shapes beyond the raster or artwork hidden by internal masks. Inspect flagged frames in the full composition.
