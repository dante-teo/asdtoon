import { frames, seconds } from "asdtoon";

// Scene IDs follow fixtures.mjs; actor identity is independent of draw order.
export function sample(b, frame) {
  const rows = [];
  const fixtures = [
    ["orbs", { round: b.round, twin: b.twin }],
    ["cat", { cat: b.cat }],
    ["interaction", { human: b.human, round: b.round }],
    ["events", { live: b.live }],
    ["geometry", { hinge: b.hinge }],
    ["contours", { morph: b.morph.actor }],
  ];
  for (const [i, [fixture, actors]] of fixtures.entries()) {
    const scene = b.scenes[i],
      fps = scene.fps,
      time = seconds(frames(frame), fps);
    for (const [actor, instance] of Object.entries(actors)) {
      const add = (subject, units, value) =>
        rows.push({ fixture, actor, subject, frame, fps, units, value });
      const inspection = instance.inspect(time);
      const { state } = inspection;
      for (const [name, { x, y }] of Object.entries(state.points))
        add(`point:${name}`, "scene", { x, y });
      for (const [name, v] of Object.entries(state.pose))
        add(
          `channel:${name}`,
          /(^|\.)(x|y)$/.test(name)
            ? "scene"
            : /(^tilt$|(^|\.)angle$)/.test(name)
              ? "degrees"
              : "unitless",
          v,
        );
      for (const [name, matrix] of Object.entries(state.world))
        add(`bone:${name}`, "affine", matrix);
      for (const [name, m] of Object.entries(inspection.matrices))
        add(`binding:${name}`, "affine", m);
      inspection.looks.forEach(({ target }, k) =>
        add(`gaze:${k}`, "scene", target),
      );
      if (fixture === "interaction" && actor === "human") {
        const p = propCenter(scene.renderSVG(frames(frame))),
          h = state.points.handL;
        rows.push({
          fixture,
          actor: "prop",
          subject: "center",
          frame,
          fps,
          units: "scene",
          value: p,
        });
        add("handL:error", "scene", Math.hypot(h.x - p.x, h.y - p.y));
      }
    }
  }
  // JSON has only one representation of zero. Normalize at the measurement boundary.
  return rows.map((row) => ({ ...row, value: normalize(row.value) }));
}

function normalize(v) {
  if (Array.isArray(v)) return v.map(normalize);
  if (v !== null && typeof v === "object")
    return Object.fromEntries(
      Object.entries(v).map(([k, n]) => [k, normalize(n)]),
    );
  if (!Number.isFinite(v)) throw Error("Expected finite numeric measurement");
  return v === 0 ? 0 : v;
}

// The fixture draws one untransformed radius-4 circle with explicit cx and cy.
function propCenter(svg) {
  const circles = [...svg.matchAll(/<circle\b[^>]*>/g)]
    .map(([tag]) =>
      Object.fromEntries(
        [...tag.matchAll(/\s(\w+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
      ),
    )
    .filter(
      ({ r, cx, cy }) => r === "4" && cx !== undefined && cy !== undefined,
    );
  if (circles.length !== 1) throw Error("Expected one interaction prop");
  return { x: Number(circles[0].cx), y: Number(circles[0].cy) };
}
