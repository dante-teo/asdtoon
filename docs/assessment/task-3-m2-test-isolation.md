# M2 worker protocol audit

The previous option-isolation assertion paid for three timed render processes and a heap study just to check child startup. It now uses the same launcher with disposable scripts and checks flags, clean environment, failure diagnostics, invalid JSON and forced termination. The launcher waits for each direct child before continuing; its deadline is for hangs, not for comparing machines.

After the documented Deno transpile step, `node --test docs/m2/perf-protocol.test.mjs` and `node --test docs/m2/samples.test.mjs` passed. The poisoned-parent benchmark command in [performance.md](../m2/performance.md) produced three sequential render records (distinct PIDs, one warmup, five 366-render samples each) and the separate GC-enabled heap cohorts. `node docs/m2/heap.mjs` reported GC unavailable and omitted byte measurements.

The samples tests check geometry at fixture times, not execution speed. Cross-character rendering and `examples/bench.ts` report timings without imposing targets; the heap report checks byte measurements without requiring ordering or recovery. No changes to those workloads or published observations were needed.

M6's measurement script passed with Deno's `--unstable-sloppy-imports` and a local import map resolving `asdtoon` to the built `dist/index.js` (bare Node does not resolve the example's `.js` specifier to TypeScript). Its 0.05-degree error and 0.005-degree reference-agreement assertions precede the separate elapsed-time observations. This audit covered the M2 checks and related measurement contracts, not the repository-wide suite.

Review follow-up: the stall fixture now announces readiness before its execution deadline is armed, independently of the startup hang guard. The regression checks SIGKILL and that the reported PID is gone. A successful child emitting an incomplete heap record now reports the script, status and stderr while preserving the validation exception. Both M2 files passed directly and together at concurrency 1 and 2; the poisoned-parent benchmark and no-GC report also passed.
