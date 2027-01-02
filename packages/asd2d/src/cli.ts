#!/usr/bin/env node
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import {
  kinds,
  integer,
  init,
  loadProject,
  inspect,
  add,
  pack,
  importResource,
} from "./project.js";
import { skills, usage } from "./skills.js";
const help = `Agents, run asd2d skills first for offline guides and examples.

${usage}
asd2d init PROJECT.asd2d [--empty]
asd2d add PROJECT KIND ID [--scene ID] [--uses ref,ref] [--source FILE]
  KIND = ${kinds.join("|")}
asd2d import PROJECT --source LIBRARY.asd2d --ref kind:id
asd2d inspect PROJECT [--ref kind:id] | validate PROJECT | pack PROJECT --out COPY.asd2d
asd2d preview PROJECT --shot ID [--frames 1,12,24 | --interactive [--port N]]
asd2d render PROJECT [--shot ID] [--frame N | --frames A:B] [--out DIR] [--sequence]
  [--scale PERCENT] [--jobs N] [--plate manifest.json] [--svg] [--fresh]
  [--movie mp4|prores] [--opencut] [--progress]
asd2d review PROJECT --shot ID [--frames 1,12,24]
asd2d benchmark PROJECT --shot ID [--scale PERCENT]
asd2d verify manifest.json | prune PROJECT [--apply] [--all]
asd2d doctor | --version
All commands support --json. Only evaluate trusted projects.`;
const options = {
  help: { type: "boolean" },
  empty: { type: "boolean" },
  interactive: { type: "boolean" },
  json: { type: "boolean" },
  sequence: { type: "boolean" },
  progress: { type: "boolean" },
  apply: { type: "boolean" },
  all: { type: "boolean" },
  fresh: { type: "boolean" },
  opencut: { type: "boolean" },
  svg: { type: "boolean" },
  version: { type: "boolean" },
  scene: { type: "string" },
  uses: { type: "string" },
  source: { type: "string" },
  shot: { type: "string" },
  ref: { type: "string" },
  frame: { type: "string" },
  frames: { type: "string" },
  out: { type: "string" },
  scale: { type: "string" },
  port: { type: "string" },
  jobs: { type: "string" },
  plate: { type: "string" },
  movie: { type: "string" },
  search: { type: "string" },
} as const;
const json = process.argv.includes("--json");
const log = console.log;
if (json) console.log = console.error;
function print(value: unknown) {
  log(
    !json && typeof value === "string"
      ? value
      : JSON.stringify(value, null, json ? 0 : 2),
  );
}
async function main() {
  const {
    values: v,
    positionals: [command, ...args],
  } = parseArgs({ options, allowPositionals: true });
  const version = () =>
    JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    ).version;
  if (v.version) return print(version());
  if (!command || v.help || command === "help") return print(help);
  if (command === "doctor") {
    await import("./runtime.js");
    const ff = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], {
      encoding: "utf8",
    });
    return print({
      version: version(),
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      renderer: "resvg",
      ffmpeg: ff.status === 0,
      videoToolbox: ff.stdout?.includes("h264_videotoolbox") ?? false,
    });
  }
  if (command === "skills") {
    if (Object.keys(v).some((key) => key !== "search" && key !== "json"))
      throw Error(usage);
    return print(skills(args, v.search, json));
  }
  const [path, kind, id] = args;
  if (!path) throw Error(help);
  if (command === "init") return print(init(path, !!v.empty));
  if (command === "verify")
    return print((await import("./delivery.js")).verify(path));
  const p = loadProject(path);
  if (command === "import") {
    if (!v.source || !v.ref)
      throw Error("Expected --source PROJECT.asd2d --ref kind:id");
    return print(importResource(p, loadProject(v.source), v.ref));
  }
  if (command === "inspect") return print(inspect(p, v.ref));
  if (command === "validate")
    return print({ valid: true, resources: p.resources.size });
  if (command === "pack") {
    if (!v.out) throw Error("Expected --out COPY.asd2d");

    return print(pack(p, v.out));
  }
  if (command === "add") {
    return print(
      add(p, kind as (typeof kinds)[number], id, {
        scene: v.scene,
        source: v.source,
        uses: v.uses?.split(","),
      }),
    );
  }
  const { review, live, prune, render } = await import("./studio.js");
  if (command === "prune") return print(prune(p, !!v.apply, !!v.all));
  if (!["render", "benchmark", "review", "preview", "live"].includes(command))
    throw Error(help);
  const ids = v.shot
    ? [v.shot]
    : [...p.resources.values()]
        .filter((r) => r.kind === "shot")
        .map((r) => r.id);
  if (!ids.length || (ids.length > 1 && command !== "render"))
    throw Error("Select --shot ID");
  const scale = v.scale ? Number(v.scale) : undefined;
  if (v.interactive && command !== "preview")
    throw Error("Use preview --interactive");
  if (command === "live" || v.interactive) {
    const { url } = await live(p.root, ids[0], {
      scale,
      port: Number(v.port ?? 0),
      plate: v.plate,
    });
    return print(json ? { url } : url);
  }
  const results = [];
  for (const shot of ids) {
    const s = p.get("shot:" + shot);
    let frames: number[] | undefined;
    if (v.frames && v.frame) throw Error("Choose --frame or --frames");
    const range = v.frames ?? v.frame;
    if (range !== undefined) {
      frames = range.split(",").flatMap((part) => {
        if (!/^\d+(:\d+)?$/.test(part)) throw Error("Invalid frame range");
        const [a, b = a] = part.split(":").map(Number);
        integer(a, s.start, s.end);
        integer(b, a, s.end);
        return Array.from({ length: b - a + 1 }, (_, i) => a + i);
      });
    } else if (command === "preview")
      frames = [
        ...new Set([s.start!, Math.floor((s.start! + s.end!) / 2), s.end!]),
      ];
    if (command === "review") {
      const report = await review(p, shot, { frames, scale, plate: v.plate });
      if (!report.deterministic) process.exitCode = 2;
      return print(report);
    }
    const result = await render(p, shot, {
      frames,
      scale: scale ?? (command === "preview" ? 50 : 100),
      jobs: v.jobs ? Number(v.jobs) : undefined,
      plate: v.plate,
      benchmark: command === "benchmark",
      out: v.out,
      fresh: !!v.fresh,
      svg: !!v.svg,
      opencut: !!v.opencut,
      movie: v.movie,
      progress: v.progress
        ? (event) => console.error(JSON.stringify({ shot, ...event }))
        : undefined,
    });
    results.push(
      json
        ? result
        : {
            shot,
            dir: result.dir,
            manifest: result.manifest,
            movie: result.movie,
            ...result.performance,
          },
    );
  }
  print(results.length === 1 ? results[0] : results);
}
main().catch((e) => {
  console.error(json ? JSON.stringify({ error: String(e) }) : String(e));
  process.exitCode = 1;
});
