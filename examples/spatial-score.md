# One score for two actors and a pencil

[`spatialScene()`](spatial-score.ts) binds one pure `sample(seconds, board)` to the hand’s reach, both actors’ gaze, the pencil transform and the ink. To move a mark, pass two start/end pairs to `spatialScene` (see the endpoint edit in [the test](../tests/interaction.ts)); keep the strokes nonzero and the rotated grip within reach. No renderer or rig binding needs the new coordinates.

Board coordinates are scene units, +y down, with no board transform. The pencil’s local tip is its origin; its grip is `(4,0)`. Translate to the sampled tip after rotating the pencil by the sampled heading (degrees clockwise). Aim eyes at the **tip**, but solve the explicit two-link chain for the **rotated grip**. Its hand socket has zero endpoint offset. Change the pencil art in that basis; changing the rig requires naming the corresponding chain and socket. The gravity ribbon is mounted on the solved hand, not on the pencil.

| Seconds | Tip | Ink |
|---|---|---|
| 0–1 | Along A | Extend A only |
| 1–1.5 | Lift and smoothstep to B, turning toward its heading | Hold A; B empty |
| 1.5–2.5 | Along B | Extend B independently |
| 2.5 onward | Lift and hold B’s end and heading | Hold both full prefixes |

Intervals include their left endpoint. During travel the hand stays pinned and a shadow indicates lift. On completion the hand releases over 0.3 s and the observer has a scheduled nod; nothing fires as a side effect of crossing a frame. Customize timing in the sample and align any release/reaction clips to the new completion time.

From the checkout, after `pnpm install --frozen-lockfile`:

```sh
pnpm test tests/interaction.ts docs/m2/samples.test.mjs
pnpm build
mkdir -p output
pnpm exec tsx examples/spatial-sheet.ts > output/spatial-sheet.svg
node docs/m2/baseline.mjs > output/m2-baseline.json
```

The headless sheet contains the 13 sequential probes, including both sides of each transition. Tests check sampled contents, transformed grip error while pinned, and cold/reused shuffled seeks; appearance and lift readability are not verified. This example needs neither a general open-path sampler nor simulation.
