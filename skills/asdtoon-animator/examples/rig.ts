import { createCharacter, type State } from "asdtoon";

// Pip, an original paper-cut courier. Coordinates are local to each joint.
const ink = "#292640",
  skin = "#ffbc87";
const arm = (side: number) =>
  `<path d="M0 0l${side * 14} 12" stroke="#387477" stroke-width="9" stroke-linecap="round"/>`;
const hand =
  (side: "L" | "R") =>
  ({ pose }: State) => {
    const reach = (side === "L" ? -1 : 1) * 8 * (pose["point" + side] ?? 0);
    return `<circle r="5" fill="${skin}"/><path d="M0 -2h${reach}" stroke="${skin}" stroke-width="4" stroke-linecap="round"/>`;
  };
const boot = (side: number) =>
  `<path d="M0 0v11h${side * 7}" stroke="${ink}" stroke-width="5" fill="none" stroke-linejoin="round"/>`;
export function courier(fps = 30, rightSocketX = 0) {
  return createCharacter(
    {
      bones: {
        body: { x: 64, y: 64 },
        head: { parent: "body", y: -25 },
        legL: { parent: "body", x: -10, y: 16 },
        legR: { parent: "body", x: 10, y: 16 },
        tuft: { parent: "head", x: -9, y: -15 },
        armL: { parent: "body", x: -11, y: -9 },
        armR: { parent: "body", x: 11, y: -9 },
        handL: { parent: "armL", x: -14, y: 12 },
        handR: { parent: "armR", x: 14, y: 12 },
      },
      gaze: { bone: "head" },
      sockets: {
        gripL: { bone: "handL" },
        gripR: { bone: "handR", point: { x: rightSocketX, y: 0 } },
      },
      parts: {
        coat: {
          bone: "body",
          art: `<path d="M-10 -14Q0 -20 10 -14L17 18Q0 24 -17 18Z" fill="#49999a"/><path d="M-12 -12l9 8 12 -10" fill="#f5d165"/>`,
        },
        bootL: { bone: "legL", z: -2, art: boot(-1) },
        bootR: { bone: "legR", z: -2, art: boot(1) },
        sleeveL: { bone: "armL", z: -1, art: arm(-1) },
        sleeveR: { bone: "armR", z: 1, art: arm(1) },
        fistL: { bone: "handL", z: -1, art: hand("L") },
        fistR: { bone: "handR", z: 3, art: hand("R") },
        face: {
          bone: "head",
          z: 2,
          art: ({ pose }: State) => {
            const eyes = [-8, 8]
              .map(
                (x) =>
                  `<ellipse cx="${x}" cy="-2" rx="5" ry="5" fill="white"/><circle cx="${x + 3 * (pose.gazeX ?? 0)}" cy="${-2 + 3 * (pose.gazeY ?? 0)}" r="2" fill="${ink}"/>`,
              )
              .join("");
            const scowl = pose.scowl ?? 0;
            const brows =
              scowl > 0
                ? `<path d="M-13 ${-9 - 3 * scowl}l9 ${4 * scowl}m8 0l9 ${-4 * scowl}" stroke="${ink}" stroke-width="2" fill="none" opacity="${scowl}"/>`
                : "";
            return `<rect x="-19" y="-17" width="38" height="34" rx="13" fill="${skin}"/>${eyes}${brows}<ellipse cy="9" rx="${5 - 2 * (pose.round ?? 0)}" ry="${1 + 4 * (pose.open ?? 0)}" fill="${ink}"/>`;
          },
        },
        hair: {
          bone: "tuft",
          z: 3,
          art: `<path d="M-9 14Q-17 -14 -3 -8L-7 -16Q7 -18 25 0L9 -1 3 4 0 -1Z" fill="${ink}"/>`,
        },
      },
    },
    { fps },
  );
}
