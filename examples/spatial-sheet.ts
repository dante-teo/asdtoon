import { pathToFileURL } from "node:url";
import { spatialScene } from "./spatial-score.js";
const e = 1 / 240;
export const times = [
  0,
  0.5,
  1 - e,
  1,
  1 + e,
  1.25,
  1.5 - e,
  1.5,
  1.5 + e,
  2,
  2.5 - e,
  2.5,
  2.5 + e,
];
export function sheet() {
  const { scene, score } = spatialScene();
  const cells = times.map(
    (t, i) =>
      `<g transform="translate(${(i % 4) * 150 + 4} ${Math.floor(i / 4) * 90 + 4})">${scene.renderSVG(t, { width: 130, height: 65 }, `f${i}`).replace('viewBox="0 0 65 40"', 'viewBox="-8 -8 81 56"')}<text y="82" font-size="12">${t.toFixed(4)} s: ${score(t).contact}</text></g>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360">${cells.join("")}</svg>`;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(sheet());
