# ASD2D

[English](README.md) · 简体中文 · [日本語](README.ja.md) &nbsp; | &nbsp; [工作室指南](packages/asd2d/README.md) · [示例项目](packages/asd2d/examples)

**ASD2D 是一款用 TypeScript 制作二维动画的工具。** 用 SVG 绘制角色，用代码编排动作和镜头，在浏览器里逐帧预览。完成后，直接从命令行导出视频或透明 PNG 序列。

## Sunstep

[![Sunstep 动画片段，舞者在林荫步道上转身、踢腿](docs/media/sunstep.gif)](docs/media/sunstep.mp4)

**[观看 Sunstep 有声完整版](docs/media/sunstep.mp4)** · 18.3 秒 · 1080 × 1920 · 24 帧/秒 · [打开项目](packages/asd2d/examples/Sunstep.asd2d)

留意舞者转身时肩膀如何先于胯部转动，以及镜头移动时支撑脚如何踩稳地面。[角色](packages/asd2d/examples/Sunstep.asd2d/characters/dancer/index.ts)由 SVG 路径绘制。[舞蹈编排](packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/move.ts)将手动设计的姿势与[关节追踪数据](packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/tracking.ts)结合起来。渲染时无需原始视频，成片的音轨在渲染后加入。

## 制作第一段动画

在搭载 Apple 芯片的 Mac 上，通过 Homebrew 安装 ASD2D。工作室自带动画运行时，Homebrew 会一并安装 Node 和 FFmpeg。

```sh
brew install dante-teo/tap/asd2d
asd2d doctor --json
asd2d init Intro.asd2d
asd2d preview Intro.asd2d --shot hello --interactive
```

打开终端显示的本地网址。按空格键播放，用方向键逐帧查看。编辑 `Intro.asd2d/shots/hello/move.ts` 可以改变小球的运动轨迹。按 Ctrl+C 停止预览。

`.asd2d` 项目是一个可以纳入版本控制的文件夹。角色和动作可以跨镜头复用，每个镜头的节奏和运镜都能单独调整。预览和渲染会执行 TypeScript 代码，请只运行可信项目。

## 离线指南

在任意目录运行 `asd2d skills` 即可查看内置指南，无需创建项目或另行安装技能。从源码构建后，在仓库根目录运行 `pnpm asd2d skills`。

```sh
asd2d skills
asd2d skills scenes shots
asd2d skills animator
asd2d skills --search retargetMotion --json
```

如果 `asd2d doctor --json` 无法加载渲染器，仍可运行 `asd2d skills start` 查看入门指南。如果结果显示 `"ffmpeg":false`，请在导出视频前确认能在同一终端中运行 `ffmpeg -encoders`。

## 从源码运行 Sunstep

使用 [.nvmrc](.nvmrc) 和 [package.json](package.json) 指定的 Node 和 pnpm 版本，在仓库根目录下执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm build
project=packages/asd2d/examples/Sunstep.asd2d
pnpm asd2d preview "$project" --shot freestyle --interactive
```

在第 188 帧暂停，观察踢腿动作。想从更简单的示例入手，可以先修改 [Signal](packages/asd2d/examples/Signal.asd2d) 中的[打招呼动作](packages/asd2d/examples/Signal.asd2d/actions/greet/index.ts)。

### 检查并导出

停止预览后，在同一个终端中继续执行以下命令。

```sh
pnpm asd2d review "$project" --shot freestyle --frames 1,97,188,440 --json
pnpm asd2d render "$project" --shot freestyle --out output/sunstep --movie mp4
```

`review` 检查按正序和倒序生成的指定帧是否一致。`render` 会在 `output/sunstep` 下新建目录，写入 440 张 PNG 和一个无声 MP4。返回结果中的 `dir` 是输出目录。渲染无需浏览器。

要保留透明背景，请使用透明场景并指定 `--movie prores`。添加 `--opencut` 可生成剪辑工程。帧编号、OpenCut 和 ASD3D 背景序列的用法见[交付指南](packages/asd2d/README.md#delivery)。

## 在应用中使用 SDK

ASD2D 使用 [ASDTOON](packages/asdtoon/README.zh-CN.md) 处理骨骼绑定、动画和 SVG 生成。要在自己的应用中嵌入动画，可用 `pnpm add asdtoon` 安装独立的 TypeScript SDK。它没有运行时依赖。

参考[打字示例](packages/asdtoon/docs/verification.md#review-laptop-typing)，逐帧检查笔记本屏幕对双手的遮挡，并将[按键事件导出为 JSON](packages/asd2d/README.md#animation-events)。

[SDK API](packages/asdtoon/docs/API.md) · [工作室技能](packages/asd2d/skills/asd2d) · [动画制作技能](packages/asdtoon/skills/asdtoon-animator)

## 开发与发布

在仓库根目录运行 `pnpm test`，构建两个包并执行类型检查和测试。实时预览和取消操作的测试需要访问本机回环地址。更多命令见[开发与发布流程（英文）](README.md#development-and-delivery)。

MIT · [许可证](LICENSE)
