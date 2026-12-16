# asdtoon 0.3.1

A TypeScript SDK for frame-addressable 2D animation. Sample joints and numeric channels independently of rendering, or combine geometric primitives, procedural artwork and trusted SVG. ESM, no runtime dependencies.

[简体中文](README.zh-CN.md) · [API](docs/API.md) · [Breaking changes](docs/migration.md) · [Architecture](docs/architecture.md) · [Verification](docs/verification.md)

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

Run `pnpm install`, then `pnpm test` to compile the SDK, check examples and execute the tests. Run `pnpm regression` for geometric PNG grids, `pnpm preview` for an optional seekable hinge fixture, `pnpm bench` for measurements and `pnpm pack` for a distributable build. Run `pnpm build` after edits before using individual examples.

MIT · See [LICENSE](LICENSE).
