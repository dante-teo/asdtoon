export const canvas = { width: 200, height: 120, background: "#faf0dc" };
export const rest = { x: 70, y: 88 };
export const span = 32;
export const landing = 1,
  release = 1.5,
  end = 2;
const fill = "#ffbc88",
  outline = { color: "#302639", width: 2 };
const ink = `stroke="${outline.color}" stroke-width="${outline.width}"`;
const hand = `<circle r="9" fill="${fill}" ${ink}/>`;
export const cup = `<rect x="${-span}" y="-15" width="${span}" height="30" rx="5" fill="#ee623c" ${ink}/>`;

export const design = {
  bones: {
    shoulderL: { x: 65, y: 36 },
    shoulderR: { x: 131, y: 36 },
    elbowL: { x: 57, y: 70 },
    elbowR: { x: 139, y: 70 },
    palmL: { x: 114 - span, y: 54 },
    palmR: { x: 114, y: 54 },
  },
  sockets: { gripL: { bone: "palmL" }, gripR: { bone: "palmR" } },
  parts: {
    body: {
      art: '<rect x="54" y="24" width="88" height="78" rx="20" fill="#19827c"/>',
    },
    table: {
      z: 2,
      art: '<rect y="74" width="200" height="50" fill="#e6b57a"/>',
    },
    handL: { z: 5, bone: "palmL", art: hand },
    handR: { z: 5, bone: "palmR", art: hand },
  },
};

export const arms = (["L", "R"] as const).map((side) => ({
  from: "shoulder" + side,
  through: "elbow" + side,
  to: "grip" + side,
  width: 14,
  fill,
  outline,
}));

export const beats = [
  {
    at: 0,
    duration: landing,
    pose: {
      "palmL.x": rest.x - span,
      "palmL.y": rest.y,
      "palmR.x": rest.x,
      "palmR.y": rest.y,
      "elbowL.x": 44,
      "elbowL.y": 69,
      "elbowR.x": 134,
      "elbowR.y": 71,
    },
  },
  {
    at: landing,
    duration: release - landing,
    pose: { "elbowL.x": 30, "elbowR.x": 113, "elbowR.y": 78 },
  },
  {
    at: release,
    duration: end - release,
    pose: { "palmL.x": 21, "palmL.y": 68, "palmR.x": 108, "palmR.y": 66 },
  },
] as const;
