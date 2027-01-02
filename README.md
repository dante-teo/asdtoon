# ASD2D

English · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) &nbsp; | &nbsp; [Studio guide](packages/asd2d/README.md) · [Examples](packages/asd2d/examples)

**ASD2D is a 2D animation studio for TypeScript.** Draw a character in SVG, choreograph a shot in code, and scrub through it in your browser. Render the same shot from the command line as a video or a transparent PNG sequence.

## Sunstep

[![Sunstep animation excerpt showing the dancer turning and kicking on a tree-lined walkway](docs/media/sunstep.gif)](docs/media/sunstep.mp4)

**[Watch Sunstep with sound](docs/media/sunstep.mp4)** · 18.3 seconds · 1080 × 1920 · 24 fps · [Open the project](packages/asd2d/examples/Sunstep.asd2d)

Watch the shoulders turn ahead of the hips and the supporting foot stay planted as the camera moves. The [dancer](packages/asd2d/examples/Sunstep.asd2d/characters/dancer/index.ts) is drawn from SVG paths. The [choreography](packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/move.ts) combines hand-authored poses with [tracked joint directions](packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/tracking.ts). The project renders without source footage. Audio was added after rendering.

## Create your first animation

On a Mac with Apple silicon, install ASD2D with Homebrew. It includes the animation runtime and pulls in Node and FFmpeg.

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

If `asd2d doctor --json` fails to load the renderer, you can still read `asd2d skills start` for setup help. If it reports `"ffmpeg":false`, check that `ffmpeg -encoders` runs in the same terminal before exporting a movie.

## Run Sunstep from source

Use the Node and pnpm versions in [.nvmrc](.nvmrc) and [package.json](package.json). Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm build
project=packages/asd2d/examples/Sunstep.asd2d
pnpm asd2d preview "$project" --shot freestyle --interactive
```

Pause at frame 188 to inspect the kick. For a smaller first edit, try changing the [greeting](packages/asd2d/examples/Signal.asd2d/actions/greet/index.ts) in [Signal](packages/asd2d/examples/Signal.asd2d).

### Review and export

After stopping the preview, run these commands in the same shell.

```sh
pnpm asd2d review "$project" --shot freestyle --frames 1,97,188,440 --json
pnpm asd2d render "$project" --shot freestyle --out output/sunstep --movie mp4
```

`review` checks that the selected frames render consistently when sampled in either order. `render` writes 440 PNGs and a silent MP4 to a new directory under `output/sunstep`. Look for `dir` in the result. Rendering runs without a browser.

For transparent video, use `--movie prores` with a transparent scene. Add `--opencut` to generate an edit. The [delivery guide](packages/asd2d/README.md#delivery) covers frame numbering, OpenCut and ASD3D background plates.

## Build with the SDK

ASD2D uses [ASDTOON](packages/asdtoon) for rigging, animation and SVG generation. If you want to embed animation in your own app, install the standalone TypeScript SDK with `pnpm add asdtoon`. It has no runtime dependencies.

See the [typing walkthrough](packages/asdtoon/docs/verification.md#review-laptop-typing) to check both hands behind a laptop and [export tap events](packages/asd2d/README.md#animation-events) as JSON.

[SDK API](packages/asdtoon/docs/API.md) · [Studio skill](packages/asd2d/skills/asd2d) · [Animator skill](packages/asdtoon/skills/asdtoon-animator)

## Development and delivery

Run checks from the workspace root. Live Preview and cancellation tests need loopback access.

| Goal | Command |
| --- | --- |
| Build, type-check and test both packages | `pnpm test` |
| Check the built SDK and its integration tests | `pnpm --filter asdtoon test --dist && pnpm test:integration --dist` |
| Check comments across workflows, scripts, packages and documentation | `node packages/asdtoon/scripts/check-comments.mjs` |
| Verify SDK packaging, rendered examples and installed animator lessons | `pnpm test:e2e /tmp` |
| Run SDK performance checks and studio benchmarks after building | `pnpm test:performance` |

Use a writable scratch directory outside the checkout in place of `/tmp` if needed. The end-to-end checks need registry access or cached dependencies.

See [SDK verification](packages/asdtoon/docs/verification.md) for focused checks.

### Package and release

- `pnpm pack:all && pnpm test:archives output/archives` checks the SDK in isolation, verifies the packed studio dependency and runs a clean studio consumer against both local archives.
- ASD2D links ASDTOON via `workspace:*`. Rebuild after changing SDK source. pnpm replaces this reference with an exact version at pack time. The standalone lessons keep their historical SDK pin for reference images.
- Dispatch **Release** on main with one new version for both packages. CI applies it in the release checkout, runs tests and regression checks, packs once, verifies the archives and builds and tests the macOS arm64 bundle, publishes ASDTOON through npm trusted publishing, and attaches ASD2D and SHA256SUMS to the GitHub release. Dispatch **Promote asd2d** in `dante-teo/homebrew-tap` with the same version and verify with `brew test dante-teo/tap/asd2d`. Repository development versions remain unchanged.

MIT · [License](LICENSE)
