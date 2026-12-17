# Coding agent workflow

Start here: [first character without a template](first-orb.md) — grouped artwork, a named anchor, blink/gaze, and replacing motion.

1. Install the tarball in a clean ESM directory. Compile [consumer.ts](../examples/consumer.ts) with strict NodeNext settings. Import only the root, node, debug and contours exports.
2. Start with an empty rig and declare sockets, chains and coordinate spaces. Keep a narrow inferred design type. Inspect actor.evaluate(t).points before adding artwork.
3. Use [geometric samples](../examples/geometry.ts) for deformation and [occlusion probes](../examples/occlusion.ts) for foreground tests. Check the frame before, during and after a transition, then sample in reverse order. Check pixels as well as matrices.
4. For unexpected motion compare actor.explain(key,t) at initial, base, constrained and final stages. For missing artwork check inspect(t).order and matrices, outfit coverage and the active view. Repeated callbacks must be pure.
5. Run pnpm test, pnpm regression and pnpm pack from the checkout. Reinstall each new archive in a fresh directory and check the installed version.

For checkout development use `.nvmrc`, the `packageManager` version and `pnpm install --frozen-lockfile`. Use `TEST_CONCURRENCY=1` or `2` (default) for `pnpm test`. Synchronize on readiness or completion, not sleeps; isolate fixtures and clean up owned resources. Keep render timings and heap measurements in separate benchmark runs, not correctness assertions. See the [runner notes](assessment/task-1-functional-suite.md).

For automated artifact checks, create a unique parent and set `ASDTOON_OUTPUT_DIR` to a **nonexistent child** for each `pnpm regression` or `pnpm exec tsx docs/m2/generate.mjs [--reverse]` invocation. Remove only the parent you created. Without the variable these commands still regenerate the documented `output/` and `output/m2/` files.

Finish builds before packing (prepack writes `dist/`). Pack once per checkout and pass the same archive to `sh docs/m1/check.sh`, `sh docs/m5/check.sh` and `sh docs/check-consumer.sh` as `"$external_scratch_parent" "$archive"` from the checkout root. Each script removes its own consumer, not the archive. Run `pnpm install --frozen-lockfile` first: consumers invoke that compiler and copy its matching Node declarations without needing registry metadata. `sh docs/check-packed-release.sh "$external_scratch_parent" "$archive"` runs all three and checks cleanup inside an enclosing workspace. For subprocess assertions, invoke resolved tooling directly, await exit, and use a hang guard rather than an elapsed-time assertion.

For a reliability audit, run three consecutive suites spanning both worker counts. Record test counts, skips, elapsed runner and build-inclusive times. Restart the sequence after any corrective change. Follow the [testing conventions](../AGENTS.md#testing) and [whole-suite verification procedure](assessment/task-5-verification.md); historical release counts and benchmark values are not thresholds.
