import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import assert from "node:assert/strict";
import test from "node:test";
import { spatialScene, board } from "../examples/spatial-score.js";
import { sheet, times } from "../examples/spatial-sheet.js";

function record(f: ReturnType<typeof spatialScene>, t: number) {
  const svg = f.scene.renderSVG(t),
    h = f.hand.inspect(t);
  const placement =
    /stroke="red" transform="translate\(([^ ]+) ([^)]+)\) rotate\(([^)]+)\)" d="M0 0h6"/.exec(
      svg,
    );
  assert.ok(placement);
  const [x, y, angle] = placement.slice(1).map(Number),
    r = (angle * Math.PI) / 180;
  for (const actor of [h, f.observer.inspect(t)])
    assert.deepEqual(actor.looks[0].target, { x, y });
  const grip = h.state.points.grip;
  if (t <= 2.5)
    assert.ok(
      Math.hypot(grip.x - x - 4 * Math.cos(r), grip.y - y - 4 * Math.sin(r)) <
        0.01,
    );
  return { svg, grip, swing: h.matrices.ribbon, x, y, angle };
}

test("two independent prefixes, contact boundaries and seekable constraints", () => {
  const f = spatialScene(),
    reused = spatialScene(),
    expected = times.map((t) => record(f, t));
  const phases = [
    "A",
    "A",
    "A",
    "lifted",
    "lifted",
    "lifted",
    "lifted",
    "B",
    "B",
    "B",
    "B",
    "complete",
    "complete",
  ];
  const page = sheet();
  times.forEach((t, i) => {
    assert.equal(f.score(t).contact, phases[i]);
    assert.ok(page.includes(`${t.toFixed(4)} s: ${phases[i]}`));
    assert.ok(
      page.includes(
        f.scene
          .renderSVG(t, { width: 130, height: 65 }, `f${i}`)
          .replace('viewBox="0 0 65 40"', 'viewBox="-8 -8 81 56"'),
      ),
    );
    const j = (7 * i) % 13;
    assert.deepEqual(record(reused, times[j]), expected[j]);
    assert.deepEqual(record(spatialScene(), times[j]), expected[j]);
  });
  for (const [i, b] of [
    [5, 0],
    [9, 7.5],
    [11, 15],
    [12, 15],
  ]) {
    assert.deepEqual(
      f.score(times[i]).prefixes.map((p) => p.length),
      [20, b],
    );
    assert.ok(
      expected[i].svg.includes(
        `d="M0 0L20 0 M30 10${b ? `L30 ${10 + b}` : ""}"`,
      ),
    );
    if (i >= 11) assert.deepEqual([expected[i].x, expected[i].y], [30, 25]);
  }
  assert.deepEqual(
    [expected[5].x, expected[5].y, expected[5].angle],
    [25, 5, 45],
  );
  assert.ok(Math.abs(expected[5].swing[1]) > 0.001);
});
test("editing one endpoint updates ink, pencil, gaze and solved grip", () => {
  const f = spatialScene([board[0], [board[1][0], { x: 38, y: 22 }]]);
  const { x, y, angle, svg } = record(f, 2);
  assert.deepEqual([x, y], [34, 16]);
  assert.ok(Math.abs(angle - (Math.atan2(12, 8) * 180) / Math.PI) < 1e-9);
  assert.ok(svg.includes('d="M0 0L20 0 M30 10L34 16"'));
});

test("cold completion seeks hold the pencil and ink while the actors release and react", () => {
  for (const t of [2.65, 4]) {
    const f = spatialScene();
    const { svg, x, y, angle } = record(f, t);
    assert.deepEqual([x, y, angle], [30, 25, 90]);
    assert.ok(svg.includes('d="M0 0L20 0 M30 10L30 25"'));
    const { goals } = f.hand.inspect(t);
    const headY = f.observer.inspect(t).state.pose["head.y"];
    if (t === 2.65) {
      assert.ok(Math.abs(goals[0].weight - 0.5) < 1e-9);
      assert.ok(headY < 18);
    } else {
      assert.equal(goals.length, 0);
      assert.equal(headY, 18);
    }
  }
});

function runExample(name: string) {
  const root = new URL("../", import.meta.url);
  return promisify(execFile)(
    process.execPath,
    [
      "--import",
      import.meta.resolve("tsx"),
      fileURLToPath(new URL(`examples/${name}.ts`, root)),
    ],
    { cwd: root, encoding: "utf8", timeout: 60_000, killSignal: "SIGKILL" },
  );
}

test("documented sheet command emits padded SVG cells", async () => {
  const { stdout: svg } = await runExample("spatial-sheet");
  assert.equal(svg, sheet() + "\n");
  assert.equal(svg.match(/viewBox="-8 -8 81 56"/g)?.length, times.length);
});

test("failed sheet invocation identifies the command and loader error", async () => {
  await assert.rejects(runExample("nonexistent-sheet"), (err: Error) => {
    assert.match(
      err.message,
      /Command failed: .*--import .*nonexistent-sheet\.ts/,
    );
    assert.match(err.message, /ERR_MODULE_NOT_FOUND/);
    return true;
  });
});
