---
name: asdtoon-animator
description: Create, revise, and debug Asdtoon character animation in TypeScript. Use for acting beats, dialogue timing, gaze, pose, prop attachment, occlusion, or frame-based visual review in Asdtoon, not general video editing or unrelated coding.
---

# Direct an Asdtoon performance

1. Name the emotion, the change the audience should notice and what must stay fixed. Keep the established design, personality, spectator poses, prop ownership and unaffected beats. Save reference frames before editing.
2. Plan readable poses: who moves, where they look, what anticipates the action, where contact happens and how long the reaction holds. Block anticipation, contact and recovery. At thumbnail size check the line of action, silhouette, negative space, foreground overlap and caption room. Use [the frustration example](examples/frustration.md) for contrasting personalities and a targeted before/after revision.
3. Start with [the sampled rig](references/runtime.md) for pose channels, sockets and render checks. For a disappearing prop, follow [the two-tool roll](references/roll.md): compare the transformed grip with its hand before changing depth, and sample either side of contact and inversion.
4. Follow [the bilingual delivery example](references/delivery.md) for timed accents, silence, a longer take and interruptible gaze. Derive events from one local cue score. Offset eyes, limbs and secondary motion deliberately; evaluate from time alone, blending overrides back to the underlying pose. Timing values and helpers are examples, not SDK requirements.
5. Render the weakest beat early alongside its neighbors. Compare contact sheets and unaffected frames, seek out of order, and compare equivalent fractional times at 30 and 60 fps. Watch at speed when possible. Report what changed, what matched, what was inspected and what still needs playback or listening.

## Choose a runnable lesson

Copy the installed `examples/` directory, including its lockfile and fixtures. Inside the copy run `pnpm install --frozen-lockfile && pnpm build` (Node 22.13+, pnpm 11), then choose a lesson:

- **Change only the second outburst:** `pnpm build && node dist/frustration.js`. Compare the full [baseline](assets/frustration-baseline.png) and [revision](assets/frustration-hesitant.png) at first contact; the script also checks the quiet spectator throughout. The [paired poses](assets/frustration-compare.png) show the second beat only. Before a new timing edit, save `output/frustration-onset.png`; compare it after rebuilding at the same fixed times around the onset (adjust the sample window before both runs if needed).
- **Find the missing broom:** `node dist/roll.js`. Use the [inversion sheet](assets/roll-sheet.png) to locate the covered hand, then check both grips and their layer order through landing.
- **Replace a line with a longer take:** Edit the [local cue fixture](examples/fixtures/delivery.ts), then run `pnpm build && node dist/delivery.js`. Compare `output/delivery-longer.png` with the [original delivery](assets/delivery-sheet.png) and check the logged point and release times. The point should follow the phrase, the timer remain visible and the preceding command stay unchanged.

Try: “$asdtoon-animator deepen the crouch before the roll without changing the landing or either grip.”
