# Delivery change: let the eyes introduce the product

![Pip switches from a clipped command to demonstrating a pocket timer](../assets/delivery-sheet.png)

Read across each row. Pip scowls offscreen on “Stop that!”: a tall rounded opening on **Stop**, a wider opening on **that**, then a shut mouth while the raised fist drops. Don't start explaining on the last angry accent. Use the silent beat to straighten the body. On “这个计时器会显示剩余时间。” (“This timer shows the time remaining”), the eyes pick up the timer first. A brief look back at the audience interrupts that turn (bottom left); the gaze returns before the finger extends into the gap (bottom middle). Release the arm but leave attention on the object (bottom right).

From an independent copy of the skill's entire `examples/` directory, with Node 22.13+ and pnpm:

```sh
pnpm install --frozen-lockfile
pnpm build && node dist/delivery.js
```

This renders `output/delivery-{original,longer}.png`. Edit `fixtures/delivery.ts`, not the render times: the cue list stores text, seconds and illustrative syllable crests, with no font or audio dependency. The longer take stretches only **这个计时器**. `delivery.ts` accumulates cue boundaries once; the point and release start at the following phrase and settling cue, respectively. For a softer reading reduce the aperture crest rather than slowing the whole scene. For a longer audience glance change the weight envelope, not a persistent gaze setting: the underlying product look keeps advancing while temporarily masked. These are example recipes, not SDK methods.

**Observed checks.** In a separate consumer copy using published `asdtoon@0.3.2` (Node 26.14, pnpm 11.28.13), both takes compiled and rendered. Point/release moved from 2.50/4.50 s to 3.25/5.25 s; five pre-edit SVG samples matched exactly. Each silent interval passed 121 closure samples including endpoints. The gaze override differed from automatic gaze by one unit at its crest and by less than 1e−8 at and near its ends. Six state/PNG samples per take matched in forward, reverse and seeded shuffled order and at equivalent 30/60 fps times (e.g. 0.1875 s = frame 5.625/11.25). Geometry was finite; the timer dial at (125,63) stayed amber in every selected render. The shared rig probe, 106 repository tests and repository regression command also passed.

Inspected the original sheet at thumbnail size: the scowl and closed lip read without captions, and the pointing finger stops short of the dial. At full extension the finger ray intersects the dial. Pixels verify the dial isn't lost; whether the eye-line and gesture sell the explanation is a visual judgment. No playback or listening review: this is a **timing-only** fixture. Pronunciation, lip synchronization and audible delivery remain unverified. Replace the illustrative crests with measured syllable timing when a real take is available.
