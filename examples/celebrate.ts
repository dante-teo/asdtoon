import {
  createCharacter,
  createScene,
  motion,
  parallel,
  sequence,
  wait,
  type Action,
  type Design,
  type Performance,
  type Pose,
  type Time,
} from "asdtoon";
import { breathing, exampleProfile, resolveStyle } from "./style.js";

export const kinds = ["orb", "cat", "robot"] as const;
export type Kind = (typeof kinds)[number];
const style = resolveStyle(exampleProfile);
export const channels: Record<Kind, (p: number, a: number) => Pose> = {
  orb: (p, a) => ({ "body.y": -20 * a * p }),
  cat: (p, a) => ({
    "earL.angle": -15 * a * p,
    "earR.angle": 15 * a * p,
    "tail.angle": 30 * a * p * p,
  }),
  robot: (p, a) => ({ lamp: a * p }),
};
export function celebration(
  kind: Kind,
  duration: Time = style.duration,
  intensity = style.gestureAmplitude,
): Action {
  if (!Number.isFinite(intensity))
    throw Error("Expected finite celebration intensity");
  return motion(duration, (track, start) =>
    track.procedural(
      start,
      (u) =>
        channels[kind](
          u === 0 || u === 1 ? 0 : Math.sin(Math.PI * u) ** 2,
          intensity,
        ),
      { duration, mode: "add", layer: 2 },
    ),
  );
}
const body = { x: 40, y: 46 };
const ear = '<path fill="peru" d="M-4 1 L0 -12 L5 1Z"/>';
const artwork: Record<Kind, Design> = {
  orb: {
    bones: { body },
    parts: {
      body: {
        bone: "body",
        art: '<circle r="15" fill="plum"/><circle cx="5" cy="-4" r="2"/>',
      },
    },
  },
  cat: {
    bones: {
      body,
      earL: { parent: "body", x: -9, y: -9 },
      earR: { parent: "body", x: 9, y: -9 },
      tail: { parent: "body", x: -15 },
    },
    parts: {
      body: {
        bone: "body",
        art: '<ellipse rx="18" ry="12" fill="peru"/><path d="M-12 7v9m24-9v9" stroke="peru" stroke-width="6"/>',
      },
      earL: { bone: "earL", art: ear },
      earR: { bone: "earR", art: ear },
      tail: {
        bone: "tail",
        art: '<path d="M0 0q-13 0 -12 -16" fill="none" stroke="peru" stroke-width="4"/>',
      },
    },
  },
  robot: {
    initial: { lamp: 0 },
    bones: { body },
    parts: {
      body: {
        bone: "body",
        art: ({ pose }) =>
          `<rect x="-16" y="-16" width="32" height="30" rx="4" fill="slategray"/><circle r="7" fill="gold" opacity="${pose.lamp}"/>`,
      },
    },
  },
};
function mapping(kind: Kind): NonNullable<Performance["actions"]> {
  return {
    celebrate(cue, o) {
      cue.actor.track.play(
        cue.time,
        celebration(kind, o.duration, o.intensity),
      );
    },
  };
}
const maps = {
  orb: mapping("orb"),
  cat: mapping("cat"),
  robot: mapping("robot"),
};
export function instance(
  kind: Kind,
  performance?: Performance,
  views?: Design["views"],
) {
  const design = {
    ...artwork[kind],
    views,
    bones: structuredClone(artwork[kind].bones),
    performance: { actions: maps[kind] },
  };
  return createCharacter(design, { performance });
}
// Reuse the map and wrap only this instance's reading of the intention.
export function quietOrb(delay: number) {
  const actions = maps.orb;
  return instance("orb", {
    reactionDelay: delay,
    actions: {
      ...actions,
      celebrate(cue, o) {
        actions.celebrate(cue, {
          ...o,
          intensity: (o.intensity ?? style.gestureAmplitude) / 2,
        });
      },
    },
  });
}
export const breath = () => breathing(style, 4);
export function choreography(kind: Kind) {
  const actor = instance(kind);
  actor.track.play(
    0,
    parallel(
      breath(),
      sequence(
        wait(1),
        celebration(kind, 0.6, 0.8),
        wait(0.2),
        celebration(kind, 0.4, 0.4),
      ),
    ),
  );
  return actor;
}
export function contactSheet() {
  const rows = kinds.map((kind, row) => {
    const actor = instance(kind);
    actor.track.play(0, breath());
    actor.at(1).perform("celebrate", { duration: 0.6, intensity: 0.8 });
    const scene = createScene({ width: 80, height: 80 }).add(actor);
    return [1, 1.3, 1.6]
      .map(
        (t, col) =>
          `<g data-cell="${kind}-${["start", "peak", "end"][col]}" transform="translate(${col * 80} ${row * 80})">${scene.renderSVG(t, undefined, `${kind}${col}`)}</g>`,
      )
      .join("\n");
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240">\n${rows.join("\n")}\n</svg>\n`;
}
