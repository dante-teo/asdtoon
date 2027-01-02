# ASD2D

[English](README.md) · [简体中文](README.zh-CN.md) · 日本語 &nbsp; | &nbsp; [スタジオガイド](packages/asd2d/README.md) · [サンプル一覧](packages/asd2d/examples)

**ASD2D は TypeScript で 2D アニメーションを制作するためのツールです。** SVG でキャラクターを描き、コードで動きやカメラワークを組み立て、ブラウザーで 1 フレームずつ確認できます。完成したショットは、コマンドラインから動画や透過 PNG 連番として書き出せます。

## Sunstep

[![並木道でダンサーがターンしてキックする Sunstep の一場面](docs/media/sunstep.gif)](docs/media/sunstep.mp4)

**[Sunstep の全編を音声付きで見る](docs/media/sunstep.mp4)** · 18.3 秒 · 1080 × 1920 · 24 fps · [プロジェクトを開く](packages/asd2d/examples/Sunstep.asd2d)

ターンでは肩が腰より先に回り、キックではカメラが動いても軸足が地面を捉えています。[ダンサー](packages/asd2d/examples/Sunstep.asd2d/characters/dancer/index.ts)は SVG パスで描き、[振り付け](packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/move.ts)には手作業で作ったポーズと[関節の追跡データ](packages/asd2d/examples/Sunstep.asd2d/shots/freestyle/tracking.ts)を組み合わせました。レンダリングに元の映像は不要です。完成版の音声は書き出し後に加えています。

## 初めてのアニメーションを作る

Apple シリコン搭載の Mac では、Homebrew で ASD2D をインストールできます。アニメーションの実行環境は ASD2D に含まれ、Node と FFmpeg は Homebrew が一緒にインストールします。

```sh
brew install dante-teo/tap/asd2d
asd2d doctor --json
asd2d init Intro.asd2d
asd2d preview Intro.asd2d --shot hello --interactive
```

ターミナルに表示されたローカル URL を開きます。スペースキーで再生し、矢印キーで 1 フレームずつ移動できます。`Intro.asd2d/shots/hello/move.ts` を編集して、ボールの軌道を変えてみてください。プレビューを終了するには Ctrl+C を押します。

`.asd2d` プロジェクトはバージョン管理できるフォルダーです。キャラクターやアクションは複数のショットで共有でき、タイミングやカメラワークはショットごとに調整できます。プレビューとレンダリングでは TypeScript コードが実行されるため、信頼できるプロジェクトだけを実行してください。

## オフラインガイド

どのディレクトリでも `asd2d skills` で内蔵ガイドを読めます。プロジェクトの作成やスキルの追加インストールは不要です。ソースからビルドした場合は、リポジトリのルートで `pnpm asd2d skills` を実行します。

```sh
asd2d skills
asd2d skills scenes shots
asd2d skills animator
asd2d skills --search retargetMotion --json
```

`asd2d doctor --json` でレンダラーの読み込みに失敗しても、`asd2d skills start` でセットアップ手順を確認できます。`"ffmpeg":false` と表示された場合は、動画を書き出す前に同じターミナルで `ffmpeg -encoders` を実行できるか確認してください。

## ソースから Sunstep を動かす

[.nvmrc](.nvmrc) と [package.json](package.json) で指定されたバージョンの Node と pnpm を使い、リポジトリのルートで次のコマンドを実行します。

```sh
pnpm install --frozen-lockfile
pnpm build
project=packages/asd2d/examples/Sunstep.asd2d
pnpm asd2d preview "$project" --shot freestyle --interactive
```

188 フレーム目で一時停止すると、キックの姿勢を確認できます。もっと小さな例から始めるなら、[Signal](packages/asd2d/examples/Signal.asd2d) の[あいさつの動き](packages/asd2d/examples/Signal.asd2d/actions/greet/index.ts)を変えてみてください。

### 動きを確認して書き出す

プレビューを終了したら、同じターミナルで次のコマンドを実行します。

```sh
pnpm asd2d review "$project" --shot freestyle --frames 1,97,188,440 --json
pnpm asd2d render "$project" --shot freestyle --out output/sunstep --movie mp4
```

`review` は指定したフレームを順方向と逆方向に生成し、結果が一致するかを確認します。`render` は `output/sunstep` の下に新しいフォルダーを作り、440 枚の PNG と音声なしの MP4 を書き出します。出力先は実行結果の `dir` で確認できます。レンダリングにブラウザーは不要です。

透過動画を書き出すには、背景が透明なシーンで `--movie prores` を指定します。`--opencut` を追加すると編集用のプロジェクトも生成できます。フレーム番号の対応、OpenCut との連携、ASD3D の背景連番については[書き出しガイド](packages/asd2d/README.md#delivery)をご覧ください。

## アプリに SDK を組み込む

ASD2D はリギング、アニメーション、SVG の生成に [ASDTOON](packages/asdtoon) を使っています。自分のアプリにアニメーションを組み込む場合は、`pnpm add asdtoon` で単体の TypeScript SDK をインストールできます。実行時に必要な依存パッケージはありません。

[タイピングの例](packages/asdtoon/docs/verification.md#review-laptop-typing)では、ノートパソコンの画面に両手が隠れる様子をコマ送りで確認できます。[キーを押したタイミングを JSON に書き出す方法](packages/asd2d/README.md#animation-events)も紹介しています。

[SDK API](packages/asdtoon/docs/API.md) · [スタジオ用スキル](packages/asd2d/skills/asd2d) · [アニメーション制作用スキル](packages/asdtoon/skills/asdtoon-animator)

## 開発とリリース

リポジトリのルートで `pnpm test` を実行すると、両パッケージのビルド、型チェック、テストが行われます。ライブプレビューとキャンセル処理のテストにはループバック接続が必要です。その他のコマンドは[開発とリリースの手順（英語）](README.md#development-and-delivery)をご覧ください。

MIT · [ライセンス](LICENSE)
