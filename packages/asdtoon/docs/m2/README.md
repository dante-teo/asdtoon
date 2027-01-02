# Sample and inspect a scene

`pnpm build && pnpm exec tsx docs/m2/generate.mjs` writes the clean and annotated sheets, sampled measurements, trail and diagnostics under `output/m2/`. Pass `--reverse` to inspect the same frames in reverse display order.

## Finite geometry gate

Run measurements in the success callback of [checkGeometry](geometry.ts). The named actor’s frame rate determines the sample time. Pass that time in seconds when rendering a scene with a different frame rate. The failing bone in a target callback can belong to another actor.

[comparePosition](motion.ts) compares the authored endpoint and the displayed loop seam independently. Choose tolerances in scene units for the subject and mark intentional cuts explicitly. Sampling individual frames leaves subframe motion unmeasured.

## Generate the M2 evidence bundle

To retain multiple runs, give each generator invocation its own nonexistent child directory in `ASDTOON_OUTPUT_DIR`. The [performance measurements](performance.md) use a separate workload.
