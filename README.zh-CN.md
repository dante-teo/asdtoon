# asdtoon 0.3.0

用 TypeScript 编写二维动画，按时间或帧读取姿态、骨骼和挂点。几何图元、手写 SVG 和程序化绘制可以混用。核心求值无需浏览器，运行时没有第三方依赖。

[English](README.md) · [API](docs/API.md) · [架构](docs/architecture.md) · [破坏性变更](docs/migration.md) · [验证结果](docs/verification.md)

## 快速开始

在 Node 22+ 的 ESM 项目里执行 `pnpm add /绝对路径/asdtoon-0.3.0.tgz` 和 `pnpm add -D typescript tsx @types/node`。将下面的代码保存为 probe.mts，运行 `pnpm exec tsx probe.mts`。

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

骨架默认不带图案。肩部与躯干共用外轮廓，前臂独立绘制。用 `depth` 指定双臂的前后关系，手部可选连续或前景模式。切换衣物时保留原骨架和动画。

- [骨架与视图](docs/characters.md) · [几何、衣物和遮挡](docs/clothing.md) · [挂件](docs/attachments.md)
- [动作与覆盖](docs/actions.md) · [面部控制](docs/faces.md) · [轮廓插值](docs/contours.md)
- [调试](docs/debug.md) · [智能体指南](docs/agents.md) · [独立使用示例](examples/consumer.ts)

在源码目录运行 `pnpm install` 和 `pnpm test`。用 `pnpm regression` 生成几何测试图，用 `pnpm preview` 检查关节运动，用 `pnpm bench` 测量性能，用 `pnpm pack` 生成本地安装包。
