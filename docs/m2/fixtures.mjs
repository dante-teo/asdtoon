import assert from "node:assert/strict";
import {
  createCharacter as actor,
  createScene,
  frames,
  humanoidRig,
  rect,
  shirt,
} from "asdtoon";
import { fixture, geometryActor } from "../../examples/geometry.ts";
import { contourFixture } from "../../examples/contours.ts";

export function createBaseline() {
  const scene = (...items) =>
    createScene({ width: 320, height: 260, fps: 60 }).add(...items);
  const body = '<circle r="27" fill="plum"/>';
  const design = {
    gaze: { bone: "orb" },
    bones: { orb: { x: 60, y: 70 }, palm: { x: 97, y: 80 } },
    parts: {
      body: { bone: "orb", art: body },
      hand: { bone: "palm", art: '<circle r="5"/>' },
    },
  };
  const round = actor(design), twin = actor(design);
  round.at(0).pose({ "palm.x": 120 }, { duration: 1 });
  round.attach("bun", {
    anchor: "orb",
    offset: { y: -27 },
    art: '<circle r="8" fill="purple"/>',
  });
  round.attach("ribbon", {
    anchor: "orb",
    offset: { x: 7, y: -24 },
    art: '<path d="M0 0l8 2-3 8Z"/>',
  });
  const orbs = scene(round, twin);
  const cat = actor({
    bones: { back: { x: 50, y: 50 } },
    parts: { back: { bone: "back", art: '<ellipse rx="25" ry="12"/>' } },
  });
  for (const [i, x] of [-20, -12, 12, 20].entries()) {
    cat.attach("leg" + i, {
      anchor: "back",
      offset: { x, y: 8 },
      art: '<rect width="3" height="12"/>',
    });
  }
  for (const [name, x] of [["ear", 18], ["tail", -22]]) {
    cat.attach(name, {
      anchor: "back",
      offset: { x },
      swing: {},
      art: '<ellipse rx="3" ry="9"/>',
    });
  }
  cat.at(0).pose({ x: 35 }, { duration: 1 });
  const human = actor(humanoidRig());
  human.wear(
    shirt({
      torso: rect({ x: -48, y: -95, width: 96, height: 100 }),
      fill: "teal",
      skin: "gray",
      outline: { color: "black", width: 2 },
    }),
  );
  human.at(0).pose({ x: 140, y: 220 }, { duration: 0 });
  const target = (t) => ({ x: 170 + 10 * Math.min(1, t), y: 154 });
  human.at(0).reach("armL", target, { duration: 0 }).lookAt(target);
  round.at(0).lookAt(target);
  const interaction = scene(
    human,
    round,
    ({ time }) => `<circle cx="${target(time).x}" cy="154" r="4"/>`,
  );
  const events = [[.25, 1], [.75, 0]];
  function replay() {
    const a = actor(design);
    for (const [t, v] of events) a.at(t).pose({ alert: v }, { duration: 0 });
    return a;
  }
  const live = replay();
  const hinge = geometryActor();
  const morph = contourFixture();
  const scenes = [
    orbs,
    scene(cat),
    interaction,
    scene(live),
    fixture(hinge),
    morph.scene,
  ];
  return { scene, round, twin, cat, human, interaction, live, replay, target, hinge, morph, scenes };
}

export function checkBaseline({ scene, round, twin, cat, human, interaction, live, replay, scenes }) {
  assert.equal(twin.evaluate(1).points.palm.x, 97);
  assert.equal(round.evaluate(1).points.palm.x, 120);
  assert.equal(round.inspect(1).matrices.hand[4], 120);
  for (const [time, x] of [[0, 97], [1, 120]]) {
    const svg = scene(round).renderSVG(time);
    assert.ok(svg.includes('<circle r="27" fill="plum"/>'));
    assert.ok(
      svg.includes(`<g transform="matrix(1 0 0 1 ${x} 80)"><circle r="5"/></g>`),
    );
  }

  assert.notEqual(cat.inspect(.5).matrices.tail[1], 0);

  for (const [time, x] of [[.25, 172.5], [.75, 177.5], [1, 180]]) {
    const expected = { x, y: 154 };
    assert.ok(
      interaction.renderSVG(time).includes(`<circle cx="${x}" cy="154" r="4"/>`),
    );
    const hand = human.evaluate(time).points.handL;
    assert.ok(Math.hypot(hand.x - x, hand.y - 154) < 1);
    for (const a of [human, round]) {
      assert.deepEqual(a.inspect(time).looks.map((c) => c.target), [expected]);
    }
  }
  assert.ok(!twin.inspect(1).order.includes("bun"));
  assert.match(interaction.renderSVG(1), /teal/);

  assert.deepEqual(
    [.24, .25, .74, .75].map((t) => live.evaluate(t).pose.alert ?? 0),
    [0, 1, 1, 0],
  );
  assert.deepEqual(replay().evaluate(.5), live.evaluate(.5));
  for (const s of scenes) {
    const snapshot = (i) => [s.evaluate(frames(i)), s.renderSVG(frames(i))];
    const base = Array.from({ length: 61 }, (_, i) => snapshot(i));
    for (let i = 0; i < 61; i++) {
      assert.deepEqual(snapshot((i * 17) % 61), base[(i * 17) % 61]);
    }
    assert.deepEqual(snapshot(60), base[60]);
  }
  function near(value, expected) {
    assert.ok(Math.abs(value - expected) < 1e-8, `${value} != ${expected}`);
  }
  for (const [time, angle] of [[.5, -32.5], [1, -65]]) {
    const { base, hinge, tip } = scenes[4].evaluate(time).actors[0].points;
    const ax = hinge.x - base.x,
      ay = hinge.y - base.y,
      bx = tip.x - hinge.x,
      by = tip.y - hinge.y;
    near(Math.hypot(ax, ay), 52);
    near(Math.hypot(bx, by), 52);
    near(Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180 / Math.PI, angle);
  }
  for (const [time, radii] of [[.8, [42.128, 8.2, 5.8]], [1.6, [42, 9, 9]]]) {
    const svg = scenes[5].renderSVG(time);
    const paths = [...svg.matchAll(/ d="M([^ ]+) ([^C]+)C/g)];
    assert.equal(paths.length, 3);
    // Sample 6/60 is halfway along the first pentagon edge (not on its circumcircle).
    const edge = [
      21 * (1 + Math.cos(2 * Math.PI / 5)),
      21 * Math.sin(2 * Math.PI / 5),
    ];
    const endpoint = svg.match(/ d="([^"]+)"/)[1].split("C")[6].trim().split(
      /\s+/,
    ).slice(-2).map(Number);
    const theta = Math.PI / 5;
    const expected = time === 1.6 ? edge : [
      34 * Math.cos(theta) * (1 + .48 * .4 - .2) + .2 * edge[0],
      34 * Math.sin(theta) * (1 - .48 * .3 - .2) + .2 * edge[1],
    ];
    endpoint.forEach((v, i) => near(v, expected[i]));
    paths.forEach((m, i) => {
      near(Number(m[1]), radii[i]);
      near(Number(m[2]), 0);
    });
  }
}
