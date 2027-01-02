# ASDTOON 与 ASD2D

[English](README.md) · [动画 SDK 中文指南](packages/asdtoon/README.zh-CN.md) · [工作室指南](packages/asd2d/README.md)

- **ASDTOON** 是独立的 TypeScript 动画 SDK。没有运行时依赖，可以在网页或其他环境里按帧读取角色姿态、骨骼、挂点和 SVG。原有导入路径保持不变。
- **ASD2D** 直接使用工作区内的 ASDTOON，管理角色、动作、场景、镜头、实时预览和原生渲染。支持透明 PNG 序列、ProRes 4444、OpenCut 工程和 ASD3D 背景序列。

在 Apple 芯片的 Mac 上运行 `brew install dante-teo/tap/asd2d`，然后用 `asd2d doctor --json` 检查安装。Homebrew 会安装 Node 和 FFmpeg，工作室自带匹配的 ASDTOON。

从源码开发时，使用仓库根目录指定的 Node 和 pnpm 版本，执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm asd2d preview packages/asd2d/examples/Signal.asd2d --shot welcome --interactive
```

打开终端显示的本地网址，拖动时间轴检查动作。仅预览和渲染可信项目。执行 `pnpm test` 构建并测试两个包，执行 `pnpm asd2d skills` 阅读工作流程。SDK 的文档、示例和测试已移至 `packages/asdtoon`。

## 导出示例

ASD2D 是一个 Node 命令行程序。ASDTOON 按帧生成 SVG，原生 resvg 将其渲染成透明 PNG。浏览器只用于交互预览。安装 FFmpeg 后，可以加上 `--movie mp4` 生成审片视频，或用 `--movie prores` 导出带透明通道的 ProRes 4444。

```sh
project=packages/asd2d/examples/Signal.asd2d
pnpm asd2d review "$project" --shot welcome --frames 1,24,48 --json
pnpm asd2d render "$project" --shot welcome --out output/signal --opencut
```

每次渲染都会新建目录。打开返回结果中 `dir` 指向的目录，OpenCut 3 使用 `edit.sequence.ts`，OpenCut 2 使用 `edit.video.ts`。完整导出时，示例的第 1 帧对应剪辑时间线的第 0 帧。详见[交付指南](packages/asd2d/README.md#delivery)。
