# Same bad news, two readings

From this `examples/` directory (Node 22.13+, pnpm): `pnpm install --frozen-lockfile && pnpm build && node dist/frustration.js`. The entry point checks both performances and writes three PNGs to `output/`; no audio, font or external assets needed.

![Baseline contact sheet](../assets/frustration-baseline.png)

Read across, then down. Times in seconds:

- **0 / .46 / .80:** Left Pip looks away before her chin follows, sinks three units and lets air out through a small round mouth. Then leave her alone. Right Pip's eyes find the desk while her body freezes.
- **1.23 / 1.48 / 1.60:** Pull away, pitch forward with fist still up, then strike. Keep the fist outside the cheek contour; in an earlier thumbnail the higher windup vanished against the head. The desk edge is a target, not a foreground mask for the whole arm.
- **1.93 / 2.16 / 2.90:** “Wait, what?” Turn the gaze up and back, cock the head, close the mouth, then change nothing for .80 s. Don't fill the silence with procedural jitter.
- **3.14 / 3.50 / 4.20:** Erupt, sustain, recover. Let the asymmetric arms break the outline rather than making both characters bounce.

**Interrupted action:** the tuft tries to follow the impact .02 s late. The admission interrupts its .25 s entry at 1.80 s. `releaseOverride` fades the current contribution over .18 s; don't reset the channel to zero or restart the full-strength swing. Like a delayed secondary joint, its response belongs to the impact, not to the playback loop. The underlying head is free to tip in the opposite direction.

![Same hold, changed onset, same peak: original above revised](../assets/frustration-compare.png)

**Revision: “Make the second outburst more hesitant without changing the first one.”** Instead of stretching the whole score, give the raised fist a small false start while the mouth stays shut. Only then commit. In the middle column (3.14 s) the original already shouts; the revised Pip is still weighing the thought. The outside columns (2.90 and 3.50 s) bracket the change. [Full revised pose sheet](../assets/frustration-hesitant.png).

**Measured in a separate consumer copy** with published `asdtoon@0.3.2`: onset moved from 2.96 to 3.32 s (+360 ms); mouth opening at 3.14 changed from 1 to 0. At contact the near fist centre was (135.830, 72.132), within .3 drawing units of (136,72); its five-unit radius meets the top at y=77. The closed-mouth pose held from 2.16 to 2.96. Across 129 regular samples plus four cue/subframe samples, both versions passed finite geometry, forward/reverse/shuffled seeking and equivalent frames at 30/60 fps (including 3.75/7.5). Before and through the branching cue, actor states and raster pixels matched exactly. Left Pip's state matched across versions throughout, and her geometry stayed fixed after .68. Tuft angle changed less than .05° across ±.0001 s at override entry, interruption and fade end.

Inspected the pose sheets and comparison at thumbnail size; the fist clears the desk before contact and the delayed open mouth distinguishes the revised onset. No playback-speed or audience test: whether the hold lands as funny rather than slow is a judgment, not a pixel assertion. Shorten the hold first if the scene drags; don't speed up the recoil with it.
