import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { createCharacter, createScene, type State } from "asdtoon";
import { checkSeeking, contactSheet } from "./runtime.js";

const ink = "#302443";

function portrait({ pose }: State, refined: boolean) {
  const shift = 9 * (pose.turn ?? 0);
  const eye = 5 - 4 * (pose.blink ?? 0);
  const bend = 9 * (pose.smile ?? 0) - 3;
  const tip = -7 + shift * 0.7;
  const fringe = refined
    ? `<path d="M-32 -8 Q${tip - 9} -33 23 -23 Q${tip + 15} -10 ${tip} -8 L${tip + 2} -15 Q-24 -5 -32 -8" fill="#65416b"/>
       <path d="M-22 -16 Q${tip} -25 11 -23" fill="none" stroke="#b47889" stroke-width="2"/>`
    : "";
  return `<g fill="${ink}">
    <circle cx="-19" cy="-29" r="14"/>
    <circle r="35"/>
    <path d="M-24 50 Q-23 21 0 21 Q23 21 24 50" fill="#187875"/>
    ${refined ? '<path d="M-18 32 L0 44 18 32 13 26H-13Z" fill="#ffba46"/>' : ""}
    <ellipse cy="5" rx="30" ry="27" fill="#ffba87"/>
    <path d="M-33 -4 Q-13 -9 5 -19 Q23 -17 32 0 Q30 -33 0 -33 Q-30 -33 -33 -4"/>
    ${fringe}
    <g transform="translate(${shift} 5)">
      <ellipse cx="-12" rx="3" ry="${eye}"/>
      <ellipse cx="12" rx="3" ry="${eye}"/>
      <path d="M-6 10 Q0 ${10 + bend} 6 10" fill="none" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
    </g>
  </g>`;
}

function reed({ pose }: State) {
  const x = (h: number) => 28 * (pose.wind ?? 0) * h * h;
  return `<path d="M-4 38 Q${x(0.5) - 6} 4 ${x(1)} -30 Q${x(0.5) + 6} 4 4 38Z" fill="#187875"/>
    <ellipse cx="${x(1)}" cy="-30" rx="6" ry="11" fill="#ad4836"/>
    <path d="M-36 38H36" stroke="#589ead" stroke-width="4"/>`;
}

function study(subject: "plain" | "refined" | "reed") {
  const actor = createCharacter(
    {
      bones: { root: { x: 50, y: 50 } },
      parts: {
        drawing: {
          bone: "root",
          art:
            subject === "reed"
              ? reed
              : (s: State) => portrait(s, subject === "refined"),
        },
      },
    },
    { fps: 24 },
  );
  if (subject === "reed") {
    actor.at(0).pose({ wind: -1 }, { duration: 0 });
    actor.at(0).pose({ wind: 1 }, { duration: 1 });
  } else {
    actor.at(0).pose({ turn: -1 }, { duration: 0 });
    actor.at(0).pose({ turn: 1, smile: 1, "root.x": 58 }, { duration: 1 });
    actor.at(0.4).pose({ blink: 1 }, { duration: 0.1 });
    actor.at(0.5).pose({ blink: 0 }, { duration: 0.1 });
  }
  const scene = createScene({
    width: 100,
    height: 100,
    fps: 24,
    background: "#fff1d7",
  }).add(actor);
  return { actor, scene };
}

const plain = study("plain"),
  refined = study("refined"),
  plant = study("reed");
const times = Array.from({ length: 25 }, (_, i) => i / 24);
checkSeeking(times, (t) => {
  const before = plain.actor.inspect(t),
    after = refined.actor.inspect(t);
  assert.deepEqual(after.state.pose, before.state.pose);
  assert.deepEqual(after.matrices, before.matrices);
  assert.deepEqual(after.order, before.order);
  return [plain, refined, plant].map(({ scene }) => scene.renderSVG(t));
});
assert.notEqual(plain.scene.renderSVG(0), refined.scene.renderSVG(0));
for (const [time, expectedTip] of [
  [0, -13.3],
  [1, -0.7],
] as const) {
  const drawing = portrait(refined.actor.inspect(time).state, true);
  const lock =
    /d="M-32 -8 Q\S+ -33 23 -23 Q\S+ -10 (\S+) -8 L\S+ -15 Q-24 -5 -32 -8"/.exec(
      drawing,
    );
  assert(lock, `missing fringe or shifted anchors at ${time}s`);
  assert(
    Math.abs(Number(lock[1]) - expectedTip) < 1e-9,
    `fringe tip at ${time}s`,
  );
}
assert.equal(refined.actor.inspect(0.5).state.pose.blink, 1);
assert.notEqual(plant.scene.renderSVG(0), plant.scene.renderSVG(1));
mkdirSync("output", { recursive: true });
for (const [name, { scene }] of Object.entries({
  plain,
  refined,
  reed: plant,
})) {
  writeFileSync(
    `output/${name}.png`,
    contactSheet(scene, [0, 0.25, 0.5, 0.75, 1], 5),
  );
}
