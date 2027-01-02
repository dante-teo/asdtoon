import {
  createCharacter,
  faceRig,
  draw,
  shirt,
  rect,
  group,
} from "../../asd2d.ts";
import type scout from "../../rigs/scout/index.ts";
export default function pilot(rig: typeof scout, badge: string) {
  const actor = createCharacter(rig());
  const skin = "#ffbf91",
    ink = "#192c47",
    outline = { color: ink, width: 4 };
  const face = faceRig({ ink });
  actor.wear(
    shirt({
      torso: rect({ x: -43, y: -92, width: 86, height: 103, rx: 22 }),
      fill: "#40c8b3",
      skin,
      outline,
      sleeves: { L: 1.15, R: 1.15 },
    }),
  );
  actor.parts.badge = {
    bone: "torso",
    z: 4,
    art: '<g transform="translate(17 -54)">' + badge + "</g>",
  };
  actor.parts.helmet = {
    bone: "head",
    z: 5,
    art: group(
      '<g transform="translate(0 -50)"><circle r="86" fill="#f4f3df" stroke="#192c47" stroke-width="5"/><circle r="74" fill="#192c47"/><rect x="-60" y="-45" width="120" height="105" rx="47" fill="#ffbf91"/><path d="M-59 -14Q-61 -62 1 -60Q57 -60 60 -12L22 -36Q-3 -15 -59 -14" fill="#192c47"/><path d="M-76 -14V19 M76 -14V19" stroke="#ff9261" stroke-width="14"/></g>',
      (state) =>
        '<g transform="translate(0 -47)">' + draw(face, state) + "</g>",
    ),
  };
  actor.at(0).pose({ x: 195, y: 349, scale: 1.14 }, { duration: 0 });
  return actor;
}
