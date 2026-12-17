# Functional runner: discovery and scheduling

Use the checkout's `.nvmrc` (Node 26.14.0), pnpm 11.28.13, and
`pnpm install --frozen-lockfile`. These are development pins, not new engine
requirements for SDK consumers (Node 22+). Release verification uses the same
pins. The seven exact devDependency versions match the previously resolved
lockfile entries; no packages were upgraded. The workspace esbuild build-script
policy and both existing TypeScript build passes remain unchanged.

`pnpm test` builds dist, type-checks examples and TS tests, then runs Node's
process-isolated test runner with the tsx loader. Add TS cases in `tests/*.ts`
(including files without a `.test` suffix) and M2 protocol cases in
`docs/m2/*.test.mjs`. Benchmarks are not discovery entry points. Use
`TEST_CONCURRENCY=1 pnpm test` to serialize files; the default and only other
supported value is `2`. The cap is independent of CPU count. The runner forwards
output and exits unsuccessfully on test failure or abnormal termination. It
does not retry tests or check their elapsed time.

## Local comparison (observations, not performance criteria)

Original command: `pnpm build && tsx --test tests/*.ts`, implicit Node file
concurrency (10 available CPUs), built from a frozen offline installation.
Inventory: author, contours, handoff, interaction, m2-geometry, m2-motion,
m4-celebrate, m5-fixture, m5-transport, playback, refinement, sdk, secondary,
semantic-actions and style (all `.ts`). Neither M2 `.test.mjs` file ran.

| `pnpm test` configuration | Tests passed | Runner seconds | Wall seconds incl. build |
|--|--:|--:|--:|
| Original | 106 | 7.40 | 23.14 |
| `TEST_CONCURRENCY=1` | 112 | 20.58 | 33.38 |
| `TEST_CONCURRENCY=2` | 112 | 12.31 | 26.61 |

`pnpm install --offline --frozen-lockfile` succeeded after pinning. Compared
sorted case names from both worker counts: identical, with all 106 original
names retained. The six additions to discovery were:

- `samples.test.mjs`: measure rendered contact independently of the gaze target;
  named orb measurements survive reversed draw order; root rotation is sampled in degrees.
- `perf-protocol.test.mjs`: five-pass median uses numeric order; reject incompatible evidence;
  published processes have comparable render and retained-heap measurements;
  runner isolates workers from parent NODE_OPTIONS.

At both worker counts, a disposable two-file fixture with one deliberate failure
ran both cases and exited nonzero. Empty, zero, negative, fractional, above-cap
and nonnumeric settings all exited nonzero with the expected diagnostic.

## Review verification

The table above predates the review fixes. The runner now forwards POSIX
cancellation and waits for its child. A new fixture signals readiness before
cancellation and observes both worker socket closure and wrapper termination. Windows does not
deliver POSIX SIGTERM handlers; this scenario is POSIX-specific.

The NODE_OPTIONS case probes the benchmark's isolated launcher with a trivial
worker; it no longer renders frames or measures retained heaps. Run
`node docs/m2/performance.mjs` after building for the actual measurements.
The standalone report still returned three render records and GC evidence.

Three consecutive `pnpm test` runs (worker counts 1, 2, 2) passed 113 cases
with runner durations of 4.35, 2.18 and 1.91 seconds. The name inventories
matched across counts: the cancellation fixture adds one to the 112 above.
The frozen offline install, build/type checks, invalid settings, deliberate
failure at both counts, and `pnpm pack` also passed local verification. These
observations are not speed thresholds. CI and consumer runtime testing on
Node 22 were not exercised in this review.

The failure-propagation regression now runs a fresh wrapper outside the parent
Node test context at each worker count. It checks the intentional diagnostic,
nonzero exit and one marker per case, without assuming TAP formatting. Both
cases passed in `node --import=tsx --test tests/test-runner.ts`; all six invalid
settings were rejected. `TEST_CONCURRENCY=1 pnpm test` and
`TEST_CONCURRENCY=2 pnpm test` each passed 115 cases (5.26 and 3.67 runner
seconds, respectively), including the two propagation regressions. Task 5 owns
the final consecutive runs and order-wide checks after integration; these local
runs used Node 26.14.0, not the Node 22 consumer environment.
