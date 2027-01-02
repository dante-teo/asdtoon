# Architecture

The pnpm workspace builds [ASDTOON](../packages/asdtoon/src) before [ASD2D](../packages/asd2d/src). The studio resolves `asdtoon` through `workspace:*`. Packing pins the exact SDK version. Rebuild the SDK after editing it. The standalone animator lessons have their own lockfile and historical SDK pin for reference images.

## Portable SDK

`index.ts` exposes the ESM animation API. `time.ts` schedules numeric tracks, `rig.ts` and `bones.ts` describe joint relationships, and `character.ts` resolves a pose, constraints and overrides. `layers.ts` and the art helpers assemble the drawing. `scene.ts` combines actors, SVG and events. See the [frame evaluation decision](adrs/0001-frame-addressable-evaluation.md).

The public subpaths separate diagnostics (`asdtoon/debug`), compatible shape interpolation (`asdtoon/contours`) and filesystem output (`asdtoon/node`). The portable TypeScript build excludes DOM and Node globals. Bundle tests check for runtime imports. Native rendering belongs to the studio and development fixtures.

Consumers can share a rig and give each instance its own artwork and schedule. Sampling a frame in isolation makes the same authored motion available to playback, SVG export and inspection. Host clocks and file output live outside the evaluator. [Layered playback example](DESIGNS.md#evaluated-playback-on-a-layered-lantern) · [Public consumer](../packages/asdtoon/examples/consumer.ts)

Art stays in the coordinate system of the illustration. Rigid pieces inherit a bone transform. Weighted scene-space vertices already include that transform. Drawing them on a transformed part would move them twice. [Geometry example](../packages/asdtoon/examples/geometry.ts)

Foreground order follows the artist’s intended overlap. Joining branch roots to the torso preserves the outline of a forearm crossing the body. [Occlusion example](../packages/asdtoon/examples/occlusion.ts)

## Studio

1. `cli.ts` parses options. `project.ts` reads manifests and checks the dependency graph without loading project code. Inspect, import and pack use that graph.
2. `runtime.ts` bundles the selected dependencies with esbuild, checks imports against each resource’s declarations and executes trusted modules in the Node process. A scene supplies the base composition. A shot supplies per-frame changes. See the [clock and overlay rules](../README.md#shots).
3. `studio.ts` schedules CPU rendering with bounded concurrency. The runtime passes SVG and declared fonts to resvg. `cache.ts` keys raster data by SVG, font bytes, platform, architecture and renderer version. It checks integrity on read. Recompute events even when reusing pixels.
4. `delivery.ts` verifies sequences, writes OpenCut edits and invokes FFmpeg for movies. `live.ts` serves the browser over loopback with its own memory cache and watches project edits. Both paths share the frame evaluator.
5. `scripts/bundle-skills.mjs` in the studio package builds `dist/guides.json` from the root README, design guide, skill descriptors and generated declarations. `skills.ts` can read and search it independently of the renderer. [Package hooks](../scripts/package-readme.mjs) derive the two distribution READMEs from the same sources.

## Measurements

Run `pnpm --filter asd2d bench` from the workspace root after building. To measure another shot, append its absolute project path and shot ID. The benchmark excludes compilation, disk delivery, movie encoding and browser display. It requests up to 48 half-scale frames twice over localhost.

| Reference run on Apple silicon, Node 26.14, four jobs | Full scale | Half scale | Median cold request | Median cached request |
| --- | ---: | ---: | ---: | ---: |
| Signal, 48 frames at 720×406 | 199 fps | 650 fps | 3.18 ms | 0.28 ms |
| External four-actor cast, 360 frames at 1280×540 | 77.5 fps | 204 fps | 11.29 ms | 0.47 ms |

These are single-run measurements. Compare changes on the same machine with the same shot and settings.

## Historical validation

The [SDK change history through 0.6.0](https://github.com/dante-teo/asdtoon/blob/76e1c71f73ee7460393d8a3676214cb435124d63/packages/asdtoon/CHANGELOG.md) records the migration to the workspace. The [registered context study](../packages/asdtoon/audit/context/protocol.md) compared three instruction sets for one animation edit. All nine submissions scored 12/12. The [scorecard](../packages/asdtoon/audit/context/scorecard.tsv) and [blind packets](../packages/asdtoon/audit/context/evidence.zip) describe that task only. Inventory paths refer to the pre-workspace snapshot.

To reproduce the study separately, use a full Git checkout with dependencies installed, Python 3.12+, Codex CLI and access to the registered models. The workers and judges make paid model calls.

```sh
cd packages/asdtoon
study=$(mktemp -d)
python3 audit/context/study.py prepare "$study"
python3 audit/context/study.py workers "$study"
python3 audit/context/collect.py build "$study"
python3 audit/context/collect.py judge "$study"
python3 audit/context/tabulate.py "$study" "$study/packets" "$study/results"
```
