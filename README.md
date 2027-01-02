# ASDTOON + ASD2D

[简体中文](README.zh-CN.md) · [SDK API](packages/asdtoon/docs/API.md) · [Studio guide](packages/asd2d/README.md) · [Signal project](packages/asd2d/examples/Signal.asd2d)

| Package | Use it for |
| --- | --- |
| [asdtoon](packages/asdtoon) | Dependency-free TypeScript animation, custom rigs, character direction, constraints, layers, SVG and numeric sampling. Portable to web and non-browser hosts. |
| [asd2d](packages/asd2d) | Portable productions, reusable cast, shot direction, live playback, native rasterization, incremental delivery and OpenCut/ASD3D handoff. |

## Install ASD2D on Apple silicon

```sh
brew install dante-teo/tap/asd2d
asd2d doctor --json
asd2d init Intro.asd2d
asd2d preview Intro.asd2d --shot hello --interactive
```

Homebrew provides Node and FFmpeg. The studio includes the matching ASDTOON runtime. Use `brew upgrade dante-teo/tap/asd2d` for updates.

## Develop from source

Use the Node and pnpm versions in `.nvmrc` and `package.json`. Run from this directory.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm asd2d doctor --json
pnpm asd2d preview packages/asd2d/examples/Signal.asd2d --shot welcome --interactive
```

Open the printed loopback URL. Press Space to play, use the arrow keys to step through frames, and stop the server with Ctrl+C. For a first edit, change the timing in [greet](packages/asd2d/examples/Signal.asd2d/actions/greet/index.ts) and scrub the result. Only run trusted productions.

## Render the example

ASD2D runs as a Node CLI. ASDTOON samples the scene as SVG, native resvg rasterizes each frame, and optional FFmpeg encodes the PNGs into a movie. Only interactive preview needs a browser.

```sh
project=packages/asd2d/examples/Signal.asd2d
pnpm asd2d review "$project" --shot welcome --frames 1,24,48 --json
pnpm asd2d render "$project" --shot welcome --out output/signal --opencut
```

The second command writes 48 transparent PNGs at 24 fps and an OpenCut edit. Add `--movie mp4` for a review copy or `--movie prores` for a movie with alpha. Use the returned `dir` to find the new take. See [delivery](packages/asd2d/README.md#delivery) for exact frame mapping and ASD3D plates.

## Choose a package

For standalone applications, install only `asdtoon`. Existing SDK imports, including `asdtoon/debug`, `asdtoon/node` and `asdtoon/contours`, are unchanged. SDK docs, changelog, examples, audit, tests and the [animator skill](packages/asdtoon/skills/asdtoon-animator) moved under `packages/asdtoon`. The [studio skill](packages/asd2d/skills/asd2d) is also available through `pnpm asd2d skills`.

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
