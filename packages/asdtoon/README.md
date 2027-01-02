# asdtoon

A TypeScript SDK for frame-addressable 2D animation. Sample joints and numeric channels independently of rendering, or combine geometric primitives, procedural artwork and trusted SVG. ESM, no runtime dependencies.

[简体中文](README.zh-CN.md) · [API](docs/API.md) · [Breaking changes](docs/migration.md) · [Architecture](docs/architecture.md) · [Verification](docs/verification.md)

## Character animation skill

Install the animation lessons in your agent project with `pnpm dlx skills install https://github.com/dante-teo/asdtoon/tree/main/packages/asdtoon --skill asdtoon-animator`. Copy the installed skill’s `examples/` directory, then run `pnpm install --frozen-lockfile` and `pnpm lessons` there to generate the reference sheets.

For hand animation, [compare the two studies](docs/verification.md#review-the-wave-and-cup-studies). In `output/wave.png`, watch the elbow, wrist and palm as the hand waves. In `output/contact.png`, follow both grips as the cup lands and the hands let go.

## Quick start

Use Node 22+ in an ESM project. Install the SDK with `pnpm add asdtoon` and install tools with `pnpm add -D typescript tsx @types/node`. Save as `probe.mts` and run `pnpm exec tsx probe.mts`.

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
- [Pick up a cup with fixed-length arms](docs/attachments.md#pick-up-a-cup-and-put-it-back) · [Pose elbows independently with both hands on a cup](docs/clothing.md#artist-directed-elbows)
- [Mask a palm behind a phone](docs/clothing.md#hide-a-palm-behind-a-moving-phone) · [Review laptop typing and export tap events](docs/verification.md#review-laptop-typing)
- [Draw on a moving page](docs/attachments.md#writing-on-a-moving-page) · [Check grip accuracy and isolate artwork](docs/debug.md#check-a-grip)
- [Facial controls](docs/faces.md) · [Optional contours](docs/contours.md)
- [Debugging](docs/debug.md) · [Public consumer exercise](examples/consumer.ts)

## Development

From `packages/asdtoon`, run `pnpm test` against source. Build with `pnpm build` before running examples such as `pnpm preview`. The [verification guide](docs/verification.md) covers checkout setup, focused checks and package testing.

MIT · See [LICENSE](LICENSE).
