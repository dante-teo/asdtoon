# M5: evaluated playback on a layered lantern

The lantern is original synthetic artwork for the [roadmap](../task-7-roadmap.md) and [playback recipe](../task-4-playback.md). It is not the missing authorized production asset, a fidelity assessment, or grounds to promote an adapter.

`host.ts` parses a fresh attribute tree per mount. The preorder source inventory records all elements and attributes before namespacing; the second snapshot excludes only the carrier and spark placement wrappers. Inherited paint stays on the housing, not baked into its pane. Lookup uses one shared document. The fixture rewrites whole attribute values `url(#id)` and fragment-only `href`/`xlink:href` (`id` uses letters, digits, underscores or hyphens). It does not rewrite CSS selectors, stylesheets, inline style declarations, SMIL timing references or external URLs. This is not a general SVG importer or browser renderer.

Run `pnpm build && pnpm exec tsx --test tests/m5-fixture.ts`.

For fixed topology, `binding.ts` projects the first actor's evaluated leaf world matrix and optional glow once per frame. Pass the frozen samples to each `bind(copy.targets, parentCTM, samples)`. Supply the actual, fixed carrier parent-to-scene matrix (including any viewport mapping); rebind if that coordinate system changes. As in [the M1 coordinate contract](../first-orb.md), matrix order matters: the carrier receives `inverse(parentCTM) × world`, and the housing keeps its authored inner transform. A missing leaf is an error; absent glow restores the captured opacity attribute, removing it only if the artwork had none. A host can omit the spark handle entirely. The recipe does not reconcile changing layers or topology: keep `scene.renderSVG(t)` for those frames.

`seek(frame)` addresses the shared table; `apply(project(scene.evaluate(t)))` accepts a live projection instead. Each binding owns only the two indicated attributes on its own handles. `restore()` reinstates the captured setup strings (or removes originally absent attributes), is repeatable, and does not disable later seeks. The transport should stop scheduling before restoration. Run `pnpm build && pnpm exec tsx --test tests/playback.ts`.

`transport(clock, durationSeconds, display, loopFps?)` owns one playback position. For continuous playback pass `t => binding.apply(project(scene.evaluate(t)))`; for a frame table pass e.g. `t => binding.seek(Math.round(t * 4))` and loop at 4 fps. The clock supplies monotonic milliseconds and a cancel function per one-shot request. Rates must be positive and no greater than `Number.MAX_SAFE_INTEGER`. Scheduled ticks skip unchanged display times; an explicit seek always reapplies the sample. If display throws, playback stops. Nonlooping playback holds the endpoint until sought elsewhere; loops wrap before selecting the displayed frame. Pause before restoring the binding.

The optional fifth transport argument accepts `{ motion, restore: binding.restore }`.
`motion.reduced()` reads the initial preference, `motion.subscribe(change)` returns
its unsubscribe function, and `motion.still` is a local time in seconds. Entering
reduced motion displays that still; explicit seeks replace it. Opting back in
resumes from the still or latest seek, with a fresh wall-clock anchor, only if
play was requested and not paused. `dispose()` cancels the request, disconnects
preference delivery and restores this binding once. Route queued host input to
player methods (inert after disposal); release any host input listeners in the
same cleanup callback. No browser event or native animation handle is required.

## Reproduce from the checkout

Use Node 26 (tested): the cross-character runner imports TypeScript directly.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm exec tsx --test tests/m5-fixture.ts tests/playback.ts tests/m5-transport.ts
sh docs/m5/check.sh "$external_scratch_parent" "$archive"
pnpm test
pnpm regression
node docs/assessment/cross-character.mjs
```

The packed ESM consumer installs the checkout tarball offline after the initial install, compiles against the public root with strict NodeNext and `--lib ES2022` (no DOM library), then renders frame 2 at 4 fps in Node. It checks that this is the half-second SVG, not the rest SVG. The M2 comparison remains six scenes × 61 frames: 366 matching sequential/permuted state–SVG pairs plus the [existing scenario checkpoints](../assessment/task-6-cross-character.md).

### What to compare, not just how many writes

- [Fixture probe](../../tests/m5-fixture.ts): inventory the ridge, gradient and stops, housing transform and inherited paints, pane and spark before mounting. Give each copy a distinct prefix or isolate documents. Redirecting one housing to the sibling gradient fails the ownership check even without another counted write; rewrite the reference along with the definition. Compare unbound attributes to the post-setup snapshot, not the pre-prefix IDs.
- [Binding probe](../../tests/playback.ts): after shuffled independent seeks, compose the actual parent with the written wrapper and compare `(0,0)`, `(1,0)` and `(0,1)` to the evaluated world transform within **1e−6 scene units** Euclidean distance each. Writing world placement directly applies the parent twice: the basis check fails. Pass the actual CTM instead of identity. A missing required carrier fails by name; supply the wrapper rather than moving the housing. Keep optional opacity on its own spark wrapper.
- [Manual-clock probes](../../tests/m5-transport.ts): create one transport per binding, not one shared playhead. For a one-second loop at 4 fps, 999 ms displays frame 3; **1000 ms wraps to frame 0**, not the endpoint. A speed change re-anchors local time. Repeated display causes no redundant attribute writes. Even queued callbacks after double disposal must produce zero writes, without stopping the sibling.

### Setup cost and limits

By the [M1/M2 accounting rule](../assessment/task-6-cross-character.md), the scene, mounts and bindings for two copies take **27 nonblank formatted lines**: in `tests/playback.ts` take `const actor` through `const samples` and `const doc` through the two `instance` calls, format together with `deno fmt --no-config --ext ts -` (2.9.9), and count including closing braces. This includes construction of the shared table, not sampling assertions, imports, probe clocks, authored SVG or the reusable host/binding/transport implementations. It measures call-site setup, not total implementation cost. The full-SVG art and incremental projection both name leaf and map glow to opacity; the two mounts reuse one projection but each needs its own handles, parent matrix, originals and clock state.

Transport and lifecycle wiring adds **10 nonblank formatted lines** through scheduling for both copies, given a host `clock` and `motion` preference source. This excludes the manual-clock and preference test harnesses:

```ts
const players = [a, b].map((view) =>
  transport(
    clock,
    1,
    (t) => view.seek(Math.round(t * 4)),
    4,
    { motion, restore: view.restore },
  )
);
for (const player of players) player.play();
```

At teardown, call `dispose()` on each player.

Keep live evaluation for changing inputs (or rebuild frozen samples), custom attribute writers for different artwork, and full SVG rendering for topology changes. One synthetic attribute host does not justify an opt-in package subpath, importer, WAAPI adapter, polyfill or DOM dependency in root. Authorized production-asset comparison, actual host fidelity, native interpolation, visual appearance and smoothness remain **unverified**.
