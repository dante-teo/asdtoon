# asdtoon 0.3.1

A TypeScript SDK for frame-addressable 2D animation. Sample joints and numeric channels independently of rendering, or combine geometric primitives, procedural artwork and trusted SVG. ESM, no runtime dependencies.

[简体中文](README.zh-CN.md) · [API](docs/API.md) · [Breaking changes](docs/migration.md) · [Architecture](docs/architecture.md) · [Verification](docs/verification.md)

## Character animation skill

After merge to the default branch, run this in your agent project (Skills CLI 1.11.0):

```sh
pnpm dlx skills install dante-teo/asdtoon --skill asdtoon-animator
# Equivalent
pnpm dlx skills add dante-teo/asdtoon --skill asdtoon-animator
```

Local discovery and copy installation were verified from the repository root, not from GitHub. Append `--project --copy` to either command to force a project-local copy; omit `--global`. With no package argument, `skills install` instead restores a lockfile.

This installs agent instructions, not the npm SDK. Keep your project’s SDK constraint. To try the isolated example, copy the installed `examples/` directory, then run `pnpm install --frozen-lockfile`, `pnpm build` and `node dist/delivery.js` there (Node 22.13+, pnpm). Ask: “$asdtoon-animator, make her command angrier but keep the product explanation unchanged. Compare frames.”

## Quick start

Use Node 22+ in an ESM project. Install the SDK with `pnpm add asdtoon@0.3.1` and install tools with `pnpm add -D typescript tsx @types/node`. Save as `probe.mts` and run `pnpm exec tsx probe.mts`.

```ts
import { createCharacter, createScene, humanoidRig, rect, shirt } from "asdtoon"
import { writeFrame } from "asdtoon/node"

const actor = createCharacter(humanoidRig())
actor.wear(
  shirt({
    torso: rect({ x: -50, y: -98, width: 100, height: 105, rx: 18 }),
    fill: "white",
    skin: "#ccc",
    outline: { color: "#222", width: 3 },
    sleeves: { L: 1.7, R: 1.7 },
  }),
)
actor.at(0).pose({ x: 155, y: 245 }, { duration: 0 })
actor.at(0.1).reach("armL", { x: 190, y: 181 }, { duration: 0.4 })
const scene = createScene({ width: 310, height: 360 }).add(actor)
await writeFrame(scene, "probe.svg", 1)
```

## Guides

New to custom rigs? [Animate a grouped orb without a template](docs/first-orb.md).


- [Rigs and views](docs/characters.md) · [Geometry, clothing and occlusion](docs/clothing.md)
- [Animation and overrides](docs/actions.md) · [Attachments](docs/attachments.md)
- [Facial controls](docs/faces.md) · [Optional contours](docs/contours.md)
- [Debugging](docs/debug.md) · [Coding agents](docs/agents.md) · [Public consumer exercise](examples/consumer.ts)

## Development

Use Node from `.nvmrc` and pnpm from `package.json#packageManager`. Run `pnpm install --frozen-lockfile`, then `pnpm test` to compile the SDK, check examples and execute the tests. Set `TEST_CONCURRENCY=1` for serial execution or `2` (default). Keep timing and heap measurements outside the functional suite; see [runner configuration](docs/assessment/task-1-functional-suite.md) and [testing conventions](docs/agents.md). Run `pnpm regression` for geometric PNG grids, `pnpm preview` for an optional seekable hinge fixture, `pnpm bench` for measurements and `pnpm pack` for a distributable build. Run `pnpm build` after edits before using individual examples.

MIT · See [LICENSE](LICENSE).

### Animation skill for agents

Once the skill reaches the default branch, run `pnpm dlx skills install dante-teo/asdtoon --skill asdtoon-animator` in your project (`skills add` is equivalent). This installs agent instructions, not the npm SDK. Try: “$asdtoon-animator deepen the crouch without changing the landing or either grip.” To run the bundled lessons, copy the installed skill's `examples/` directory and run `pnpm install --frozen-lockfile` there with Node 22.13+ and pnpm, then `pnpm build && node dist/roll.js`.
