# Verification

Use Node and pnpm as pinned in the workspace root. Run these SDK commands from `packages/asdtoon`.

```sh
pnpm install --frozen-lockfile
pnpm test tests/sdk.ts --test-name-pattern="world pins"
pnpm test
pnpm build
```

The static comment checks use Python 3 and Ruby in addition to Node. From the workspace root, run `node packages/asdtoon/scripts/check-comments.mjs` and `node --test packages/asdtoon/scripts/comments-interpreters.test.mjs` to verify the entire repository.

`pnpm build` checks each TypeScript block in the READMEs and guides as a standalone consumer example against the built SDK. A snippet error names the Markdown file and line to edit. To reproduce a fast-suite boundary error for one test and its imports, run `node scripts/check-test-boundaries.mjs tests/sdk.ts`.

`pnpm test:integration` exercises raster and platform behavior. `pnpm test:e2e "$external_scratch_parent"` needs an existing writable directory outside the checkout, POSIX tools, Ruby, npm and registry access or cached lesson dependencies. For measurements run `pnpm build && pnpm test:performance`. Build and pack share the checkout’s `dist/` directory.

The [0.3.0 benchmarks and packed consumer exercise](https://github.com/dante-teo/asdtoon/blob/2630ed48cf8813dbe49b6ef7f292d4b1c183e0d5/docs/verification.md#historical-verification-of-030) record the workload, environment and observed results.

## Review laptop typing

The [typing study](../examples/typing.ts) alternates hands four times per second. At 30 fps each beat spans 7.5 frames. Rounding each beat from the start gives frames 0, 8, 15 and 23. The hand targets interpolate between these same frames, so the tap and its marker stay aligned.

After `pnpm build`, run this from `packages/asdtoon`. It prints the path to a new directory with a three-frame SVG sheet and the complete event list.

```sh
pnpm exec node --import=tsx --input-type=module <<'JS'
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { frames } from "asdtoon"
import { sheet } from "asdtoon/debug"
import { typingShot } from "./examples/typing.ts"

const { scene } = typingShot({ fps: 30 })
const cues = scene.events()
const samples = cues.events.slice(0, 3).map(event => frames(event.frame))
const out = mkdtempSync(join(tmpdir(), "typing-"))
writeFileSync(join(out, "tap.svg"), sheet(scene, samples, 3))
writeFileSync(join(out, "events.json"), JSON.stringify(cues, null, 2))
console.log(out, scene.auditContacts({ start: 0, end: 89, maxGap: 0.01 }))
JS
```

Expect an empty list of contact misses. At frames 0 and 15 the laptop hides the left palm. In the middle image at frame 8, the right palm disappears and the left hand rises above the lid. To inspect the mask, destructure `actor` alongside `scene` and add `scene.add(({ actors }) => actor.drawOccluders(actors[0]))` before calling `sheet`.

Run `pnpm test tests/typing.ts` to check the tap frames at 24, 25, 30 and 60 fps and verify that overlapping reaches respect layer priority.

## Cup contact and elbow layers

Run these checks from the checkout with dependencies installed.

```sh
pnpm build
pnpm test tests/cup.ts tests/deformable.ts
pnpm test:integration tests/integration/pixels.ts
pnpm exec node --import=tsx examples/cup-sheet.ts
pnpm exec node --import=tsx examples/directed-elbows.ts
```

- In `output/cup.svg`, compare frames 59 and 60, then 179 and 180. The green grip ring should sit inside the magenta target at each handoff. The blue wrist remains offset. By frame 216 the hand should have moved away from the stationary cup.
- In `output/directed-elbows.svg`, compare the last two poses. Both grips and the cup should stay put while the elbows move. Check where the table covers the upper arms and where the forearms cross in front. The pixel tests also cover seams, shortened arms and tight folds.

## Review the wave and cup studies

Run `pnpm lessons` in a [copy of the animator examples](../README.md#character-animation-skill). Read each sheet left to right, top row first.

- **Wave** (`output/wave.png`). Compare the top-right and bottom-left poses (frames 18 and 25 at 30 fps). The elbow stays put while the fingertips swing from one side of the wrist to the other. The lesson checks the fingertip position and the palm control. At delivery size, check that the thumb and crease make the open palm easy to recognize.
- **Cup** (`output/contact.png`). Compare the same two cells. The cup lands at 1 s and the hands release at 1.5 s. The elbows move while both grips stay fixed. In the last two cells, the hands withdraw and the cup stays on the table.

For the cup, check the printed renderer name. The pinned SDK runs `limb fallback`, which exercises the handoff with a single layer. A build exporting `deformableLimb` exercises both layers.

## Writing and grip contact

Run these checks from the checkout. The fast test samples 121 times in reverse order, checking both grips and the transformed tip against the ink. The integration test rasterizes the right arm and pencil separately at 25 times. Keep Resvg imports under `tests/integration/` so the fast suite stays independent of the native renderer.

```sh
node scripts/check-test-boundaries.mjs
pnpm test tests/writing.ts
pnpm test:integration tests/integration/writing.ts
```

To compare the full shot with the isolated writing hand, build the SDK and run the following command. It prints a fresh temporary directory containing two SVG files at the same scale and time.

```sh
pnpm build
pnpm exec node --import=tsx --input-type=module <<'JS'
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createScene } from "asdtoon"
import { writingShot } from "./examples/writing.ts"

const dir = mkdtempSync(join(tmpdir(), "asdtoon-writing-"))
const { actor, scene } = writingShot()
const { width, height } = scene.options
const t = 0.75
const arm = actor.drawParts(actor.evaluate(t), ["right", "pencil", "fingers"])
const isolated = createScene({ width, height }).add(arm)
writeFileSync(join(dir, "scene.svg"), scene.renderSVG(t))
writeFileSync(join(dir, "arm.svg"), isolated.renderSVG(t))
console.log(dir)
JS
```

Check that the index finger covers the shaft and the pencil tip meets the end of the ink in `scene.svg`. In `arm.svg`, the left arm, desk and paper should be absent. See [grip diagnostics](debug.md#check-a-grip) if the tip drifts.
