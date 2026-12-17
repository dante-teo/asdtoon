# M2 rendering cost and retained heap

For current verification, use `pnpm install --frozen-lockfile` and `pnpm build` from the checkout root. `pnpm test` includes protocol correctness but does **not** run the benchmark. Run `node docs/m2/performance.mjs` separately, and `node --no-expose-gc docs/m2/heap.mjs` to exercise the no-GC path. See the [current audit](../assessment/task-5-verification.md); the table below is historical. For the recorded [individual results](performance-results.json), Deno 2.9.9 emitted JS only; Node 26.14.0 loaded the package exports from `dist` and the TS examples natively:

```sh
DENO_DIR=$PWD/output/tools deno transpile --no-config --no-lock --no-check --no-npm --no-remote --outdir dist src/*.ts && cp dist/src/*.js dist/
node --test docs/m2/perf-protocol.test.mjs
node docs/m2/performance.mjs > performance-local.json
```

A dependency-prepared checkout can use `pnpm build` instead; keep the build and loading path fixed across a comparison. The runner starts three Node processes sequentially on the same machine, then a separate `--expose-gc` process. Workers use the same Node executable with an empty environment (no inherited `NODE_OPTIONS` or compile cache) and no parent CLI flags. Render workers run the six-scene correctness checks first, discard one warmup pass, then time five passes. Each pass renders 61 sequential SVG strings per scene (frames 0–60 inclusive at 60 Hz). No explicit GC, evidence capture, file writes, rasterization or encoding in the timed loop.

| Fresh process (Apple M1 Max, Darwin arm64) | Median ms / 366 strings | Peak process RSS (KiB) |
| ------------------------------------------ | ----------------------: | ---------------------: |
| 1                                          |                   9.444 |                 110032 |
| 2                                          |                   9.464 |                 110480 |
| 3                                          |                   9.572 |                 110032 |

These are repeat measurements, not a before/after speedup. Peak RSS includes startup, imports, correctness snapshots and warmup, not just rendering. Compare like metadata and retain all runs: scheduler activity, JIT and GC can move the median and peak independently.

**Retained JS heap (bytes, not RSS).** Warm up by constructing and evaluating 100 independent mechanical hinge actors (`geometryActor`, evaluated at 0.5 s), discard them, force GC: baseline **8217880 bytes**. For each cohort construct fresh actors the same way, hold all in one array across GC, then empty it and GC again.

| Actors | Live heap bytes | After release, heap bytes |
| -----: | --------------: | ------------------------: |
|      1 |         8243496 |                   8233496 |
|     10 |         8305664 |                   8223896 |
|    100 |         9029408 |                   8224760 |

These are whole-isolate `heapUsed` snapshots, not exact actor sizes or native allocations. Runtime caches and measurement overhead can persist after release. Running `node --no-expose-gc docs/m2/heap.mjs` reports `gcAvailable: false` and omits the measurements. No timing target, growth ordering or exact baseline recovery is required.

**Verification.** Keep worker-launch correctness tests small: use controlled scripts for flags, output, exit and timeout behavior, not the render and GC benchmarks. Worker deadlines are hang guards, not performance budgets. Validate published records against their recorded environment; missing CPU metadata is not evidence of a matching machine. To exercise the full integration with a poisoned parent, set the option _after_ Node has started:

```sh
node --input-type=module -e "process.env.NODE_OPTIONS='--not-a-node-option'; const {benchmark}=await import('./docs/m2/performance.mjs'); console.log(JSON.stringify(await benchmark()))"
```
