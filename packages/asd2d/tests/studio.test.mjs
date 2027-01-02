import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  rmSync,
  readdirSync,
  symlinkSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
import {
  init,
  add,
  loadProject,
  inspect,
  pack,
  prepare,
  render,
  verify,
  live,
  prune,
} from "asd2d/studio";
import { Resvg } from "@resvg/resvg-js";
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "asd2d-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return init(join(dir, "Test.asd2d")).root;
}
test("metadata stays inert, closure follows shared assets, pack refuses links and cycles", (t) => {
  const root = fixture(t);
  const sentinel = join(root, "touch");
  writeFileSync(join(root, "shots/hello/move.ts"), "throw Error('no')");
  add(root, "rig", "body");
  add(root, "character", "star", { uses: ["rig:body"] });
  add(root, "shot", "cameo", { uses: ["character:star"] });
  const p = loadProject(root);
  assert.deepEqual(inspect(p, "rig:body").consumers, [
    "character:star",
    "shot:cameo",
  ]);
  assert.equal(existsSync(sentinel), false);
  const copy = pack(p, root + ".copy.asd2d");
  assert.deepEqual(inspect(loadProject(copy.out)), inspect(p));
  symlinkSync("project.json", sentinel);
  assert.throws(() => pack(p, root + ".link.asd2d"), /regular/);
  writeFileSync(
    join(root, "rigs/body/rig.json"),
    JSON.stringify({
      id: "body",
      source: "index.ts",
      uses: ["character:star"],
    }),
  );
  assert.throws(() => loadProject(root), /cycle/);
});
test("frame identity survives arbitrary order, scale, corruption and a one-frame edit", async (t) => {
  const root = fixture(t);
  const file = join(root, "shots/hello/shot.json");
  writeFileSync(
    file,
    JSON.stringify({
      id: "hello",
      scene: "scene:main",
      type: "video",
      start: 8,
      end: 10,
      script: "move.ts",
    }),
  );
  const p = loadProject(root);
  const { sample } = await prepare(p, "hello");
  assert.match(sample(10), /cx="800"/);
  assert.match(sample(8), /cx="160"/);
  assert.throws(() => sample(7));
  const a = await render(p, "hello");
  assert.equal(verify(a.manifest).frames, 3);
  const b = await render(p, "hello", { frames: [10, 8] });
  assert.equal(b.performance.reused, 2);
  assert.equal(b.timings[0].sha256, a.timings[2].sha256);
  const script = join(root, "shots/hello/move.ts");
  writeFileSync(
    script,
    readFileSync(script, "utf8").replace(
      "#eb6140",
      '${t===0.5?"red":"#eb6140"}',
    ),
  );
  assert.equal((await render(p, "hello")).performance.reused, 2);
  const cache = root + ".cache";
  for (const name of readdirSync(cache).filter((n) => n.endsWith(".png")))
    writeFileSync(join(cache, name), "corrupt");
  assert.equal((await render(p, "hello")).performance.reused, 0);
  assert.equal((await render(p, "hello", { scale: 50 })).width, 480);
  assert.ok(prune(p).files >= 3);
  prune(p, true);
  assert.equal(prune(p).files, 0);
  assert.equal(verify(a.manifest).valid, true);
  writeFileSync(join(a.dir, "0000009.png"), "bad");
  assert.throws(() => verify(a.manifest), /integrity/);
  await assert.rejects(
    render(p, "hello", { out: join(root, "out") }),
    /outside/,
  );
});
test("SDK character is transparent, deterministic and composable with numbered plates", async (t) => {
  const root = fixture(t);
  const out = pack(
    loadProject("examples/Signal.asd2d"),
    root + ".signal.asd2d",
  ).out;
  const p = loadProject(out);
  const { sample } = await prepare(p, "welcome");
  const reference = sample(24);
  assert.notEqual(reference, sample(1));
  assert.equal(reference, sample(24));
  const pixels = new Resvg(reference).render().pixels;
  assert.equal(pixels[3], 0);
  assert.equal(pixels[(180 * 720 + 195) * 4 + 3], 255);
  const result = await render(p, "welcome", {
    frames: [23, 24],
    opencut: true,
  });
  assert.ok(existsSync(join(result.dir, "edit.sequence.ts")));
  assert.ok(existsSync(join(result.dir, "assets/f24.json")));
  const file = join(out, "shots/welcome/shot.json");
  writeFileSync(
    file,
    JSON.stringify({
      id: "welcome",
      scene: "scene:deck",
      type: "video",
      start: 23,
      end: 24,
    }),
  );
  const composite = await render(loadProject(out), "welcome", {
    plate: result.manifest,
  });
  assert.equal(verify(composite.manifest).frames, 2);
  assert.notEqual(composite.timings[1].sha256, result.timings[1].sha256);
  writeFileSync(join(result.dir, "0000024.png"), "bad");
  await assert.rejects(
    render(loadProject(out), "welcome", {
      plate: result.manifest,
      frames: [24],
    }),
    /Plate integrity/,
  );
});
test("CLI reserves stdout for JSON and stderr for progress", (t) => {
  const root = fixture(t);
  const run = (...args) =>
    spawnSync(process.execPath, ["dist/cli.js", ...args, "--json"], {
      encoding: "utf8",
    });
  const result = run(
    "render",
    root,
    "--shot",
    "hello",
    "--frame",
    "12",
    "--progress",
  );
  assert.equal(JSON.parse(result.stdout).start, 12);
  assert.equal(JSON.parse(result.stderr).frame, 12);
  const invalid = run("render", root, "--frame", "0");
  assert.equal(invalid.status, 1);
  assert.match(JSON.parse(invalid.stderr).error, /integer/);
});
test("live scrubbing serves exact pixels and recovers from invalid edits", async (t) => {
  const root = fixture(t);
  const { server, url } = await live(root, "hello");
  t.after(() => server.close());
  const get = (path) => fetch(url + path);
  const state = async () => (await get("/state")).json();
  const frame = async () =>
    Buffer.from(await (await get("/frame/12")).arrayBuffer());
  const original = await frame();
  assert.deepEqual(await frame(), original);
  assert.equal((await get("/frame/49")).status, 400);
  const file = join(root, "shots/hello/move.ts");
  const source = readFileSync(file, "utf8");
  async function edit(text) {
    const { revision } = await state();
    writeFileSync(file, text);
    for (let i = 0; i < 80; i++) {
      await wait(50);
      const next = await state();
      if (next.revision > revision) return next.error;
    }
    throw Error("watcher timed out");
  }
  assert.ok(await edit("export default ("));
  assert.equal(await edit(source.replace("#eb6140", "blue")), "");
  assert.notDeepEqual(await frame(), original);
});
test("import copies the closure once and protects edits, review detects mutable state", async (t) => {
  const { review, importResource } = await import("asd2d/studio");
  const root = fixture(t);
  const lib = loadProject("examples/Signal.asd2d");
  assert.equal(
    importResource(loadProject(root), lib, "character:pilot").refs.length,
    3,
  );
  assert.equal(
    importResource(loadProject(root), lib, "character:pilot").files,
    0,
  );
  writeFileSync(join(root, "props/badge/index.ts"), 'export default ""');
  assert.throws(
    () => importResource(loadProject(root), lib, "character:pilot"),
    /Conflicting/,
  );
  const frames = [1, 3, 5];
  assert.equal(
    (await review(loadProject(root), "hello", { frames })).deterministic,
    true,
  );
  writeFileSync(
    join(root, "shots/hello/move.ts"),
    'let x=0;export default () => ({dot:`<circle cx="${++x*10}" cy="50" r="4"/>`})',
  );
  assert.deepEqual(
    (await review(loadProject(root), "hello", { frames })).failures,
    [1, 5],
  );
});
test("still asset references affect only the frames that use them", async (t) => {
  const root = fixture(t);
  const source = join(root, "icon.svg");
  const icon = (color) =>
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="18" fill="' +
    color +
    '"/></svg>';
  writeFileSync(source, icon("gold"));
  add(root, "asset", "icon", { source });
  writeFileSync(
    join(root, "shots/hello/shot.json"),
    JSON.stringify({
      id: "hello",
      scene: "scene:main",
      type: "still",
      script: "move.ts",
      uses: ["asset:icon"],
    }),
  );
  writeFileSync(
    join(root, "shots/hello/move.ts"),
    'export default ({asset,t,seconds})=>({logo:`<image width="40" height="40" x="${t}" y="${seconds}" xlink:href="${asset("asset:icon")}"/>`})',
  );
  const p = loadProject(root);
  const first = await render(p, "hello");
  assert.equal(first.start, 1);
  assert.equal(first.end, 1);
  writeFileSync(source, icon("blue"));
  assert.equal((await render(p, "hello")).performance.reused, 1);
  writeFileSync(join(root, "assets/icon/icon.svg"), icon("blue"));
  const next = await render(p, "hello");
  assert.notEqual(next.timings[0].sha256, first.timings[0].sha256);
  assert.equal(next.performance.reused, 0);
});
test("invalid resource additions leave the project usable", (t) => {
  const root = fixture(t);
  for (const uses of [
    ["rig:missing"],
    ["shot:hello"],
    ["scene:main", "scene:main"],
  ]) {
    assert.throws(() => add(root, "action", "wave", { uses }));
    assert.equal(existsSync(join(root, "actions/wave")), false);
  }
  assert.throws(() => add(root, "shot", "new", { scene: "missing" }));
  assert.equal(loadProject(root).resources.size, 2);
  assert.deepEqual(prune(loadProject(root)), {
    dryRun: true,
    files: 0,
    bytes: 0,
  });
  assert.equal(existsSync(root + ".cache"), false);
});

test("a scene dependency cannot hide an undeclared character import", async (t) => {
  const root = fixture(t);
  add(root, "prop", "badge");
  add(root, "character", "pilot");
  const manifest = join(root, "characters/pilot/character.json");
  writeFileSync(
    join(root, "characters/pilot/index.ts"),
    'export { default } from "./art.ts"',
  );
  writeFileSync(
    join(root, "characters/pilot/art.ts"),
    'export { default } from "../../props/badge/index.ts"',
  );
  writeFileSync(
    join(root, "scenes/main/scene.json"),
    JSON.stringify({
      id: "main",
      script: "setup.ts",
      uses: ["character:pilot", "prop:badge"],
    }),
  );
  await assert.rejects(
    prepare(loadProject(root), "hello"),
    /prop:badge.*character:pilot/,
  );
  writeFileSync(
    manifest,
    JSON.stringify({ id: "pilot", source: "index.ts", uses: ["prop:badge"] }),
  );
  await prepare(loadProject(root), "hello");
});

test("moving prop masks hide only named parts, including in isolated renders", async () => {
  const { createCharacter, createScene } = await import("asd2d");
  const phone = '<rect width="20" height="30"/>';
  const actor = createCharacter({
    bones: { phone: { x: 20 }, hand: { x: 5 } },
    views: { empty: { parts: { phone: null } } },
    parts: {
      phone: {
        bone: "phone",
        art: '<g fill="blue">' + phone + "</g>",
        occludes: { parts: ["palm", "trail"], shape: phone },
      },
      palm: { bone: "hand", art: '<rect width="55" height="20" fill="red"/>' },
      trail: { art: '<path d="M5 25H60" stroke="red" stroke-width="4"/>' },
      thumb: { art: '<circle cx="30" cy="5" r="3" fill="lime"/>' },
    },
  });
  actor.at(0).pose({ "phone.x": 40 }, { duration: 1 });
  actor.at(2).turnTo("empty");
  const scene = createScene({ width: 64, height: 40 }).add(actor);
  function pixel(svg, x, y) {
    const offset = 4 * (y * 64 + x);
    const pixels = new Resvg(svg, { font: { loadSystemFonts: false } }).render()
      .pixels;
    return [...pixels.slice(offset, offset + 4)];
  }
  const red = [255, 0, 0, 255],
    blue = [0, 0, 255, 255];
  assert.deepEqual(pixel(scene.renderSVG(1), 30, 15), red);
  assert.deepEqual(pixel(scene.renderSVG(1), 50, 15), blue);
  const svg = scene.renderSVG(0);
  assert.deepEqual(pixel(svg, 30, 15), blue);
  assert.deepEqual(pixel(svg, 30, 5), [0, 255, 0, 255]);
  assert.deepEqual(pixel(svg, 30, 25), blue);
  assert.deepEqual(pixel(svg, 10, 25), red);
  assert.deepEqual(pixel(scene.renderSVG(2), 50, 15), red);
  const isolated = createScene(scene.options).add(
    actor.drawParts(actor.evaluate(0), ["palm"]),
  );
  assert.deepEqual(pixel(isolated.renderSVG(0), 30, 15), [0, 0, 0, 0]);

  const strip = createScene(scene.options).add(
    () =>
      actor.drawParts(actor.evaluate(0), ["palm"]) +
      '<g transform="translate(0 20)">' +
      actor.drawParts(actor.evaluate(1), ["palm"]) +
      "</g>",
  );
  const poses = strip.renderSVG(0);
  assert.deepEqual(pixel(poses, 30, 10), [0, 0, 0, 0]);
  assert.deepEqual(pixel(poses, 50, 10), red);
  assert.deepEqual(pixel(poses, 30, 30), red);
  assert.deepEqual(pixel(poses, 50, 30), [0, 0, 0, 0]);
  assert.equal(strip.renderSVG(0), poses);
});

test("events follow shot labels across partial renders, cache hits and reverse review", async (t) => {
  const root = fixture(t);
  writeFileSync(
    join(root, "shots/hello/shot.json"),
    JSON.stringify({
      id: "hello",
      scene: "scene:main",
      type: "video",
      start: 8,
      end: 10,
      script: "move.ts",
    }),
  );
  writeFileSync(
    join(root, "scenes/main/setup.ts"),
    `
    import { createScene, frames } from "../../asd2d.ts"
    export default setup => createScene(setup).mark("touch",frames(0)).mark("skip",frames(1)).mark("end",frames(2))
  `,
  );
  const file = join(root, "shots/hello/move.ts");
  writeFileSync(
    file,
    'export default ({frame,mark})=>{if(frame===10) mark("paid");return {}}',
  );
  const p = loadProject(root);
  const options = { frames: [10, 8] };
  const runtime = await prepare(p, "hello");
  const first = runtime.sampleFrame(10);
  assert.deepEqual(first.events, ["end", "paid"]);
  first.events.push("edited");
  assert.deepEqual(runtime.sampleFrame(10).events, ["end", "paid"]);
  assert.equal(runtime.sample(10), first.svg);
  const expected = {
    fps: 24,
    events: [
      { name: "touch", frame: 8 },
      { name: "end", frame: 10 },
      { name: "paid", frame: 10 },
    ],
  };
  for (let i = 0; i < 2; i++) {
    const result = await render(p, "hello", options);
    assert.deepEqual(
      JSON.parse(readFileSync(join(result.dir, "events.json"), "utf8")),
      expected,
    );
    if (i) assert.equal(result.performance.reused, 2);
  }
  writeFileSync(
    file,
    'export default ({frame,mark})=>{if(frame===10) mark("changed");return {}}',
  );
  const changed = await render(p, "hello", options);
  assert.equal(changed.performance.reused, 2);
  assert.deepEqual(changed.events.at(-1), { name: "changed", frame: 10 });
  const { review } = await import("asd2d/studio");
  assert.equal((await review(p, "hello", options)).deterministic, true);
  writeFileSync(
    file,
    "let i=0; export default ({mark})=>{mark(String(i++));return {}}",
  );
  assert.deepEqual((await review(p, "hello", options)).failures, [10, 8]);
});
