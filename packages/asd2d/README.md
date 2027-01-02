# ASD2D

A TypeScript studio for frame-addressable ASDTOON animation. Each production is a portable `.asd2d` directory. Its resource graph and shot clock follow ASD3D. ASDTOON owns rigging, poses, actions, art, scene evaluation and SVG. ASD2D compiles project modules, samples the SDK and delivers pixels.

## Install on Apple silicon

Run `brew install dante-teo/tap/asd2d`. Homebrew supplies Node and FFmpeg. The studio bundles its SDK and native renderer. Run `brew upgrade dante-teo/tap/asd2d` for updates.

## Offline guides

Run `asd2d skills` from any directory to list the bundled guides. Read multiple topics in order with `asd2d skills scenes shots`. Search with `asd2d skills --search "grip socket"` or query `asd2d skills api --json`. The studio and animator guides are available as `asd2d skills asd2d asdtoon-animator`. No project, network connection or skill installation is needed. Use `asd2d skills helpers` for the public signatures. With `--json`, the index returns topics and workflows, one topic returns a guide, multiple topics return an ordered array, and a search returns the query and up to 24 matches.

## First production

ASD2D is a Node 22.18+ CLI. In a built workspace, run the examples from the repository root and replace `asd2d` with `pnpm --silent asd2d` to keep machine-readable output clean. In a package with ASD2D installed locally, use `pnpm exec asd2d`. The CLI supplies the runtime. For editor types, keep the production under a package that can resolve `asd2d`.

```sh
asd2d doctor --json
asd2d init Intro.asd2d
asd2d inspect Intro.asd2d --ref scene:main --json
asd2d validate Intro.asd2d
asd2d review Intro.asd2d --shot hello --frames 1,12,24,48
asd2d render Intro.asd2d --shot hello --opencut --svg --out output --progress --json
```

Run `asd2d doctor --json` in the same shell you use for rendering. If the runtime or native renderer fails to load, the command exits with status 1 and writes a JSON error to stderr. You can still browse `asd2d skills`. On success, check `ffmpeg` separately before exporting a movie. A value of `false` means `ffmpeg -hide_banner -encoders` failed. The `videoToolbox` field indicates whether that list includes `h264_videotoolbox`.

For Live Preview, run `asd2d preview Intro.asd2d --shot hello --interactive` and open the printed URL. Edit `shots/hello/move.ts` to change the ball’s path. Stop the server with Ctrl+C.

Only execute trusted projects. Inspect and validate read metadata without executing project code. They check IDs, filenames, ranges, dependencies and cycles. They do not type-check TypeScript. Run `pnpm exec tsc -p Intro.asd2d` with TypeScript and ASD2D available to the project. Preview, review, benchmark and render run local code with your permissions. Use pure callbacks and explicit seeds. Keep network access, external files and wall clocks out of sampling.

## Project model

See [Signal](examples/Signal.asd2d) for a working cast, prop and gesture. [Sunstep](examples/Sunstep.asd2d/README.md) demonstrates a custom SVG dancer with planted feet, camera movement and spring-driven hair. `project.json` version 1 declares name and defaults for width, height and integer fps. Each resource lives at `<kind>s/<id>/<kind>.json` and has a lowercase ID beginning with a letter. Use lowercase letters, digits, underscores and hyphens. List direct dependencies in `uses` as `kind:id`. The shot's scene is implicit. Declare each cross-resource import in the importing resource’s own `uses`, even when the scene already lists that dependency.

| Resource | Manifest field | Default export |
| --- | --- | --- |
| rig, character, expression, action, prop, script | source | Reusable TypeScript value or factory |
| asset | source | Local image or font file |
| scene | script | Named map, ASDTOON Scene or setup function returning either |
| shot | scene, type, optional script, params | Per-frame map of replacements and additions |

### Reuse the Signal pilot

From the repository root, add a second scene and shot to the starter project. Importing the pilot also brings in its rig and badge. The original `hello` shot keeps its own scene.

```sh
asd2d import Intro.asd2d --source packages/asd2d/examples/Signal.asd2d --ref character:pilot
asd2d add Intro.asd2d scene portrait --uses character:pilot
asd2d add Intro.asd2d shot close --scene portrait
asd2d inspect Intro.asd2d --ref prop:badge --json
```

For a new cast library, use `asd2d init Cast.asd2d --empty`. To copy an image into it, run `asd2d add Cast.asd2d asset logo --source logo.png` with an existing file.

Import copies the declared dependency tree. An existing resource must match the entire incoming file set and contents. Both import and pack reject symbolic links. Keep shared helpers inside their resource directories and list them in uses. Pack copies the project without Git metadata, installed modules or external links. Keep private and generated files outside. Use `inspect --ref` to see transitive consumers before changing a shared performance.

### Fix a missing dependency

If a character imports a prop, put the reference in the **character’s** manifest. For example, [Signal’s pilot](examples/Signal.asd2d/characters/pilot/character.json) travels with both its rig and its badge.

```json
{"id":"pilot","source":"index.ts","uses":["rig:scout","prop:badge"]}
```

`validate` checks declared references. When a trusted shot compiles, ASD2D also checks runtime imports, including those made through helper files. If the diagnostic says `Add prop:badge to uses for character:pilot`, adding it only to the scene leaves the character incomplete when copied. Update the character, then rerun the preview. Keep dependencies accessed by `use()` and `asset()` in the manifest too. Those string lookups are resolved at runtime.

## Directing a shot

### Scenes

Set up the imported pilot once in `Intro.asd2d/scenes/portrait/setup.ts`. The scene declares the pilot in `uses` and receives its dependencies through the pilot’s manifest. Schedule cues in seconds.

```ts
import { scene } from "../../asd2d.ts"
import type pilot from "../../characters/pilot/index.ts"
export default scene(({ use, params }) => {
  const lead = use<typeof pilot>("character:pilot")(use("rig:scout"), use("prop:badge"))
  lead.at(0.2).blink().after(0.1).wave("R")
  if (params.cheer) lead.at(0.8).expression("happy")
  return { lead }
})
```

### Shots

For a two-second take at 24 fps, save this as `shots/close/shot.json`.

```json
{"id":"close","scene":"scene:portrait","type":"video","start":21,"end":68,"script":"move.ts","params":{"cheer":true}}
```

Both endpoints count. The shot contains 48 frames. Elapsed time uses `(frame - start) / fps` and normalized progress uses `(frame - start) / (end - start)`. A still uses type `still` and frame 1. A still or one-frame video has `seconds = t = 0`.

| Shot frame | SDK frame | Seconds | t | PNG |
| --- | ---: | ---: | ---: | --- |
| 21 | 0 | 0 | 0 | `0000021.png` |
| 45 | 24 | 1 | 24/47 | `0000045.png` |
| 68 | 47 | 47/24 | 1 | `0000068.png` |

Add this overlay in `shots/close/move.ts`. Rendering only frame 45 preserves the same pose and light position as rendering the complete shot.

```ts
import { shot, smooth } from "../../asd2d.ts"
export default shot(({ t }) => ({
  light: `<circle cx="${70 + smooth(t) * 180}" cy="50" r="9" fill="gold"/>`,
}))
```

Check the new shot before handing it off. Choose a fresh destination for the copy.

```sh
asd2d validate Intro.asd2d
asd2d review Intro.asd2d --shot close --frames 21,45,68 --json
asd2d preview Intro.asd2d --shot close --frame 45 --scale 100
asd2d pack Intro.asd2d --out Handoff.asd2d
```

Map values are characters, trusted SVG strings or SDK scene art callbacks. Returning the same key replaces that item in place. New keys append above the set. Return an empty string to hide an item. With an existing SDK Scene, changes are overlays. Its width, height and fps must match the project. Setup and shot contexts expose id, dimensions, fps, start, end, params, `use<T>(ref)` and `asset(ref)`. Shot adds frame, seconds, normalized t and the mark callback. Keep mutable actor creation in factories. For a direct SDK host use `import { loadProject, prepare, render } from "asd2d/studio"` and `(await prepare(loadProject(path), id)).sample(frame)` for SVG.

#### Prop contact and visibility

Run `asd2d skills clothing` for a phone grip that hides the palm while keeping the thumb visible. To check a reach in a returned SDK Scene, call `scene.auditContacts({ start: 0, end: 47, maxGap: 1 })` after scheduling the character’s actions. The scan covers full-weight reaches on characters in that scene. It skips fades and any actors added later by the shot callback. Check the rendered frames separately for mask placement.

Each reported frame is local to the scene. For `close`, a miss at local frame 24 corresponds to shot frame 45. Run `asd2d preview Intro.asd2d --shot close --frames 44:46 --scale 100` to inspect the surrounding poses.

#### Mark a shot event

For a cue shared across shots, call `scene.mark("finger-contact", frames(24))` on the SDK Scene returned by setup. For a cue specific to `close`, use the shot callback below instead. Both approaches place the event on shot frame 45. Using both records it twice.

```ts
import { shot } from "../../asd2d.ts"
export default shot(({ frame, mark }) => {
  if (frame === 45) mark("finger-contact")
  return {}
})
```

For a single frame, `(await prepare(loadProject(path), id)).sampleFrame(45)` returns `{ svg, events }`. The `events` array contains scene names first, then names emitted by the shot callback, in call order. Use `asd2d skills delivery` for the exported JSON format.

## Preview and rendering

### Review

- Live Preview binds to loopback. Space plays or pauses, arrow keys step, and dragging seeks. A file change recompiles the project and clears the 48-frame memory cache. Errors appear in the viewer. Playback skips late display frames to follow the shot clock. Offline renders sample every requested frame.
- `preview` defaults to first, middle and last at 50%. Select `--frames 1,4:10,24`, `--frame 7` or `--scale 100`. `review` compares two independent native renders in opposite order, returning exit 2 if the PNG bytes, event names or event order differ on any selected frame. `benchmark` disables disk caching and publishing. The report separates setup time from frame processing. Each frame reports sampling, rasterization or cache loading, and writes. Rasterization includes PNG encoding.

### Render

- `render` defaults to a full numbered PNG sequence for every shot. Limit with `--shot`. `verify PATH/manifest.json` checks contiguous frame numbering, PNG headers and SHA-256. Sparse selections have kind `samples` and cannot be verified as a sequence.
- The CPU renderer uses resvg through its native asynchronous API, with up to four in-flight frames by default. Adjust `--jobs` for memory pressure. The browser only displays PNGs. This retains the same SVG path used by SDK pixel tests and Office Tour. Supported features follow resvg. Use paths for lettering or declare local TTF, OTF or TTC assets in uses. System font discovery is disabled for reproducibility. Embed PNG, JPEG and SVG images through `asset("asset:logo")` as an xlink:href data URI.
- Each run evaluates the shot and reuses raster results by SVG content, embedded images, declared fonts and renderer settings. This catches changed pixels even in helpers and preserves identical frames across shots. Use `--fresh` to bypass reads. Cache records live beside the project in `NAME.asd2d.cache`. `prune PROJECT` previews removal of entries unreferenced by the last complete render of each current shot. `--all` includes those entries. Add `--apply` while idle to delete. Deliveries are independent and never pruned.

## Delivery

Each render creates a new take under `--out` or beside the project in `NAME.renders`. Read `dir` and `manifest` from the result to select that take. For automation, use a single shot and capture stdout separately from progress. This example works with the starter project above.

```sh
asd2d render Intro.asd2d --shot hello --opencut --progress --json > take.json 2> progress.jsonl
take=$(node -p "require('./take.json').dir")
asd2d verify "$take/manifest.json"
```

With `--json`, one shot returns an object and multiple shots return an array. Match progress events by `shot` and `frame`, since concurrent jobs can finish out of order. Check `performance.reused` for the number of cache hits. The manifest verifies the PNG sequence. Use `review` to check repeatability and inspect the actual frames for artistic mistakes.

PNG is the lossless transparent master. FFmpeg is optional. Use `--movie prores` for ProRes 4444 with alpha or `--movie mp4` for an opaque black-backed review. MP4 tries hardware H.264 on macOS and falls back to libx264. Odd dimensions are padded to even for MP4. Check the reported codec.

### Animation events

When the selected frames contain markers, `render` writes `events.json` beside `manifest.json`. The [shot example](#mark-a-shot-event) produces this file when the selection includes frame 45.

```json
{"fps":24,"events":[{"name":"finger-contact","frame":45}]}
```

Events are sorted by shot frame. A sparse export such as `--frames 21,45,68` keeps label 45 even though it is the second exported image. If the selection has no markers, the take has no event file and the `--json` render result contains `"events":[]`.

Changing a marker can reuse cached PNGs. The renderer collects events on every run. Use `review` to check repeatability of both pixels and events. The `verify` command checks the PNG sequence only.

### ASD3D plates

Render an 8-bit PNG sequence covering the whole shot with matching dimensions, fps and frame labels. From the workspace root, this example pairs the Signal animation with the Eclipse orbit from a local ASD3D checkout.

```sh
asd3d render ~/Projects/asd3d/examples/Eclipse.asd3d --shot orbit --engine lumi --scale 50 --sequence --out plates --json > orbit.json
plate=$(node -p "require('./orbit.json')[0].manifest")
pnpm --silent asd2d render packages/asd2d/examples/Signal.asd2d --shot welcome --plate "$plate" --out composite --json > composite.json
asd3d verify "$(node -p "require('./composite.json').manifest")"
```

Each plate frame is hash-checked and placed underneath the drawing. Keep the 2D background transparent. Compositing uses flat RGBA layers without depth reconstruction or 16-bit color conversion.

### OpenCut

Run `opencut --version` and select the matching entry point in the take created with `--opencut`. Keep the PNGs and catalog with the edit.

| CLI | Validate the exported take |
| --- | --- |
| OpenCut 3 | `opencut validate "$take/edit.sequence.ts" --json` |
| OpenCut 2 | `opencut validate "$take/edit.video.ts" --json` |

OpenCut starts at frame zero and places each exported PNG in a one-frame clip in request order. In the full `hello` export, `opencut preview frame "$take/edit.sequence.ts" --frame 23 --output check.png` displays shot frame 24. For `close`, exporting only `--frames 21,45,68` yields three consecutive clips at timeline frames 0, 1 and 2. To preserve the intervening time, export `--frames 21:68`. Movies require consecutive frames.

For a layered edit, place the generated track above the underlying video. For long opaque takes, importing the movie keeps the catalog smaller.

## Measurements

Run `pnpm --filter asd2d bench` from the workspace root after building. To measure another shot, append its absolute project path and shot ID. The benchmark excludes compilation, disk delivery, movie encoding and browser display. It requests up to 48 half-scale frames twice over localhost.

| Reference run on Apple silicon, Node 26.14, four jobs | Full scale | Half scale | Median cold request | Median cached request |
| --- | ---: | ---: | ---: | ---: |
| Signal, 48 frames at 720×406 | 199 fps | 650 fps | 3.18 ms | 0.28 ms |
| External four-actor cast, 360 frames at 1280×540 | 77.5 fps | 204 fps | 11.29 ms | 0.47 ms |

These are single-run measurements. Compare changes on the same machine with the same shot and settings.
