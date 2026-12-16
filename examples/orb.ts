import { createCharacter, type State } from "asdtoon";

// Source group, in illustration coordinates. The pupil flattens to a lid line.
export function orb() {
  return createCharacter({
    bones: { orb: { x: 40, y: 30, pivot: { x: 4, y: 3 } } },
    sockets: { rim: { bone: "orb", point: { x: 18, y: 3 } } },
    gaze: { bone: "orb" },
    parts: {
      face: {
        bone: "orb",
        art: ({ pose }: State) => {
          const x = 4 + 3 * (pose.gazeX ?? 0), y = 3 + 3 * (pose.gazeY ?? 0);
          const opening = 4 * (1 - (pose.blink ?? 0));
          return `<g fill="plum"><circle cx="4" cy="3" r="14"/><ellipse fill="black" cx="${x}" cy="${y}" rx="3" ry="${opening}"/><path stroke="black" opacity="${
            1 - opening / 4
          }" d="M1 3h6"/></g>`;
        },
      },
    },
  });
}
