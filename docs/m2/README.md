# M2 task 1: six-scene comparison baseline

From the checkout, with dependencies installed and Node 26:

```sh
pnpm build
node docs/assessment/cross-character.mjs
node docs/m2/baseline.mjs > baseline.json
node --test docs/m2/samples.test.mjs
```

Both baseline commands run the [eight scenario checkpoints](../assessment/task-6-cross-character.md). The first retains the timing workload; the second emits data only after the checks pass. Across six scenes, 366 state/SVG pairs matched their sequential references in the `(17*i)%61` permutation; every repeated frame 60 matched the reference endpoint. The morph checkpoint at 1.6 s is additional to this window.

Use `createBaseline()` for fresh instances, `checkBaseline(b)` for the original probes and `sample(b, frame)` for JSON records. Compare by `(fixture, actor, subject, frame)`, not array position. `fps` is the scene rate (60); `value` is a finite scalar, world `{x,y}`, or SVG affine `[a,b,c,d,e,f]` (dimensionless basis, translation in scene units). Subjects distinguish world points, resolved pose channels, bone transforms, layer bindings and resolved looks. Only present channels/bindings are emitted; unbound geometry is not assigned a synthetic matrix. Samples contain measurements, not the callback or rig; signed zero is normalized for JSON. The contact sampler reads the unique radius-4 circle with explicit center coordinates from the interaction SVG (authored directly in scene coordinates), not from the gaze target. At frames 15/45/60 both gazes matched the prop at x=172.5/177.5/180, y=154, with hand error below one scene unit.

**Effort accounting.** Count nonblank Deno 2.9.9 formatted setup lines through scheduling/construction, including closing braces. Exclude imports, assertions, sheet/sampling helpers and harness glue. Human through placement: 10 new; cat through pose: 20 new; geometry and contours: 64 and 38 reused. Relative to the original 64-line geometry fixture, the actor return, extra function boundary and scene wrapper signature are three lines of access glue, not new authoring. Scene factory, registry, retaining actor handles, fixture wrapper, probes and record projection are also harness work. No shared-target simplification was made: the orb still has two mounts on one anchor, cat six mounts from two sites; interaction adds eight lines, feeds three constraints from one target and duplicates y in the renderer.

**Preservation and escape hatches.** Literal plum paint and radius survive palm translation; the hand binding moves independently, and mounting on one twin leaves the other untouched. Shirt color, cat swing, hinge length/angle, morph vertices/features and replayed channel steps have separate probes. Missing default `head` broke orb gaze; specifying `gaze.bone: "orb"` fixed it without altering art. Keep authored bones, offsets, geometry, pose channels, time functions and rendering callbacks replaceable; use `inspect` matrices to distinguish binding problems from artwork changes. These checks compare sampled behavior, not artistic quality or continuity between frames.

See the [fresh-process timing and retained-heap comparison](performance.md) for the separate M2 performance protocol.

## Finite geometry gate

`checkGeometry(actorId, instance, frame, onValid?)` in [geometry.ts](geometry.ts)
uses the actor’s frame rate. Supply a stable actor ID. The return value is an
array of findings for that frame (empty on success). Each finding identifies
`actor`, integer `frame`, subject `kind` and `subject` name, `component`, and
`code`. There is no numeric measurement for a failed component.

- `invalid_point`: resolved joint or socket, component `x` or `y` in scene units.
- `invalid_transform`: resolved part, affine SVG component `a` through `f`.
- `invalid_transform` on a bone: inspection threw the rig’s transform error;
  `matrix` identifies the whole transform because no entry was returned. Other
  inspection errors propagate rather than masquerading as geometry findings.

Collect measurements or render only inside `onValid`; do not serialize the raw
inspection. For a sampled motion comparison require valid samples at both frame
addresses, record them in comparison order, and check the derived measurement
itself for finiteness before reporting it with its units and policy threshold.
Do not substitute zero or bridge a missing frame. This gate checks resolved
geometry, not arbitrary SVG artwork or continuity between frames.

Run `pnpm test` for the independent 60-fps overflow and normal controls.

`actor` and `frame` always identify the inspection request. For returned geometry,
`subjectOwner: "actor"` confirms ownership. For a bone exception, `subject` is
only the name from the error and `subjectOwner: "unknown"`: the failing bone
could belong to a constraint target. Do not index it as this actor’s bone.

For a scene drawing just this actor:

```ts
const findings = checkGeometry("lead", actor, 60, (sample) => {
  emitSVG(scene.renderSVG(sample.state.time));
});
```

`sample.state.time` is in seconds. Reusing `frames(60)` with a different scene
fps would render another instant. Check every actor drawn at that same time in
seconds before rendering; do not reuse one actor’s frame index for another fps.

Use `ComparisonFinding` in geometry.ts for paired samples, e.g.
`{actor:"lead", frames:[59,0], subject:"hub", code:"loop_boundary", units:"scene units", threshold:1, observed:11.8}`.
`frames` are integer addresses at the named actor’s fps in traversal order (do
not sort). Supply a finite policy threshold in the stated units. Omit `observed`
when unavailable or non-finite; never serialize it as `null`.

[comparePosition](motion.ts) checks a named world joint or socket in scene units.
Supply `steps: [{frames: [29,30], maximum: 10}]`; an exceeded limit is a
`motion_jump` unless a `cuts` entry matches actor, subject, `channel: "position"`
and arrival frame. `intentional_cut` is information, not a warning. A `loop`
with `start: 0, endExclusive: 60, endpointTolerance: 0.01, maximumStep: 1`
checks authored [0,60] and displayed [59,0] independently. Within-limit pairs
produce no finding. Invalid samples retain geometry findings instead of a
comparison. A joint or socket absent at a sampled frame yields `missing_subject`;
only pairs using that frame are skipped. Derived overflow produces `invalid_distance` without a measurement.
Sampling cannot establish subframe or velocity continuity. Loop intent, cuts,
frame selection and thresholds belong to the consumer, not the core runtime.

## Generate the M2 evidence bundle

From the checkout root run `pnpm build && pnpm exec tsx docs/m2/generate.mjs`.
Append `--reverse` to the generator to reverse cell order. The generator checks
both traversals by frame rather than comparing whole grids in display order.
Generated files in `output/m2/`:

- `orb-clean.svg`, `orb-annotated.svg`: eleven 100×80 cells, three columns and four rows.
  Rest at 0, blink onset 59/60/61, mid-blink 90, release 119/120/121, snap 179/180/181.
- `contact-clean.svg`, `contact-annotated.svg`: nine 320×260 cells around
  baseline contact checkpoints 15, 45 and 60 (one frame either side).
- `samples.json`: cell order at 60 fps, world rim samples and paired position
  and rotation differences, plus baseline prop, hand, error and gaze records.
- `trail.svg`: chronological world rim vertices; repeated positions coincide.
- `diagnostics.json`: overflow at socket `tip.x` and bound part `marker.e`, undeclared/declared jump and displayed
  seam despite equal authored endpoints. Thresholds belong to this fixture.

These structural checks do not measure appearance, appeal or playback smoothness.
