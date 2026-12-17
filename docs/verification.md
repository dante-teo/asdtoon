# Verification

## Current checkout

Use Node 26.14.0 (`.nvmrc`) and pnpm 11.28.13 from the repository root. After `pnpm install --frozen-lockfile`, routine tests need no registry, service, browser, rasterizer or build.

```sh
pnpm test tests/sdk.ts
pnpm test docs/m2/samples.test.mjs
pnpm test tests/sdk.ts --test-name-pattern="world pins"
pnpm test
pnpm build
```

PRs and main pushes run Prettier on runner/configuration files, the fast suite once without `dist`, then `pnpm build` (declarations plus strict no-emit example/test checks). Empty suites and unmatched name filters fail. The wrapper uses tsx paths only for tests and their children; examples run separately need a fresh build. Keep deterministic SVG, numeric, mock-boundary and internal integration checks in `tests/*.ts` or `docs/m2/*.test.mjs`. Compare distinct failure modes, not more permutations of equivalent inputs. For reliability run `TEST_CONCURRENCY=1 pnpm test` then `TEST_CONCURRENCY=2 pnpm test` twice (default 2); restart after repairs.

Both scheduled Linux workflows also accept manual dispatch:

- **Daily**: `pnpm test:integration` runs `tests/integration/*.ts` (Resvg native dependency, POSIX signals and loopback). Focus e.g. `pnpm test:integration tests/integration/pixels.ts`. `pnpm test:e2e "$external_scratch_parent"` needs an existing writable directory outside the checkout, POSIX shell utilities, npm, Ruby/YAML and registry access or cached skill dependencies. It packs once (prepack builds), checks three offline consumers and cleanup, generates PNG and M2 evidence in both sheet orders, checks path rejection and runs `sh tests/skill-install.sh "$external_scratch_parent"` for copied and relocated lessons. Only owned temporary children are removed. See [artifact instructions](agents.md) to retain individual outputs.
- **Sunday**: `pnpm build && pnpm test:performance` runs `pnpm bench`, `node docs/m2/performance.mjs` (includes cross-character and GC heap workers) and `pnpm exec tsx docs/m6/measure.mjs`. Run one after building for focused measurements. Do not turn elapsed times into correctness assertions.

Do not overlap builds or packs. Manual main-branch release verification builds first, runs `pnpm test --dist` and `pnpm test:integration --dist` against package exports, generates regression PNGs and checks the single archive handed to trusted publishing. See the [suite report](assessment/test-tiers.md); the [earlier audit](assessment/task-5-verification.md) describes a historical checkout.

## Historical verification of 0.3.0

## Reproduction

Run from the checkout. The verification below used Node 26.14.0 and pnpm 11.28.13. These checks build the current SDK from source.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm regression
pnpm bench
pnpm pack
```

The post-fix run passed 42 tests and all 15 [packed consumer checks](#public-consumer-exercise). The four PNGs in `output/` (`checks`, `repro`, `weighted` and `contours`) matched the pre-fix files byte for byte. `pnpm regression` generates the images. Save a baseline outside `output/` before rerunning it to compare files with `cmp`.

The regression tests in the checkout’s `tests/refinement.ts` cover the inclusive end of temporary pointing, restoration of an earlier reach, and swing across a view change. For 16 held poses with 80 channels each, the first query makes 16 easing calls including preparation. A subsequent query makes one. The benchmark below measures a separate 500-clip workload.

## Optional comparison with 0.2.0

The table records the original comparison. The post-fix run reproduced the checksum and SVG hash below. To repeat the historical comparison, place a separately saved `asdtoon-0.2.0.tgz` at the checkout root and run these commands after building the current version.

```sh
mkdir -p output/baseline03
tar -xzf asdtoon-0.2.0.tgz -C output/baseline03
pnpm exec tsx examples/bench.ts "$PWD/output/baseline03/package/dist/index.js"
pnpm bench
```

[Benchmark source](../examples/bench.ts) uses 120 timestamps at 60 Hz. Values are milliseconds per 120 samples after one warmup pass, median of seven timed passes, normalized for repetitions. Preparation is one first read. RSS is process peak including Node and tsx. Each version runs in its own process.

| Workload                                    |  0.2.0 |  0.3.0 |
| ------------------------------------------- | -----: | -----: |
| Four three-bone rigs in order               |  0.680 |  0.683 |
| Same rigs, stride 47                        |  0.666 |  0.675 |
| Single forward solve                        |  0.091 |  0.108 |
| Forward solve plus one IK goal              |  0.270 |  0.269 |
| Geometry fragments from precomputed states  |  0.963 |  1.037 |
| Full SVG including evaluation               |  2.015 |  2.149 |
| Actor with moving IK goal                   |  0.384 |  0.286 |
| Same actor rendering three swinging markers |  4.597 |  3.670 |
| Prepare 500 held replacements, ms           | 21.108 |  0.303 |
| Sample the 500-clip track                   |  5.585 |  0.071 |
| Peak RSS, KiB                               | 133984 | 127264 |

Both runs produced checksum 112290293.66782817 and SVG SHA-256 `6e2483b97a4316554b803d09c51ae17c03f2b8bd4c32864609a50248f717baed`. The simple geometry and SVG passes measured slightly slower in this run. Tiny timings and RSS are sensitive to runtime and load. The large timeline improvement applies to the indexed case only. The benchmark uses shared primitives, excluding the redesigned clothing adapter, rendering to pixels and contours. It measures neither artistic quality nor typical production cost.

## Geometry

The 0.2.0 two-link reach at (190,181) erased nearly the entire hand under the torso. [Occlusion fixture](../examples/occlusion.ts) uses the same arm lengths, pose, reach and garment. Check output/repro.png and the 16 cells of output/checks.png. Rows cover rest and reach, extension and arm crossings, chest contact and mirroring, then intermediate face contact against a disk. Pixel assertions sample shoulder fill, forearm edge, skin and a wrist marker over trim. The weighted panel and contour grids check deformation and interruption separately. Pixel assertions cover selected locations. They do not prove all possible contours are free of intersections.

## Public consumer exercise

Copy [consumer.ts](../examples/consumer.ts) and the tarball to an empty directory, create a package.json containing `{"private":true,"type":"module"}`, then run the commands below.

```sh
pnpm add ./asdtoon-0.3.0.tgz
pnpm add -D typescript@5.9.3 @types/node@24
pnpm exec tsc --module NodeNext --target ES2022 --strict consumer.ts
node consumer.js
```

The count below is the number of authoring concepts in this exercise, a qualitative review. Each row uses only public exports and no consumer helper library. No internal part names, manual inverse transforms or trigonometry are needed.

| Task               | Consumer code                     | Concepts | Math           | Discovery and control                        |
| ------------------ | --------------------------------- | -------: | -------------- | -------------------------------------------- |
| Empty skeleton     | humanoidRig + createCharacter     |        2 | lengths        | Named proportions, arbitrary bones also work |
| Continuous limb    | spread rig.chains.armL into links |        2 | diameters      | Width array maps to joints                   |
| Join torso         | base with rect and bone           |        2 | local offsets  | Shape can be procedural                      |
| Foreground overlap | branch z                          |        1 | ordering       | Explicit depth, callback for crossings       |
| Garment            | shirt with sleeves                |        2 | link fractions | Length convention needs the guide            |
| Replace            | wear in same slot                 |        1 | none           | Immediate for all samples                    |
| Upright marker     | attach with world                 |        2 | none           | Named anchor completion                      |
| Sway               | gravity orientation               |        1 | none           | Optional damping and stiffness               |
| Custom features    | faceRig on part                   |        2 | offsets        | Independent visibility and artwork           |
| One-axis edit      | override gazeX                    |        2 | seconds        | Other axes remain live                       |
| Restore target     | timed release                     |        1 | seconds        | No target bookkeeping                        |
| Custom action      | actions map and perform           |        2 | none           | Public direction methods, runtime name check |
| Turn               | views and turnTo                  |        2 | offsets        | Literal names inferred                       |
| Explain            | explain key and time              |        1 | none           | Reports each evaluation phase                |
| Replace component  | assign part.art                   |        1 | none           | Mix helpers with raw SVG                     |

The first exercise exposed a need to inspect attachment transforms directly. Resolved matrices are now shared by inspection and rendering. A second check exercises the optional contours export. Custom action names and pose keys remain open strings. A change of clothing over time still needs a view patch or procedural drawing.
