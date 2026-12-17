# M6 — secondary response comparison and adoption decision

Run `pnpm build` then `pnpm exec tsx docs/m6/measure.mjs > measurements.json` from the checkout. [Summary from one run](summary.json) retains the peak rows and a separate timing section; the command also emits each midpoint. Channel indices run from tail base to tip; the needle has index 0.

**Protocol.** For each of the four fixture channels, budget 0.05 degree absolute angle error at the 96 interval midpoints of the first four seconds at 24 fps. Start at zero degrees and zero degrees/s. Use the fixture gain, delay, decay k and damped frequency w unchanged. At delayed score time, the cue target steps from zero to +gain at lift and to −gain at touchdown. The continuous target is instead gain × tip.x / 30 (30 scene units is the final x). Independent midpoint integration solves `x'' = (k²+w²)(target−x) − 2kx'` at 3072 and 6144 steps/s; require agreement within 0.005 degree and use the finer result. Both grids align with delayed cue edges. Phase is an authored envelope, not a numerical approximation to this equation.

**Decision.** For cue forcing, analytical peak error was below 0.000047 degree on every channel. No sampling is needed for these holds. For the moving tip, holding the target only at cue boundaries missed by 10.68–34.99 degrees: motion before the first cue alone defeats that representation. This is not evidence against analytical solutions for specially modeled ramps. Restarting from rest two seconds back and holding midpoint targets at 192 steps/s reduced maximum error to 0.00705 degree or less. Comparing to the same samples without truncation isolates the window contribution (`maxWindowDifference`, degrees). The needle's largest total error occurred before truncation even began.

The bounded query reads at most 384 score samples per channel regardless of elapsed time and retains no mutable state. Reordering queries and converting identical timestamps through 24/60 fps frame addresses did not change results. On Node 26.14.0 macOS arm64, 1000 needle queries spanning one second starting at 2, 20 or 2000 seconds took about 49 ms per batch, including score sampling but not rendering. Timing is observational, not a regression threshold. Older forcing matters mathematically but not beyond the declared budget on this trace: stop before a bake or cache. This does not establish a window for other gains, damping or scores.

## Handoff

From the checkout, with Node 26.14.0 and pnpm:

```sh
pnpm install --frozen-lockfile
pnpm test tests/secondary.ts
pnpm build
node docs/assessment/cross-character.mjs
pnpm exec tsx docs/m6/measure.mjs > measurements.json
```

The measurement command asserts the budgets and negative controls before printing results. Compare `peaks` with [the saved run](summary.json), not elapsed times. On rerun the peak rows matched, 74 tests passed, and the six-scene baseline retained 366 matching state/SVG pairs (frames 0–60 inclusive). The timed baseline builds SVG strings; neither that nor the query benchmark measures production playback. Visual appeal and playback smoothness remain unverified.

**Setup and reuse.** In [the consumer fixture](../../examples/secondary.ts), the tail takes three joint parameter rows and the needle one, each specifying gain, delay, duration, decay and frequency. Both map the same two contact cues to signed targets and channel angle to SVG rotation; the score lookup and response calculation are shared, not four separate controllers. The tail nests three pivots; the needle rotates a single path. Authors retain the phase envelope instead of damping, per-joint overrides, score timing, pivot layout and arbitrary art. No existing gravity mount changes.

Using the [M2 setup-line rule](../m2/README.md), the tail needs **10 design-specific lines** (5 parameter lines + 5 art lines); the needle needs **2** (1 + 1). Both use **15 shared setup lines**: 4 for cue mapping, 2 enclosing the design table, 4 opening the scene callback through art selection, and 5 for placement and closing construction. That is 25 lines for the tail or 17 for the needle including shared setup, and 27 for both together. The response types, joint constructor and response math are reusable implementation, not per-design setup. Imports, comments, validation, sampling helpers, fixture wrapper and measurement harness are excluded.

To audit the counts, number the Deno 2.9.9 formatted source (not the checkout's line breaks):

```sh
deno fmt --ext ts - < examples/secondary.ts | nl -ba
```

Count nonblank lines, including closing delimiters: shared 5–8, 24, 31, 110–113 and 120–124; tail 25–29 and 115–119; needle 30 and 114.

**Failure probes.** Resetting angle at reversal would jump; keeping angle but resetting velocity loses the incoming slope. The analytical segment carries both endpoint values. Phase instead finishes overlapping envelopes; it settles but is not a substitute for the numerical reference. The cue-held moving-tip failure above is fixed by sampling the continuous target within the window, not by caching playback history. [Recipe tests](../../tests/secondary.ts) cover stationary settle, fresh and shuffled reads, and query contact directly before, at and after lift, touchdown and completion (±0.000001 seconds); no discrete flag is interpolated.

**Not applicable:** baked midpoint interpolation, nonzero initial velocity bake trials, checkpoint byte caps, eviction, worst checkpoint seek/replay work, and cold/warm/evicted/rebuilt cache comparisons after independent seed or driver revisions. There is no stored trajectory to invalidate. Revisit only with a fixture whose relevant history exceeds a bounded query under its specified tolerance. Neither design establishes an accepted shared SDK cost/error budget; these are external recipes, not a solver or playback API.
