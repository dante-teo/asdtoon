# SDK and playback fixture audit

- `author.ts` used Resvg defaults for four renders, unlike the refinement and regression probes. All four now disable system font discovery. The expected red and alpha channel values, sheet dimensions and sample coordinates are unchanged.
- `sdk.ts` already awaited writes in a unique temporary directory. The new coverage starts two independent exports with the same filenames but different scene widths and moving artwork. It checks both complete files in each directory and waits for both cleanups before reporting failures. A separate fixture rejects the second render, verifies the first file was written and checks that the owned directory is gone. Cleanup is a fixture responsibility, not a rollback guarantee of `writeSequence`.
- The playback fixtures use in-memory hosts and an injected monotonic clock. The new transport case advances time without dispatch, then delivers a cancelled callback **before** the current one. After 3375 ms the former must neither write nor displace its successor; the latter clamps at the endpoint or presents the quantized loop phase, with zero or one pending request respectively. Existing disposal, sibling ownership and authored boundary cases remain intact.
- Across the contour, refinement, style, secondary motion, handoff, geometry, motion, semantic action and interaction cases, sampled times are authored inputs, not deadlines. Operation counts and geometric tolerances are correctness checks, not throughput targets. M5 host mounts parse the module-relative SVG into fresh elements. The celebrate sheet matched its tracked SVG exactly; neither generator nor reference was changed. No production change was needed. The interaction CLI subprocess remains task 4's boundary.

## Local verification

From the checkout, using Node 26.14.0 and the frozen pnpm lockfile:

```sh
pnpm install --offline --frozen-lockfile
pnpm build
for f in author sdk m4-celebrate m5-transport; do pnpm exec tsx --test tests/$f.ts || exit 1; done
pnpm exec tsx --test --test-concurrency=1 tests/*.ts
pnpm exec tsx --test --test-concurrency=3 $(printf '%s\n' tests/*.ts | sort -r)
node --import tsx --input-type=module -e 'for (const f of process.argv.slice(1)) await import("./" + f)' $(printf '%s\n' tests/*.ts | sort -r)
```

Individual cases passed. The three suite configurations passed 108/108 each without retries. The last explicitly imports in reverse order in one process to expose shared module state. These runs vary scheduling and isolation on one host; they are not a cross-platform or benchmark result.

Review follow-up: allocating directories inside competing exports did not guarantee overlap. Both directories now exist before either export starts, and a scoped filesystem hook holds each first-frame write until both have arrived. The guard is only a hang diagnostic, not the release condition for a passing test. Both exports settle before restoring the hook and removing the directories.

Follow-up verification: `pnpm build` passed; the isolated SDK run passed 13/13. The four focused files passed 51/51 with one and three workers and 51/51 imported in reverse order in one process.
