# Integrated determinism audit — 0.3.2 checkout

Darwin arm64, Apple M1 Max, Node 26.14.0, pnpm 11.28.13, frozen lockfile (TypeScript 5.9.3, tsx 4.23.16). No retries or corrective changes during verification. Each `pnpm test` built dist and ran the second TypeScript project check before functional discovery.

| Consecutive command            | Passed / discovered | Runner s | Wall s including build |
| ------------------------------ | ------------------: | -------: | ---------------------: |
| `TEST_CONCURRENCY=1 pnpm test` |             119/119 |    3.842 |                   7.45 |
| `TEST_CONCURRENCY=2 pnpm test` |             119/119 |    2.409 |                   5.19 |
| `TEST_CONCURRENCY=2 pnpm test` |             119/119 |    2.418 |                   5.35 |

A review rerun in the same 1/2/2 order passed 119/119 three more times (runner: 24.063, 11.137 and 10.140 s). Zero failed, skipped or cancelled. The [historical uncapped timings](task-1-functional-suite.md) are not a pre/post control. For a matched comparison, we extracted `git archive` snapshots of `d0ccb33` (before) and `2c5290d` (after) into separate owned directories on this host. Each received a private copy of the pinned `node_modules`, `pnpm install --offline --frozen-lockfile`, and `pnpm build` outside the timing. A preliminary symlinked installation was unsuitable: historical pnpm setup messages polluted the sheet command's SVG stdout.

From the repository root, set `files=$(git ls-tree --name-only d0ccb33:tests | sed 's|^|tests/|')`. In each snapshot run:

```sh
TSX_DISABLE_CACHE=1 node --import=tsx --test --test-concurrency=2 \
  --test-skip-pattern='^(failed sheet invocation|late one-shot delivery|partial sequence is cleaned)' $files
```

This timing-only selection retains the original 106 cases (including the refactored sequence test); the full acceptance runs above use no filter. With tsx caching disabled and OS caches not flushed, one warmup per snapshot (before/after: 7.491/4.830 s) preceded the measured pair in the same order: **5.645 s before, 4.031 s after**, both 106/106. An independent warmup and measured pair with the same setup gave 6.135/2.353 s (warmup) and 5.997/5.263 s (measured), again 106/106 in each run. No material increase observed; this is not a portable speedup estimate. The full runs add three fixture cases, three runner cases and seven M2 cases. For the same full inventory the serial vs two-worker runner times above show the scheduling tradeoff. Standalone benchmark measurements below are not part of either comparison.

## Reproduce

Use a POSIX shell in the checkout; set `scratch` to an existing empty external consumer scratch directory. Run `pnpm install --frozen-lockfile`, then the three commands above. For the remaining checks:

```sh
(
set -eu
: "${scratch:?external scratch directory required}"
mkdir -p output
d=$(mktemp -d "$PWD/output/audit.XXXXXX")
trap 'rm -rf -- "$d"' EXIT
trap 'exit 1' HUP INT TERM
ASDTOON_OUTPUT_DIR="$d/png" pnpm regression
pnpm pack --pack-destination "$d"
sh docs/check-packed-release.sh "$scratch" "$d/asdtoon-0.3.2.tgz"
node docs/assessment/cross-character.mjs
node docs/m2/baseline.mjs > "$d/baseline.json"
ASDTOON_OUTPUT_DIR="$d/forward" pnpm exec tsx docs/m2/generate.mjs
ASDTOON_OUTPUT_DIR="$d/reverse" pnpm exec tsx docs/m2/generate.mjs --reverse
node --input-type=module -e "process.env.NODE_OPTIONS='--not-a-node-option'; const {benchmark}=await import('./docs/m2/performance.mjs'); console.log(JSON.stringify(await benchmark()))"
NODE_OPTIONS=--expose-gc node --no-expose-gc docs/m2/heap.mjs > "$d/no-gc.json"
node -e 'const r=require(process.argv[1]), a=require("node:assert/strict"); a.equal(r.gcAvailable,false); a.ok(!("baselineBytes" in r || "samples" in r))' "$d/no-gc.json"
node --expose-gc docs/m2/heap.mjs
pnpm bench
pnpm exec tsx docs/m6/measure.mjs > "$d/m6.json"
)
```

The recipe also passed under `dash` during review, including the no-GC field assertions with GC enabled in the inherited options. In a separate cancellation check, sending HUP, INT or TERM to the recipe subshell after writing an evidence file produced exit status 1 and left no audit directory. Regression wrote checks, repro, weighted and contours PNGs. One prepack build and archive served the strict NodeNext consumer (15 public tasks), M1 and M5. Missing-archive diagnostics were expected negative checks, not intermittent failures. The enclosing workspace was unchanged and the external parent empty afterwards.

Six scenes × 61 frames: all **366 state/SVG pairs** matched permuted reads, including endpoint checks. M2 baseline indexed 14,361 sample records with equal permuted values; both evidence orders passed the cell/namespace, annotation, frame-boundary, geometry and diagnostics checks. Sheets intentionally follow the requested order, not identical file bytes. Gaze and prop centers agreed; hand error stayed below one unit at the three contact checkpoints.

The isolated render processes reported medians of 10.59, 9.99 and 9.78 ms per 366 renders (one warmup, five passes each). GC-enabled heap reports measured 1/10/100 actors; the no-GC run omitted byte measurements. `pnpm bench` reproduced checksum 112290293.66782817 and the historical SVG hash in [verification](../verification.md). M6 emitted 2,304 rows with the existing 0.05° accuracy and 0.005° reference-agreement classifications, order independence and bounded step counts intact. No absolute latency, heap ordering or recovery target inferred.

## Skill installation integration on main

The skill installation shell test added on main is a separate, registry-dependent check; it is not part of the TypeScript runner's discovery. Its original fixed checkout output parent retained each installed consumer. Run `sh tests/skill-install.sh "$scratch"` with an existing external scratch directory: it now owns and removes a unique child directory, including on cancellation. The installed example's frozen lockfile and pixel comparisons remain in place. `scripts/check-animator-install.sh` additionally verifies the relocated delivery and retiming lessons; see [its report](../task-6-animator-install.md). A warm package store does not establish cold-registry availability.

On the integrated checkout, the skill installation and relocation checks passed with a warm store; the former left the scratch parent empty and rejected the checkout as scratch. The skill path regression, build and packed-release checks passed. `TEST_CONCURRENCY=2 pnpm test` and, after the isolation repair, `TEST_CONCURRENCY=1 node scripts/test.mjs` each passed 119 cases; the latter used the freshly rebuilt dist. These runs supplement rather than replace the consecutive verification recorded above.

## What changed and what was not established

The original discovery omitted M2 protocol/sample files, file concurrency scaled with host capacity, a launcher test performed full benchmark work, render fixtures consulted system fonts, and evidence/consumer commands shared output locations. These were concrete coverage, cost and isolation problems, not evidence of a reproduced scheduler-dependent geometry defect. Earlier review also exposed offline registry metadata assumptions and a concurrent export fixture that did not guarantee overlap. The [SDK/playback](task-2-sdk-playback-fixtures.md), [worker protocol](task-3-m2-test-isolation.md) and [resource](task-4-verification-resources.md) audits describe the fixes and focused checks. Delayed clock delivery, stale callbacks, overlapping writes, worker readiness/stall and cancellation are now explicitly exercised rather than left to host speed. No remaining unexpected failure observed. One host and two worker limits do not establish behavior on other CPUs, operating systems, memory budgets or runtimes. Headless geometry, SVG and pixel probes do not establish visual playback quality; no publication or CI deployment tested.
