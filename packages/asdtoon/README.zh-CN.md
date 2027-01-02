# asdtoon

用 TypeScript 编写二维动画，按时间或帧读取姿态、骨骼和挂点。几何图元、手写 SVG 和程序化绘制可以混用。核心求值无需浏览器，运行时没有第三方依赖。

[English](README.md) · [API](docs/API.md) · [架构](docs/architecture.md) · [破坏性变更](docs/migration.md) · [验证结果](docs/verification.md)

## 角色动画技能

在智能体项目中运行 `pnpm dlx skills install https://github.com/dante-teo/asdtoon/tree/main/packages/asdtoon --skill asdtoon-animator` 安装动画示例。复制已安装技能的 `examples/` 目录，在副本中运行 `pnpm install --frozen-lockfile` 和 `pnpm lessons` 生成对照图。

练习手部动作时，可以[对照两组示例](docs/verification.md#review-the-wave-and-cup-studies)。看 `output/wave.png` 时，留意招手时的肘部位置、手腕摆动和掌心朝向。看 `output/contact.png` 时，跟踪双手的握点，分清杯子落桌和双手松开的时刻。

## 快速开始

在 Node 22+ 的 ESM 项目里执行 `pnpm add asdtoon` 和 `pnpm add -D typescript tsx @types/node`。将下面的代码保存为 `probe.mts`，运行 `pnpm exec tsx probe.mts`。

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
- [保持臂长，拿杯再松手](docs/attachments.md#pick-up-a-cup-and-put-it-back) · [双手握杯，单独调整手肘](docs/clothing.md#artist-directed-elbows)
- [让手机挡住手掌，拇指留在屏幕前](docs/clothing.md#hide-a-palm-behind-a-moving-phone) · [逐帧检查打字动作并导出按键事件](docs/verification.md#review-laptop-typing)
- [在移动的纸面上绘图](docs/attachments.md#writing-on-a-moving-page) · [检查握点误差与单独渲染部件](docs/debug.md#check-a-grip)
- [动作与覆盖](docs/actions.md) · [面部控制](docs/faces.md) · [轮廓插值](docs/contours.md)
- [调试](docs/debug.md) · [独立使用示例](examples/consumer.ts)

## 开发

在 `packages/asdtoon` 下运行 `pnpm test` 直接测试源码。运行 `pnpm preview` 等示例前，先用 `pnpm build` 构建。[验证指南](docs/verification.md)包含仓库环境设置、单项检查和打包测试的步骤。
