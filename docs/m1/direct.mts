import { createCharacter, type Design } from "asdtoon";
const design = {
  bones: { orb: { x: 40, y: 30, pivot: { x: 4, y: 3 } } },
  sockets: { rim: { bone: "orb", point: { x: 18, y: 3 } } },
  gaze: { bone: "orb" },
  parts: {
    face: {
      bone: "orb",
      art: (s) => {
        const { blink = 0, gazeX = 0, gazeY = 0 } = s.pose;
        return `<g fill="plum"><circle cx="4" cy="3" r="14"/><ellipse fill="black" cx="${
          4 + 3 * gazeX
        }" cy="${3 + 3 * gazeY}" rx="3" ry="${
          4 * (1 - blink)
        }"/><path stroke="black" opacity="${blink}" d="M1 3h6"/></g>`;
      },
    },
  },
} satisfies Design;
export const actor = createCharacter(design), twin = createCharacter(design);
actor.at(1).lookAt({ x: 100, y: 30 }, { duration: 0 }).blink({ duration: 1 });
actor.at(3).pose({ "orb.angle": 90 }, { duration: 0 });
