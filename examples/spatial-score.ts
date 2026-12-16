import { createCharacter, createScene } from "asdtoon";

type Point = { x: number; y: number };
type Stroke = readonly [Point, Point];
export type Board = readonly [Stroke, Stroke];
export const board: Board = [
  [
    { x: 0, y: 0 },
    { x: 20, y: 0 },
  ],
  [
    { x: 30, y: 10 },
    { x: 30, y: 25 },
  ],
];
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: Point, b: Point, u: number) => ({
  x: a.x + (b.x - a.x) * u,
  y: a.y + (b.y - a.y) * u,
});

export function sample(t: number, strokes = board) {
  const progress = [clamp(t), clamp(t - 1.5)];
  const prefixes = strokes.map(([start, end], i) => {
    const dx = end.x - start.x,
      dy = end.y - start.y;
    return {
      start,
      end: mix(start, end, progress[i]),
      length: Math.hypot(dx, dy) * progress[i],
      angle: Math.atan2(dy, dx),
    };
  });
  const [a, b] = prefixes;
  const u = clamp(2 * (t - 1)),
    turn = u * u * (3 - 2 * u);
  const tip = mix(a.end, b.end, turn);
  const delta = b.angle - a.angle;
  const rad = a.angle + turn * Math.atan2(Math.sin(delta), Math.cos(delta));
  return {
    tip,
    angle: (rad * 180) / Math.PI,
    prefixes,
    progress,
    contact: t < 1 ? "A" : t < 1.5 ? "lifted" : t < 2.5 ? "B" : "complete",
    grip: { x: tip.x + 4 * Math.cos(rad), y: tip.y + 4 * Math.sin(rad) },
  };
}

export function spatialScene(strokes = board) {
  const score = (t: number) => sample(t, strokes);
  const hand = createCharacter({
    bones: {
      head: { y: -10 },
      arm: { x: -15 },
      fore: { parent: "arm", x: 32 },
      end: { parent: "fore", x: 32 },
    },
    chains: { link: { upper: "arm", lower: "fore", end: "end" } },
    sockets: { grip: { bone: "end" } },
  });
  const observer = createCharacter({ bones: { head: { x: 54, y: 18 } } });
  const tip = (t: number) => score(t).tip;
  hand
    .at(0)
    .reach("link", (t) => score(t).grip, { duration: 0 })
    .lookAt(tip, { duration: 0 });
  observer.at(0).lookAt(tip, { duration: 0 });
  hand.at(2.5).release("link", { duration: 0.3 });
  observer.at(2.5).nod();
  observer.attach("eye", {
    anchor: "head",
    art: (s) =>
      `<circle r="5" fill="silver"/><circle cx="${2 * s.pose.gazeX}" cy="${2 * s.pose.gazeY}" r="1"/>`,
  });
  hand.attach("fingers", { anchor: "grip", art: '<circle r="2" fill="tan"/>' });
  hand.attach("ribbon", {
    anchor: "grip",
    orientation: "gravity",
    swing: {},
    art: '<path stroke="blue" d="M0 0v8"/>',
  });
  const scene = createScene({ width: 65, height: 40 }).add(
    hand,
    observer,
    ({ time }) => {
      const { tip, angle, prefixes, contact } = score(time);
      const ink = prefixes
        .map(
          ({ start, end, length }) =>
            `M${start.x} ${start.y}` + (length > 0 ? `L${end.x} ${end.y}` : ""),
        )
        .join(" ");
      const shadow =
        contact === "lifted" || contact === "complete"
          ? `<ellipse cx="${tip.x}" cy="${tip.y + 2}" rx="3" ry="1" fill="silver"/>`
          : "";
      return `<path stroke="black" d="${ink}"/>${shadow}<path stroke="red" transform="translate(${tip.x} ${tip.y}) rotate(${angle})" d="M0 0h6"/>`;
    },
  );
  return { scene, hand, observer, score };
}
