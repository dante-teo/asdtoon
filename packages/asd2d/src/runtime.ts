import { createHash } from "node:crypto";
import { renderAsync } from "@resvg/resvg-js";
import { build } from "esbuild";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { extname, relative, dirname, join, resolve } from "node:path";
import { createScene, Scene, frames } from "asdtoon";
import type { Frame, Setup, SceneSource, Patch } from "./index.js";
import { integer, json, inside, type Project } from "./project.js";
const require = createRequire(import.meta.url);
export const rendererVersion =
  "resvg-" + require("@resvg/resvg-js/package.json").version + "-v1";

async function modules(p: Project, refs: string[]) {
  const entries = refs.filter(
    (k) => p.get(k).kind !== "asset" && p.get(k).source,
  );
  const imports = entries.map(
    (ref, i) =>
      "import m" +
      i +
      " from " +
      JSON.stringify("./" + relative(p.root, p.get(ref).source!)),
  );
  const body = entries.map((ref, i) => JSON.stringify(ref) + ":m" + i);
  const result = await build({
    stdin: {
      contents: imports.join(";") + ";module.exports={" + body.join(",") + "}",
      resolveDir: p.root,
    },
    absWorkingDir: p.root,
    bundle: true,
    platform: "node",
    target: "node22",
    format: "cjs",
    write: false,
    logLevel: "silent",
    external: ["asd2d", "asdtoon"],
    metafile: true,
  });
  const graph = result.metafile.inputs;
  const inputs = Object.keys(graph).filter((path) => path !== "<stdin>");
  const directories = new Map(
    [...p.resources].map(([ref, resource]) => [dirname(resource.file), ref]),
  );
  const owners = new Map<string, string>();
  for (const input of inputs) {
    const file = resolve(p.root, input);
    if (!inside(p.root, file)) throw Error("Import outside project: " + input);
    for (let dir = dirname(file); dir !== p.root; dir = dirname(dir)) {
      const owner = directories.get(dir);
      if (owner) {
        owners.set(input, owner);
        break;
      }
    }
  }
  for (const { path } of graph["<stdin>"].imports) {
    const ref = owners.get(path);
    if (!ref) throw Error("Missing resource for entry: " + path);
    const resource = p.get(ref);
    const seen = new Set<string>();
    function checkImports(input: string) {
      if (seen.has(input)) return;
      seen.add(input);
      for (const edge of graph[input].imports) {
        if (edge.external) continue;
        const target = owners.get(edge.path);
        if (!target || target === ref) checkImports(edge.path);
        else if (!resource.uses.includes(target))
          throw Error(
            `Add ${target} to uses for ${ref} (imported by ${input})`,
          );
      }
    }
    checkImports(path);
  }
  const mod = { exports: {} as Record<string, unknown> };
  const resolveModule = (name: string) =>
    name === "asd2d" ? require("./index.js") : require(name);
  new Function("require", "module", result.outputFiles[0].text)(
    resolveModule,
    mod,
  );
  return { values: new Map(Object.entries(mod.exports)), inputs };
}
export async function prepare(
  p: Project,
  id: string,
  scale = 100,
  plate?: string,
) {
  const ref = "shot:" + id,
    info = p.get(ref),
    refs = p.closure(ref);
  const { values, inputs } = await modules(p, refs);
  const assets = new Map<string, string>();
  for (const key of refs)
    if (p.get(key).kind === "asset") assets.set(key, p.get(key).source!);
  const images = new Map<string, string>();
  const fonts = [...assets.values()].filter((file) =>
    /\.(ttf|otf|ttc)$/i.test(file),
  );
  const start = info.start!,
    end = info.end!;
  const setup: Setup = {
    ...p.defaults,
    start,
    end,
    id,
    params: info.params ?? {},
    use<T>(key: string) {
      if (!values.has(key)) throw Error("Undeclared module: " + key);
      return values.get(key) as T;
    },
    asset(key) {
      const file = assets.get(key);
      if (!file) throw Error("Undeclared asset: " + key);
      const mime: Record<string, string> = {
        ".png": "png",
        ".jpg": "jpeg",
        ".jpeg": "jpeg",
        ".svg": "svg+xml",
      };
      const type = mime[extname(file).toLowerCase()];
      if (!type) throw Error("Expected PNG, JPEG or SVG: " + key);
      if (!images.has(file))
        images.set(
          file,
          "data:image/" + type + ";base64," + readFileSync(file, "base64"),
        );
      return images.get(file)!;
    },
  };
  const source = setup.use<SceneSource>(info.scene!);
  const base = typeof source === "function" ? source(setup) : source;
  if (!base || typeof base !== "object" || Array.isArray(base))
    throw Error("Expected a scene or named map");
  const patch = values.get(ref) as Patch | undefined;
  if (info.source && typeof patch !== "function")
    throw Error("Expected default shot callback");
  if (
    base instanceof Scene &&
    (base.fps !== setup.fps ||
      base.options.width !== setup.width ||
      base.options.height !== setup.height)
  )
    throw Error("Scene must match project settings");
  integer(scale, 1, 400);
  const size = {
    width: integer(Math.round((setup.width * scale) / 100), 1, 16384),
    height: integer(Math.round((setup.height * scale) / 100), 1, 16384),
  };
  const bg = plate ? json(plate) : undefined;
  if (
    plate &&
    (bg?.kind !== "sequence" ||
      bg.start > start ||
      bg.end < end ||
      bg.width !== setup.width ||
      bg.height !== setup.height ||
      bg.depth !== 8 ||
      (bg.fps !== undefined && bg.fps !== setup.fps))
  )
    throw Error(
      "Plate must cover shot range and match size, fps and 8-bit depth",
    );
  function sampleFrame(frame: number) {
    integer(frame, start, end);
    const time = frames(frame - start);
    const events = base instanceof Scene ? base.eventsAt(time) : [];
    const context: Frame = {
      ...setup,
      mark(name) {
        if (!name.trim()) throw Error("Invalid animation event at " + frame);
        events.push(name);
      },
      frame,
      seconds: time.frame / setup.fps,
      t: time.frame / Math.max(1, end - start),
    };
    const changes = patch ? patch(context) : {};
    if (!changes || typeof changes !== "object" || Array.isArray(changes))
      throw Error("Expected named shot map at " + frame);
    const scene =
      base instanceof Scene
        ? base
        : createScene(setup).add(...Object.values({ ...base, ...changes }));
    let svg = scene.renderSVG(time, size);
    if (base instanceof Scene && Object.keys(changes).length) {
      const overlay = createScene(setup)
        .add(...Object.values(changes))
        .renderSVG(time, size, "overlay_");
      svg = svg.slice(0, -6) + overlay.slice(overlay.indexOf(">") + 1);
    }
    if (plate) {
      const path = join(dirname(plate), frameName(frame));
      const bytes = readFileSync(path);
      if (
        bg.timings[frame - bg.start]?.frame !== frame ||
        bg.timings[frame - bg.start]?.sha256 !== digest(bytes)
      )
        throw Error("Plate integrity failed at " + frame);
      svg = svg.replace(
        ">",
        () =>
          `><image width="${setup.width}" height="${setup.height}" xlink:href="data:image/png;base64,${bytes.toString("base64")}"/>`,
      );
    }
    return { svg, events };
  }
  const sample = (frame: number) => sampleFrame(frame).svg;
  return { sample, sampleFrame, size, fonts, inputs, refs, setup };
}
export const digest = (bytes: string | Buffer) =>
  createHash("sha256").update(bytes).digest("hex");
export const frameName = (n: number) => String(n).padStart(7, "0") + ".png";
export async function raster(svg: string, fonts: string[]) {
  return (
    await renderAsync(svg, {
      font: { loadSystemFonts: false, fontFiles: fonts },
    })
  ).asPng();
}
