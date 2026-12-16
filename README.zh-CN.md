# asdtoon 0.1.1

[English](README.md) · [接口](docs/API.md) · [角色](docs/characters.md) · [动作](docs/actions.md) · [架构](docs/architecture.md) · [智能体指南](docs/agents.md)

用 TypeScript 编排二维角色动画。可以直接读取任意帧的骨骼、表情和挂点，也可以输出 SVG。核心库无需浏览器或第三方运行时依赖。

使用 Node 22+ 和 pnpm。在 ESM 项目中运行 `pnpm add asdtoon` 和 `pnpm add -D tsx typescript @types/node`。将以下内容保存为 hello.mts，运行 `pnpm exec tsx hello.mts`。

```ts
import { createScene, createCharacter, human, frames } from "asdtoon"
import { writeFrame } from "asdtoon/node"
const scene = createScene({ width: 640, height: 540, fps: 60 })
const jo = createCharacter(human({ shirt: "#39acac" }), scene.fps)
scene.add(jo)
jo.at(0).pose({ x: 320, y: 335 }, { duration: 0 }).idle()
jo.at(0.2).expression("happy").wave("R")
await writeFrame(scene, "hello.svg", frames(55))
```

默认角色原点在髋部，角度顺时针为正。数字时间以秒为单位，帧编号从零开始。按帧编排时，角色和场景应使用相同帧率。写 `jo.at(frames(6)).after(frames(12)).blink()`，角色就会从第 18 帧开始眨眼。延时从上一个动作的开始时间算起。若姿势只需显示一帧，在指定帧设置 `{ duration: 0, hold: false }`。

手部接触可用 `reach`，恢复手动控制前先 `release`。关节限位或距离过远可能使手无法到达目标。只使用可信 SVG 和可重复求值的函数。

在源码仓库中运行 `pnpm install` 和 `pnpm build`。如需在其他项目测试本地版本，先运行 `pnpm pack`，再到目标项目运行 `pnpm add /绝对路径/asdtoon-0.1.1.tgz`。

- `pnpm test` 编译并测试。`pnpm examples` 输出八组独立示例。
- `pnpm preview` 生成 output/preview.html，打开后用空格播放或暂停，左右键逐帧查看。
- `pnpm demo` 生成 18 秒短片和关键帧拼图，需要带 libx264 的 FFmpeg。只看拼图可用 `pnpm demo --sheet`。
- `pnpm bench` 测量三人场景的求值和 SVG 生成速度，不含编码。

## 许可证

[MIT](LICENSE) © 2026 Dante Teo
