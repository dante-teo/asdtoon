# One cue, three readings

![Rows: orb, cat, robot. Columns: start, peak, end.](celebrate.svg)

From the checkout, run `pnpm build` then `node --import tsx docs/m4/generate.ts` to regenerate this sheet. The [recipe](../../examples/celebrate.ts) dispatches `actor.at(1).perform("celebrate", {duration: 0.6, intensity: 0.8})` on three breathing instances. The map schedules a duration-bearing action at the already delayed cue time; it doesn't advance the caller. The orb rises, the cat fans its ears and curls its tail, and only the robot's lamp lights up.

[Scored interruption and replay](../../examples/intention-replay.ts)
