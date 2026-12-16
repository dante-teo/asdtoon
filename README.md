# asdtoon 0.1.1

Direct reusable vector actors from TypeScript. Sample any frame, inspect joints or emit a complete SVG. The ESM runtime has no dependencies. The browser player and MP4 encoder are optional development tools.

[简体中文](README.zh-CN.md) · [API](docs/API.md) · [Architecture](docs/architecture.md) · [Characters](docs/characters.md) · [Actions](docs/actions.md) · [Agent guide](docs/agents.md)

## First frame

Use Node 22+ and pnpm. Install in an ESM project with `pnpm add asdtoon`. Add `pnpm add -D typescript tsx @types/node` if needed. Save as `hello.mts` and run `pnpm exec tsx hello.mts`.

```ts
import { createCharacter, createScene, frames, human } from "asdtoon"
import { writeFrame } from "asdtoon/node"

const scene = createScene({ width: 640, height: 540, fps: 60 })
const jo = createCharacter(human({ shirt: "#39acac" }), scene.fps)
scene.add(jo)
jo.at(0).pose({ x: 320, y: 335 }, { duration: 0 }).idle()
jo.at(0.2).expression("happy").wave("R")
await writeFrame(scene, "hello.svg", frames(55))
console.log(scene.evaluate(frames(55)).actors[0].points.gripR)
```

The default origin is the hip. Angles are clockwise degrees in a y-down drawing. Numbers denote seconds. Use `frames(n)` for zero-based frame indices. To cue a blink on frame 18, write `jo.at(frames(6)).after(frames(12)).blink()`. The delay counts from the preceding start time. For a one-frame pose change, use `{ duration: 0, hold: false }` at an exact frame.

## Run the studio examples

In a fresh checkout run `pnpm install` and `pnpm build`. To test a local build in another project, run `pnpm pack` here and `pnpm add /absolute/path/to/asdtoon-0.1.1.tgz` there. Run `pnpm build` after SDK edits. Examples resolve the compiled public package.

| Command             | Result                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm test`         | Compile, type-check examples and run Node tests                                                   |
| `pnpm examples`     | Seven SVG samples each from eight [studies](examples/studies.ts) in output/studies                |
| `pnpm preview`      | Generate output/preview.html. Open locally, use Space and arrow keys, drag to seek or toggle Loop |
| `pnpm demo --sheet` | Generate output/contact.png and output/poster.svg                                                 |
| `pnpm demo`         | Also encode output/button.mp4 with FFmpeg and libx264 on PATH                                     |
| `pnpm bench`        | Measure random-access evaluation and SVG generation on the short                                  |
| `pnpm pack`         | Rebuild and create the installable archive                                                        |

[The Button](examples/short.ts) is an 18-second silent short. A focused typist, an impulsive visitor and a coffee drinker discover the consequences of pressing a mystery switch. Edit the blocking in `short` or change `designs` for the cast. The player and offline encoder share this scene. Resvg draws the offline frames directly from SVG. FFmpeg only receives RGBA pixels.

## Boundaries

Use trusted SVG and pure functions. The renderer does no sanitization. Keep scene and character fps equal when scheduling in frames. The solver handles two links per goal, accounts for joint limits when choosing a rotation and clamps the final pose. It does no collision detection. Multiple goals are ordered. Hard limits can prevent contact. The bundled gestures expect the human rig's names. Custom rigs can use any names with the timeline and solver. See the [API](docs/API.md) for details.

## License

[MIT](LICENSE) © 2026 Dante Teo
