import { createCharacter, motion, type Performance, type Time } from "asdtoon";

export interface Profile {
  readonly energy: number;
  readonly seed: number;
}
export const exampleProfile: Profile = { energy: 0.75, seed: 2 };

export function resolveStyle({ energy, seed }: Profile) {
  if (!(energy >= 0 && energy <= 1 && Number.isSafeInteger(seed) && seed >= 0))
    throw Error("Expected normalized energy and a nonnegative integer seed");
  const movementSpeed = 0.8 + 0.6 * energy;
  return Object.freeze({
    version: 1 as const,
    movementSpeed,
    duration: 1.25 / movementSpeed,
    gestureAmplitude: 0.5 + energy / 2,
    period: 2,
    breathAmplitude: 0.25,
    phase: (seed % 16) / 16,
  });
}

type Style = ReturnType<typeof resolveStyle>;
export function breathOnly(style: Style, elapsedSeconds: number) {
  return (
    style.breathAmplitude *
    Math.sin(2 * Math.PI * (elapsedSeconds / style.period + style.phase))
  );
}
export function breathing(style: Style, duration: Time) {
  const snapshot = { ...style };
  return motion(duration, (track, start) => {
    track.procedural(
      start,
      (_, time) => ({ "body.y": breathOnly(snapshot, time - start) }),
      { duration, mode: "add", layer: 1 },
    );
  });
}
export function styledInstance(profile: Profile, duration: Time = 4) {
  const style = resolveStyle(profile);
  const performance: Performance = {
    movementSpeed: style.movementSpeed,
    gestureAmplitude: style.gestureAmplitude,
    actions: {
      accent(cue, options) {
        const amplitude = options.intensity ?? style.gestureAmplitude;
        if (!Number.isFinite(amplitude))
          throw Error("Expected finite accent intensity");
        cue.actor.track.procedural(
          cue.time,
          (u) => ({
            "body.y": u === 1 ? 0 : amplitude * Math.sin(Math.PI * u) ** 2,
          }),
          { duration: options.duration ?? style.duration, layer: 2 },
        );
      },
    },
  };
  const actor = createCharacter({ bones: { body: {} }, performance });
  actor.track.play(0, breathing(style, duration));
  return { actor, style };
}
