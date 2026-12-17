# asdtoon 0.3.1

用 TypeScript 编写二维动画，按时间或帧读取姿态、骨骼和挂点。几何图元、手写 SVG 和程序化绘制可以混用。核心求值无需浏览器，运行时没有第三方依赖。

[English](README.md) · [API](docs/API.md) · [架构](docs/architecture.md) · [破坏性变更](docs/migration.md) · [验证结果](docs/verification.md)

## 角色动画技能

合并到默认分支后，在智能体项目中运行（Skills CLI 1.11.0）：

```sh
pnpm dlx skills install dante-teo/asdtoon --skill asdtoon-animator
# 等价命令
pnpm dlx skills add dante-teo/asdtoon --skill asdtoon-animator
```

已使用本地仓库根目录验证技能发现和复制安装，尚未验证 GitHub 安装。在上述任一命令后加 `--project --copy` 即可明确安装到当前项目，不要使用 `--global`。不带包名的 `skills install` 则按锁文件恢复技能。

此命令安装智能体指引，不安装 npm SDK，也无需更改现有项目的 SDK 版本约束。复制已安装技能的 `examples/` 目录，在副本内运行 `pnpm install --frozen-lockfile`、`pnpm build` 和 `node dist/delivery.js`（Node 22.13+、pnpm）。试问：“$asdtoon-animator，让她下命令时更生气，但保持产品讲解不变，并对比画面。”

## 快速开始

在 Node 22+ 的 ESM 项目里执行 `pnpm add asdtoon@0.3.1` 和 `pnpm add -D typescript tsx @types/node`。将下面的代码保存为 probe.mts，运行 `pnpm exec tsx probe.mts`。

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

按 `.nvmrc` 和 `package.json#packageManager` 安装工具，运行 `pnpm install --frozen-lockfile`。`pnpm test` 直接离线测试源码；用 `pnpm test tests/sdk.ts --test-name-pattern="world pins"` 选择用例。PR 和 main 推送还检查格式并运行 `pnpm build`（编译 SDK，严格检查示例和测试）。单独运行 `pnpm preview` 等示例前请先构建。

每日运行 `pnpm test:integration` 和 `pnpm test:e2e "$external_scratch_parent"`（像素、安装和打包验证，需仓库外的临时目录、Ruby 和软件源访问或缓存）；每周运行 `pnpm build && pnpm test:performance`。详见[验证指南](docs/verification.md)。

### 面向智能体的动画技能

技能合入默认分支后，在项目目录运行 `pnpm dlx skills install dante-teo/asdtoon --skill asdtoon-animator`（也可用 `skills add`）。这只安装技能说明，不会安装 npm SDK。可以试试：“$asdtoon-animator 让起跳前的下蹲更深，但不要改变落地姿势或两只手的握点。” 要运行示例，请复制已安装技能的 `examples/` 目录，在副本中使用 Node 22.13+ 和 pnpm，先运行 `pnpm install --frozen-lockfile`，再运行 `pnpm build && node dist/roll.js`。
