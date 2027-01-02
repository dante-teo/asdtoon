# ASD2D

English · [简体中文](#简体中文) · [日本語](#日本語) &nbsp; | &nbsp; [Studio guide](#first-production) · [Examples](packages/asd2d/examples)

**ASD2D is a 2D animation studio for TypeScript.** Draw a character in SVG, choreograph a shot in code, and scrub through it in your browser. Render the same shot from the command line as a video or a transparent PNG sequence.

## Sunstep

[![Sunstep animation excerpt showing the dancer turning and kicking on a tree-lined walkway](docs/media/sunstep.gif)](docs/media/sunstep.mp4)

**[Watch Sunstep with sound](docs/media/sunstep.mp4)** · 18.3 seconds · 1080 × 1920 · 24 fps · [Open the project](packages/asd2d/examples/Sunstep.asd2d)

Watch the shoulders turn ahead of the hips and the supporting foot stay planted as the camera moves. The [dancer](packages/asd2d/examples/Sunstep.asd2d/characters/dancer/index.ts) is drawn from SVG paths. The [choreography](packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/move.ts) combines hand-authored poses with [tracked joint directions](packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/tracking.ts). The project renders without source footage. Audio was added after rendering.

## Create your first animation

On a Mac with Apple silicon, install ASD2D with Homebrew. It includes the animation runtime and pulls in Node and FFmpeg. Update with `brew upgrade dante-teo/tap/asd2d`.

```sh
brew install dante-teo/tap/asd2d
asd2d doctor --json
asd2d init Intro.asd2d
asd2d preview Intro.asd2d --shot hello --interactive
```

Open the local URL printed in the terminal. Press Space to play or use the arrow keys to step through the shot. Edit `Intro.asd2d/shots/hello/move.ts` to change the ball’s path. Stop the preview with Ctrl+C.

An `.asd2d` project is a folder you can put in version control. Keep characters and actions reusable across shots, and give each shot its own timing and camera moves. Preview and rendering execute TypeScript, so only run projects you trust.

## Offline guides

Run `asd2d skills` from any directory to browse the built-in guides. No project or separate skill installation is needed. In this checkout, use `pnpm asd2d skills` after building.

```sh
asd2d skills
asd2d skills scenes shots
asd2d skills animator
asd2d skills --search retargetMotion --json
```

Use `asd2d skills helpers` for public signatures. With `--json`, the index lists topics and workflows, a single topic returns a guide, multiple topics return an ordered array, and search returns up to 24 matches.

For setup help, run `asd2d skills start`. It works even if the renderer fails to load.

## Run Sunstep from source

Use the Node and pnpm versions in [.nvmrc](.nvmrc) and [package.json](package.json). Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm build
project=packages/asd2d/examples/Sunstep.asd2d
pnpm asd2d preview "$project" --shot freestyle --interactive
```

Pause at frame 188 to inspect the kick. See the [motion tracks and rig](docs/DESIGNS.md#sunstep-choreography) for editing details. For a smaller first edit, try changing the [greeting](packages/asd2d/examples/Signal.asd2d/actions/greet/index.ts) in [Signal](packages/asd2d/examples/Signal.asd2d).

### Review and export

After stopping the preview, run these commands in the same shell.

```sh
pnpm asd2d review "$project" --shot freestyle --frames 1,97,188,440 --json
pnpm asd2d render "$project" --shot freestyle --out output/sunstep --movie mp4
```

`review` checks that the selected frames render consistently when sampled in either order. `render` writes 440 PNGs and a silent MP4 to a new directory under `output/sunstep`. Look for `dir` in the result. Rendering runs without a browser.

For transparent video, use `--movie prores` with a transparent scene. Add `--opencut` to generate an edit. The [delivery guide](#delivery) covers frame numbering, OpenCut and ASD3D background plates.

<details>
<summary>Mix a soundtrack with FFmpeg</summary>

To add the soundtrack, set `take` to the rendered directory and `reference` to the original clip path. This reads only the audio stream for the mix.

```sh
ffmpeg -i "$take/review.mp4" -i "$reference" -map 0:v:0 -map 1:a:0 -map_metadata -1 -c:v copy -af "atrim=end=18.333333,afade=t=out:st=18.26:d=0.073" -c:a aac -b:a 256k -movflags +faststart "$take/Sunstep.mp4"
```

To reuse the previous Sunstep mix without re-encoding, set `mix` to its MP4 path and run this instead.

```sh
ffmpeg -i "$take/review.mp4" -i "$mix" -map 0:v:0 -map 1:a:0 -map_metadata -1 -c copy -movflags +faststart "$take/Sunstep.mp4"
```

</details>

## Build with the SDK

ASD2D uses [ASDTOON](docs/DESIGNS.md#quick-start) for rigging, animation and SVG generation. If you want to embed animation in your own app, install the standalone TypeScript SDK with `pnpm add asdtoon`. It has no runtime dependencies.

See the [typing walkthrough](docs/DESIGNS.md#review-laptop-typing) to check both hands behind a laptop and [export tap events](#animation-events) as JSON.

[SDK API](docs/DESIGNS.md#public-api) · [Studio skill](packages/asd2d/skills/asd2d) · [Animator skill](packages/asdtoon/skills/asdtoon-animator)

## First production

ASD2D is a Node 22.18+ CLI. In a built workspace, run the examples from the repository root and replace `asd2d` with `pnpm --silent asd2d` to keep machine-readable output clean. In a package with ASD2D installed locally, use `pnpm exec asd2d`. The CLI supplies the runtime. For editor types, keep the production under a package that can resolve `asd2d`.

Continue with the starter project above, or create it once with `asd2d init Intro.asd2d`.

```sh
asd2d inspect Intro.asd2d --ref scene:main --json
asd2d validate Intro.asd2d
asd2d review Intro.asd2d --shot hello --frames 1,12,24,48
asd2d render Intro.asd2d --shot hello --opencut --svg --out output --progress --json
```

Run `asd2d doctor --json` in the same shell you use for rendering. If the runtime or native renderer fails to load, the command exits with status 1 and writes a JSON error to stderr. You can still browse `asd2d skills`. On success, check `ffmpeg` separately before exporting a movie. A value of `false` means `ffmpeg -hide_banner -encoders` failed. The `videoToolbox` field indicates whether that list includes `h264_videotoolbox`.

For Live Preview, run `asd2d preview Intro.asd2d --shot hello --interactive` and open the printed URL. Edit `shots/hello/move.ts` to change the ball’s path. Stop the server with Ctrl+C.

Only execute trusted projects. Inspect and validate read metadata without executing project code. They check IDs, filenames, ranges, dependencies and cycles. They do not type-check TypeScript. Run `pnpm exec tsc -p Intro.asd2d` with TypeScript and ASD2D available to the project. Preview, review, benchmark and render run local code with your permissions. Use pure callbacks and explicit seeds. Keep network access, external files and wall clocks out of sampling.

## Project model

See [Signal](packages/asd2d/examples/Signal.asd2d) for a working cast, prop and gesture. [Sunstep](docs/DESIGNS.md#sunstep-choreography) demonstrates a custom SVG dancer with planted feet, camera movement and spring-driven hair. `project.json` version 1 declares name and defaults for width, height and integer fps. Each resource lives at `<kind>s/<id>/<kind>.json` and has a lowercase ID beginning with a letter. Use lowercase letters, digits, underscores and hyphens. List direct dependencies in `uses` as `kind:id`. The shot's scene is implicit. Declare each cross-resource import in the importing resource’s own `uses`, even when the scene already lists that dependency.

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

If a character imports a prop, put the reference in the **character’s** manifest. For example, [Signal’s pilot](packages/asd2d/examples/Signal.asd2d/characters/pilot/character.json) travels with both its rig and its badge.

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
- The CPU renderer uses resvg through its native asynchronous API, with up to four in-flight frames by default. Adjust `--jobs` for memory pressure. The browser only displays PNGs. Supported features follow resvg. Use paths for lettering or declare local TTF, OTF or TTC assets in uses. System font discovery is disabled for reproducibility. Embed PNG, JPEG and SVG images through `asset("asset:logo")` as an xlink:href data URI.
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

## Development and delivery

Run `pnpm test` for both packages after installing dependencies. See [AGENTS.md](AGENTS.md) for focused tests, acceptance, benchmarks and releases.

[Product](docs/PRODUCT.md) · [Architecture](docs/ARCHITECTURE.md) · [Designs and examples](docs/DESIGNS.md) · [Decisions](docs/adrs) · [MIT license](LICENSE)

## 简体中文

**ASD2D 是一款用 TypeScript 制作二维动画的工具。** 用 SVG 绘制角色，用代码编排动作和镜头，在浏览器里逐帧预览。完成后，直接从命令行导出视频或透明 PNG 序列。

### 制作第一段动画

在搭载 Apple 芯片的 Mac 上，通过 Homebrew 安装 ASD2D。工作室自带动画运行时，Homebrew 会一并安装 Node 和 FFmpeg。

```sh
brew install dante-teo/tap/asd2d
asd2d doctor --json
asd2d init Intro.asd2d
asd2d preview Intro.asd2d --shot hello --interactive
```

打开终端显示的本地网址。按空格键播放，用方向键逐帧查看。编辑 `Intro.asd2d/shots/hello/move.ts` 可以改变小球的运动轨迹。按 Ctrl+C 停止预览。

`.asd2d` 项目是一个可以纳入版本控制的文件夹。角色和动作可以跨镜头复用，每个镜头的节奏和运镜都能单独调整。预览和渲染会执行 TypeScript 代码，请只运行可信项目。

### 离线指南

在任意目录运行 `asd2d skills` 即可查看内置指南，无需创建项目或另行安装技能。从源码构建后，在仓库根目录运行 `pnpm asd2d skills`。

```sh
asd2d skills
asd2d skills scenes shots
asd2d skills animator
asd2d skills --search retargetMotion --json
```

如果 `asd2d doctor --json` 无法加载渲染器，仍可运行 `asd2d skills start` 查看入门指南。如果结果显示 `"ffmpeg":false`，请在导出视频前确认能在同一终端中运行 `ffmpeg -encoders`。

### 从源码运行 Sunstep

使用 [.nvmrc](.nvmrc) 和 [package.json](package.json) 指定的 Node 和 pnpm 版本，在仓库根目录下执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm build
project=packages/asd2d/examples/Sunstep.asd2d
pnpm asd2d preview "$project" --shot freestyle --interactive
```

在第 188 帧暂停，观察踢腿动作。想从更简单的示例入手，可以先修改 [Signal](packages/asd2d/examples/Signal.asd2d) 中的[打招呼动作](packages/asd2d/examples/Signal.asd2d/actions/greet/index.ts)。

#### 检查并导出

停止预览后，在同一个终端中继续执行以下命令。

```sh
pnpm asd2d review "$project" --shot freestyle --frames 1,97,188,440 --json
pnpm asd2d render "$project" --shot freestyle --out output/sunstep --movie mp4
```

`review` 检查按正序和倒序生成的指定帧是否一致。`render` 会在 `output/sunstep` 下新建目录，写入 440 张 PNG 和一个无声 MP4。返回结果中的 `dir` 是输出目录。渲染无需浏览器。

要保留透明背景，请使用透明场景并指定 `--movie prores`。添加 `--opencut` 可生成剪辑工程。帧编号、OpenCut 和 ASD3D 背景序列的用法见[交付指南](#delivery)。

### 在应用中使用 SDK

ASD2D 使用 [ASDTOON](docs/DESIGNS.md#quick-start) 处理骨骼绑定、动画和 SVG 生成。要在自己的应用中嵌入动画，可用 `pnpm add asdtoon` 安装独立的 TypeScript SDK。它没有运行时依赖。

参考[打字示例](docs/DESIGNS.md#review-laptop-typing)，逐帧检查笔记本屏幕对双手的遮挡，并将[按键事件导出为 JSON](#animation-events)。

[SDK API](docs/DESIGNS.md#public-api) · [工作室技能](packages/asd2d/skills/asd2d) · [动画制作技能](packages/asdtoon/skills/asdtoon-animator)

### 角色动画技能

在智能体项目中运行 `pnpm dlx skills install https://github.com/dante-teo/asdtoon/tree/main/packages/asdtoon --skill asdtoon-animator` 安装动画示例。复制已安装技能的 `examples/` 目录，在副本中运行 `pnpm install --frozen-lockfile` 和 `pnpm lessons` 生成对照图。

练习手部动作时，可以[对照两组示例](docs/DESIGNS.md#review-the-wave-and-cup-studies)。看 `output/wave.png` 时，留意招手时的肘部位置、手腕摆动和掌心朝向。看 `output/contact.png` 时，跟踪双手的握点，分清杯子落桌和双手松开的时刻。

### 快速开始

在 Node 22+ 的 ESM 项目里执行 `pnpm add asdtoon` 和 `pnpm add -D typescript tsx @types/node`。将下面的代码保存为 `probe.mts`，运行 `pnpm exec tsx probe.mts`。

[查看示例代码](docs/DESIGNS.md#quick-start)。

骨架默认不带图案。肩部与躯干共用外轮廓，前臂独立绘制。用 `depth` 指定双臂的前后关系，手部可选连续或前景模式。切换衣物时保留原骨架和动画。

- [骨架与视图](docs/DESIGNS.md#rigs-and-instances) · [几何、衣物和遮挡](docs/DESIGNS.md#connected-geometry-and-clothing) · [挂件](docs/DESIGNS.md#attachments)
- [保持臂长，拿杯再松手](docs/DESIGNS.md#pick-up-a-cup-and-put-it-back) · [双手握杯，单独调整手肘](docs/DESIGNS.md#artist-directed-elbows)
- [让手机挡住手掌，拇指留在屏幕前](docs/DESIGNS.md#hide-a-palm-behind-a-moving-phone) · [逐帧检查打字动作并导出按键事件](docs/DESIGNS.md#review-laptop-typing)
- [在移动的纸面上绘图](docs/DESIGNS.md#writing-on-a-moving-page) · [检查握点误差与单独渲染部件](docs/DESIGNS.md#check-a-grip)
- [动作与覆盖](docs/DESIGNS.md#authoring-an-action) · [面部控制](docs/DESIGNS.md#mapping-controls-to-artwork) · [轮廓插值](docs/DESIGNS.md#compatible-contour-interpolation)
- [调试](docs/DESIGNS.md#inspecting-samples) · [独立使用示例](packages/asdtoon/examples/consumer.ts)

## 日本語

**ASD2D は TypeScript で 2D アニメーションを制作するためのツールです。** SVG でキャラクターを描き、コードで動きやカメラワークを組み立て、ブラウザーで 1 フレームずつ確認できます。完成したショットは、コマンドラインから動画や透過 PNG 連番として書き出せます。

### 初めてのアニメーションを作る

Apple シリコン搭載の Mac では、Homebrew で ASD2D をインストールできます。アニメーションの実行環境は ASD2D に含まれ、Node と FFmpeg は Homebrew が一緒にインストールします。

```sh
brew install dante-teo/tap/asd2d
asd2d doctor --json
asd2d init Intro.asd2d
asd2d preview Intro.asd2d --shot hello --interactive
```

ターミナルに表示されたローカル URL を開きます。スペースキーで再生し、矢印キーで 1 フレームずつ移動できます。`Intro.asd2d/shots/hello/move.ts` を編集して、ボールの軌道を変えてみてください。プレビューを終了するには Ctrl+C を押します。

`.asd2d` プロジェクトはバージョン管理できるフォルダーです。キャラクターやアクションは複数のショットで共有でき、タイミングやカメラワークはショットごとに調整できます。プレビューとレンダリングでは TypeScript コードが実行されるため、信頼できるプロジェクトだけを実行してください。

### オフラインガイド

どのディレクトリでも `asd2d skills` で内蔵ガイドを読めます。プロジェクトの作成やスキルの追加インストールは不要です。ソースからビルドした場合は、リポジトリのルートで `pnpm asd2d skills` を実行します。

```sh
asd2d skills
asd2d skills scenes shots
asd2d skills animator
asd2d skills --search retargetMotion --json
```

`asd2d doctor --json` でレンダラーの読み込みに失敗しても、`asd2d skills start` でセットアップ手順を確認できます。`"ffmpeg":false` と表示された場合は、動画を書き出す前に同じターミナルで `ffmpeg -encoders` を実行できるか確認してください。

### ソースから Sunstep を動かす

[.nvmrc](.nvmrc) と [package.json](package.json) で指定されたバージョンの Node と pnpm を使い、リポジトリのルートで次のコマンドを実行します。

```sh
pnpm install --frozen-lockfile
pnpm build
project=packages/asd2d/examples/Sunstep.asd2d
pnpm asd2d preview "$project" --shot freestyle --interactive
```

188 フレーム目で一時停止すると、キックの姿勢を確認できます。もっと小さな例から始めるなら、[Signal](packages/asd2d/examples/Signal.asd2d) の[あいさつの動き](packages/asd2d/examples/Signal.asd2d/actions/greet/index.ts)を変えてみてください。

#### 動きを確認して書き出す

プレビューを終了したら、同じターミナルで次のコマンドを実行します。

```sh
pnpm asd2d review "$project" --shot freestyle --frames 1,97,188,440 --json
pnpm asd2d render "$project" --shot freestyle --out output/sunstep --movie mp4
```

`review` は指定したフレームを順方向と逆方向に生成し、結果が一致するかを確認します。`render` は `output/sunstep` の下に新しいフォルダーを作り、440 枚の PNG と音声なしの MP4 を書き出します。出力先は実行結果の `dir` で確認できます。レンダリングにブラウザーは不要です。

透過動画を書き出すには、背景が透明なシーンで `--movie prores` を指定します。`--opencut` を追加すると編集用のプロジェクトも生成できます。フレーム番号の対応、OpenCut との連携、ASD3D の背景連番については[書き出しガイド](#delivery)をご覧ください。

### アプリに SDK を組み込む

ASD2D はリギング、アニメーション、SVG の生成に [ASDTOON](packages/asdtoon) を使っています。自分のアプリにアニメーションを組み込む場合は、`pnpm add asdtoon` で単体の TypeScript SDK をインストールできます。実行時に必要な依存パッケージはありません。

[タイピングの例](docs/DESIGNS.md#review-laptop-typing)では、ノートパソコンの画面に両手が隠れる様子をコマ送りで確認できます。[キーを押したタイミングを JSON に書き出す方法](#animation-events)も紹介しています。

[SDK API](docs/DESIGNS.md#public-api) · [スタジオ用スキル](packages/asd2d/skills/asd2d) · [アニメーション制作用スキル](packages/asdtoon/skills/asdtoon-animator)
