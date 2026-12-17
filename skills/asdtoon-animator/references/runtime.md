# Start with one sampled pose

Copy `examples/` to its own directory. From there run `pnpm install --frozen-lockfile`, `pnpm build`, then `pnpm probe` (Node 22.13+ for the tested pnpm 11 setup, ESM). This installs the **SDK and render tools**, not an agent skill. Open `output/pose.png` and `output/rig-sheet.png`; the files can be regenerated or deleted. No fonts or other artwork are loaded.

![Pip follows the raised hand with her eyes](../assets/rig-sheet.png)

Read the six cells left to right. Moving the near fist outside the coat's silhouette keeps the gesture legible; opening the mouth reads as a change of thought even at this scale. This is a channel test, not performance timing: for a reaction let the eyes discover something before the arm commits.

- `examples/rig.ts`: `courier(fps)` creates a fresh actor. Pip and her artwork are original MIT-licensed example code. Reuse the design; direct `head.angle`, `tuft.angle`, `legL.angle`, `legR.angle`, and the two arm angles rather than redrawing poses. `gazeX/Y` range from −1 to 1; `open`, `round` and `pointL/R` range from 0 to 1. Keep the far sleeve behind the coat and near hand in front. Attach props at `gripL/R` with local orientation; these names stay on the same joints when the body turns upside down.
- `examples/runtime.ts`: example-only helpers, **not SDK exports**. `sample` converts time once before evaluating a pure sampler. `finite`, `checkSeeking`, `contactSheet`, `raster` and `pixel` check geometry, visit order and visible color. For `checkSeeking`, return plain structured-cloneable pose data (primitives, arrays and plain records), not actors, functions or class instances; each reference sample is copied immediately. Compare a socket to the transformed grip of the prop, not to its bounding-box center.
- `examples/probe.ts`: executable test and render recipe. For the scored lesson compile and run `node dist/delivery.js` from `examples/`. Put local cue data in `examples/fixtures/`, reviewed thumbnails in `assets/`, and disposable sequences in `examples/output/`.

## Published-runtime verification (2026-12-17 UTC)

From the checkout root, using a new copy with its own workspace boundary, local compiler and native rasterizer:

```sh
pnpm view asdtoon dist-tags.latest
mkdir -p output/consumer
cp -R skills/asdtoon-animator/examples/{package.json,pnpm*.yaml,tsconfig.json,*.ts,fixtures} output/consumer/
cd output/consumer
pnpm install --frozen-lockfile
pnpm list --depth 0
node --input-type=module -e 'console.log(import.meta.resolve("asdtoon"))'
pnpm build && pnpm probe
```

Node 26.14.0, pnpm 11.28.13. Registry latest **0.3.2**; installed **0.3.2** under the copy's `node_modules/.pnpm/`, not from checkout `dist/`. pnpm reported a cached lockfile supply-chain verification. No global settings changed. The READMEs' 0.3.1 snippets are not version discovery. No checkout-only capability or reproducible SDK defect was needed for this rig.

Strict NodeNext compilation and both PNG renders passed. At six times the bones and socket points were finite, each grip coincided exactly with its hand origin, and forward, reverse and seeded shuffled state/SVG comparisons matched. At 0.125 s, frame 3.75 at 30 fps and frame 7.5 at 60 fps gave the same pose. Separate one-channel edits changed pupil, lip and pointing-finger pixels. Inspected the six-cell PNG for eye direction, mouth opening and the lifted hand's silhouette; no playback or audio assessment. Readability and acting intent still require visual judgment. Repository `pnpm test` (106 tests), `pnpm regression`, and `pnpm pack --pack-destination output` passed.

For fixed hand ownership during inversion and a raster occlusion diagnostic, see [the two-prop roll](roll.md). For a complete scored performance, see [Delivery change](delivery.md). Copy the `fixtures/` subdirectory along with the lesson sources when building that example.

## Local installation check

From the repository root, `sh scripts/check-animator-install.sh "$scratch"` (with an empty external directory) discovered the skill with Skills CLI 1.11.0 and installed it with `install <local-root> --skill asdtoon-animator --project --agent codex --copy --yes --no-telemetry`. The installed tree had no symlinks, matched the source files recursively, and passed the project validator for frontmatter, required delivery files and local Markdown links. From that copy the locked build, rig probe and both delivery renders passed with the published 0.3.2 dependency. The GitHub install command in the README is a post-merge target, not a tested remote install.
