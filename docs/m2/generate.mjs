import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { createScene, createCharacter, frames } from "asdtoon";
import { sheet, overlay } from "asdtoon/debug";
import { actor } from "../m1/recipe.mts";
import { createBaseline, checkBaseline } from "./fixtures.mjs";
import { sample } from "./samples.mjs";
import { comparePosition } from "./motion.ts";
import { checkGeometry } from "./geometry.ts";

const directory = process.env.ASDTOON_OUTPUT_DIR ?? "output/m2";
// Explicit destinations are exclusively claimed by one run.
mkdirSync(directory, { recursive: process.env.ASDTOON_OUTPUT_DIR === undefined });
const save = (name, text) => writeFileSync(`${directory}/${name}`, text);
const json = (name, data) => save(name, JSON.stringify(data, null, 2) + "\n");
const baseline = createBaseline();
checkBaseline(baseline);
const orbFrames = [0, 59, 60, 61, 90, 119, 120, 121, 179, 180, 181];
const contactFrames = [14, 15, 16, 44, 45, 46, 59, 60, 61];
for (const boundary of [60, 120])
  for (const offset of [-1, 0, 1])
    assert.ok(orbFrames.includes(boundary + offset));
const reverse = process.argv.includes("--reverse");
const order = (fs) => (reverse ? fs.toReversed() : fs);
function grids(name, scene, actors, selected) {
  const columns = 3,
    rows = Math.ceil(selected.length / columns);
  // An empty named group makes the public sheet's ID namespace observable.
  scene.add('<g id="cell"/>');
  for (const mode of ["clean", "annotated"]) {
    if (mode === "annotated")
      scene.add(({ time }) => actors.map((a) => overlay(a, time)).join(""));
    const render = (fs) =>
      sheet(
        scene,
        fs.map((f) => frames(f)),
        columns,
      );
    const fs = order(selected),
      svg = render(fs);
    const { width, height } = scene.options;
    assert.ok(
      svg.startsWith(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${columns * width}" height="${rows * height}">`,
      ),
    );
    function cells(text, sequence) {
      const matches = [
        ...text.matchAll(
          /<svg xmlns="http:\/\/www.w3.org\/2000\/svg" xmlns:xlink=.*?<\/svg>/gs,
        ),
      ];
      assert.equal(matches.length, sequence.length);
      return new Map(
        matches.map(([cell], i) => {
          assert.ok(
            cell.includes(`width="${width}" height="${height}" viewBox=`),
          );
          assert.match(cell, new RegExp(`id="sample${i}asd\\d+_cell"`));
          if (mode === "clean") assert.doesNotMatch(cell, /<text\b/);
          else if (name === "orb")
            for (const [label, p] of Object.entries(
              actor.evaluate(frames(sequence[i])).points,
            )) {
              assert.ok(
                cell.includes(
                  `<text x="${p.x + 5}" y="${p.y}" font-size="12">${label}</text>`,
                ),
              );
            }
          return [sequence[i], cell.replaceAll(`sample${i}asd`, "asd")];
        }),
      );
    }
    assert.deepEqual(
      cells(svg, fs),
      cells(render(fs.toReversed()), fs.toReversed()),
    );
    save(`${name}-${mode}.svg`, svg);
  }
}
const points = (fs) =>
  fs.map((frame) => ({ frame, ...actor.evaluate(frames(frame)).points.rim }));
const trail = points(order(orbFrames)).sort((a, b) => a.frame - b.frame);
assert.deepEqual(
  trail,
  points(order(orbFrames).toReversed()).sort((a, b) => a.frame - b.frame),
);
const before = trail[0],
  after = trail.find((p) => p.frame === 180);
const delta = { x: after.x - before.x, y: after.y - before.y };
assert.deepEqual(
  [before, after, delta],
  [
    { frame: 0, x: 54, y: 30 },
    { frame: 180, x: 40, y: 44 },
    { x: -14, y: 14 },
  ],
);
const vertices = trail.map((p) => `${p.x},${p.y}`).join(" ");
save(
  "trail.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="80"><polyline fill="none" stroke="black" points="${vertices}"/></svg>`,
);
const contacts = (fs) =>
  fs.flatMap((f) =>
    sample(baseline, f).filter(
      (r) =>
        r.fixture === "interaction" &&
        ["center", "gaze:0", "handL:error", "point:handL"].includes(r.subject),
    ),
  );
const records = contacts(order(contactFrames));
for (const f of contactFrames)
  assert.deepEqual(
    records.filter((r) => r.frame === f),
    contacts([f]),
  );
for (const [frame, x] of [
  [15, 172.5],
  [45, 177.5],
  [60, 180],
]) {
  const rows = records.filter((r) => r.frame === frame);
  for (const r of rows.filter((r) => ["center", "gaze:0"].includes(r.subject)))
    assert.deepEqual(r.value, { x, y: 154 });
  assert.ok(rows.find((r) => r.subject === "handL:error").value < 1);
}
const angle = (frame) => ({
  frame,
  value: actor.evaluate(frames(frame)).pose["orb.angle"] ?? 0,
});
const startAngle = angle(before.frame),
  endAngle = angle(after.frame);
const poseDelta = {
  subject: "channel:orb.angle",
  units: "degrees",
  before: startAngle,
  after: endAngle,
  delta: endAngle.value - startAngle.value,
};
assert.equal(poseDelta.delta, 90);
json("samples.json", {
  fps: 60,
  cellFrames: { orb: order(orbFrames), contact: order(contactFrames) },
  actor: "orb",
  subject: "socket:rim",
  units: "scene units",
  trail,
  before,
  after,
  delta,
  poseDelta,
  contacts: records,
});
grids(
  "orb",
  createScene({ width: 100, height: 80, fps: 60 }).add(actor),
  [actor],
  orbFrames,
);
grids(
  "contact",
  baseline.interaction,
  [baseline.human, baseline.round],
  contactFrames,
);

const hub = () => createCharacter({ bones: { hub: {} } });
const jump = hub(),
  loop = hub();
jump.at(frames(30)).pose({ x: 80 }, { duration: 0 });
loop.at(0).pose({ x: 60 }, { duration: 1, ease: (t) => t });
loop.at(1).pose({ x: 0 }, { duration: 0 });
const policy = { subject: "hub", steps: [{ frames: [29, 30], maximum: 10 }] };
const overflow = createCharacter({
  bones: { hub: { scale: 1e200 } },
  sockets: { tip: { bone: "hub", point: { x: 1e200, y: 0 } } },
  parts: { marker: { bone: "tip", art: '<circle r="1"/>' } },
});
const geometry = checkGeometry("overflow", overflow, 0);
assert.deepEqual(
  geometry.map((r) => [r.code, r.subject, r.component]),
  [
    ["invalid_point", "tip", "x"],
    ["invalid_transform", "marker", "e"],
  ],
);
// Non-finite numbers would turn into null on serialization.
assert.deepEqual(JSON.parse(JSON.stringify(geometry)), geometry);
const diagnostics = [
  ...geometry,
  ...comparePosition("lead", jump, policy),
  ...comparePosition("lead", jump, {
    ...policy,
    cuts: [{ actor: "lead", frame: 30, subject: "hub", channel: "position" }],
  }),
  ...comparePosition("loop", loop, {
    subject: "hub",
    loop: {
      start: 0,
      endExclusive: 60,
      endpointTolerance: 0.01,
      maximumStep: 1,
    },
  }),
];
assert.deepEqual(
  diagnostics.slice(geometry.length).map((r) => r.code),
  ["motion_jump", "intentional_cut", "loop_boundary"],
);
assert.deepEqual(
  diagnostics.slice(geometry.length).map((r) => Math.round(r.observed)),
  [80, 80, 59],
);
json("diagnostics.json", diagnostics);
