# One cue, three readings

![Rows: orb, cat, robot. Columns: start, peak, end.](celebrate.svg)

From the checkout, run `pnpm build` then `node --import tsx docs/m4/generate.ts` to regenerate this sheet. The [recipe](../../examples/celebrate.ts) dispatches `actor.at(1).perform("celebrate", {duration: 0.6, intensity: 0.8})` on three breathing instances. The map schedules a duration-bearing action at the already delayed cue time; it doesn't advance the caller. The orb rises, the cat fans its ears and curls its tail, and only the robot's lamp lights up.

For a scored passage, `choreography` plays the factories directly: peaks at 1.3 and 2 seconds over one four-second breath. `quietOrb` wraps a map entry for one actor. These are consumer conventions: after creation, animate channel offsets on `actor.track`, set pivots on the instance's `actor.design.bones`, and edit SVG artwork on `actor.parts`. Add the actor to your own scene to control rendering.

For interruption, serial ordering and cold seeks on these same rigs, see the [M4 replay assessment](replay.md).
