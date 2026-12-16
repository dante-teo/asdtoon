import {
  apply,
  createScene,
  evaluate,
  type Matrix,
  multiply,
  placed,
  type Point,
  type State,
  transform,
} from "asdtoon";

const boundary = 3;
const second = { x: 12, y: 2 };
const grip = { x: 2, y: 1 };
const rig = {
  bones: { hand: { pivot: grip } },
  sockets: { grip: { bone: "hand", point: grip } },
};
function hand(
  position: Point,
  angle: number,
  scaleX: number,
  scaleY: number,
  t: number,
) {
  return evaluate(rig, { ...position, angle, scaleX, scaleY }, t);
}
function socket(s: State): Matrix {
  return multiply(s.world.hand, transform(grip.x, grip.y));
}
function inverse([a, b, c, d, e, f]: Matrix): Matrix {
  const det = a * d - b * c;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-12) {
    throw Error("Singular incoming grip basis");
  }
  return [
    d / det,
    -b / det,
    -c / det,
    a / det,
    (c * f - d * e) / det,
    (b * e - a * f) / det,
  ];
}
export function handoff(
  { incomingScale = 0.8, departure = 12, retreat = 9 } = {},
) {
  const A = (t: number) =>
    hand(
      {
        x: 60 + 2 * Math.min(t, boundary) + retreat * Math.max(0, t - boundary),
        y: 42,
      },
      20,
      -1.6,
      0.7,
      t,
    );
  const outgoing = (t: number) => socket(A(t));
  const P = outgoing(boundary);
  const contact = apply(P, second);
  const takeover = (t: number) =>
    hand(
      {
        x: contact.x - departure * (t - boundary),
        y: contact.y + 4 * (t - boundary),
      },
      -30 + 15 * (t - boundary),
      incomingScale,
      1.4,
      t,
    );
  const offset = multiply(inverse(socket(takeover(boundary))), P);
  const incoming = (t: number) => multiply(socket(takeover(t)), offset);
  const B = (t: number) => {
    if (t >= boundary) return takeover(t);
    const target = apply(outgoing(t), second);
    return hand(
      { x: target.x, y: target.y + 6 * (boundary - t) },
      -30,
      incomingScale,
      1.4,
      t,
    );
  };
  const sample = (t: number) =>
    t < boundary
      ? { owner: "A", matrix: outgoing(t) }
      : { owner: "B", matrix: incoming(t) };
  const marker = (s: State, color: string) =>
    placed(socket(s), `<circle r="3" fill="${color}"/>`);
  const scene = createScene({ width: 120, height: 80 }).add(
    ({ time }) => marker(A(time), "teal"),
    ({ time }) => marker(B(time), "plum"),
    ({ time }) =>
      placed(
        sample(time).matrix,
        `<path data-key="1" d="M0 0L${second.x} ${second.y}v3" fill="none" stroke="black"/>`,
      ),
  );
  return { A, B, outgoing, incoming, second: { ...second }, sample, scene };
}
