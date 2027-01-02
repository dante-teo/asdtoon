import { availableParallelism } from "node:os";
import {
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  realpathSync,
  existsSync,
} from "node:fs";
import { join, resolve, dirname } from "node:path";
import { openCache } from "./cache.js";
import { integer, inside, put, type Project } from "./project.js";
import { digest, frameName, prepare, raster } from "./runtime.js";
import { movie, opencut } from "./delivery.js";

export { prune } from "./cache.js";
export * from "./project.js";
export { prepare } from "./runtime.js";
export { verify } from "./delivery.js";
export { live } from "./live.js";

export interface Options {
  scale?: number;
  frames?: number[];
  jobs?: number;
  out?: string;
  plate?: string;
  benchmark?: boolean;
  fresh?: boolean;
  movie?: string;
  opencut?: boolean;
  svg?: boolean;
  progress?: (event: Timing) => void;
}
interface Timing {
  frame: number;
  samples: number;
  sha256: string;
  elapsedMs: number;
  reused: boolean;
  stages: Record<string, number>;
}
function deliveryDirectory(
  root: string,
  cache: string,
  id: string,
  output?: string,
) {
  const out = resolve(output ?? root.replace(/\.asd2d$/, ".renders"));
  function check(path: string, message: string) {
    const actual = realpathSync(path);
    if (inside(root, actual) || inside(cache, actual)) throw Error(message);
  }
  let ancestor = out;
  while (!existsSync(ancestor)) ancestor = dirname(ancestor);
  check(ancestor, "Keep outputs outside project and cache");
  mkdirSync(out, { recursive: true });
  check(out, "Unsafe output directory");
  return mkdtempSync(join(out, id + "-"));
}

export async function render(p: Project, id: string, options: Options = {}) {
  if (options.movie && !["mp4", "prores"].includes(options.movie))
    throw Error("Expected mp4 or prores");
  const started = performance.now();
  const { sample, setup, size, fonts, inputs, refs } = await prepare(
    p,
    id,
    options.scale,
    options.plate,
  );
  const { start, end, fps } = setup;
  const frames =
    options.frames ??
    Array.from({ length: end - start + 1 }, (_, i) => i + start);
  if (!frames.length || new Set(frames).size !== frames.length)
    throw Error("Expected unique frames");
  for (const frame of frames) integer(frame, start, end);
  const contiguous = frames.every((n, i) => n === frames[0] + i);
  if (!contiguous && options.movie)
    throw Error("Movies require consecutive frames");
  const jobs = integer(
    options.jobs ?? Math.min(4, availableParallelism()),
    1,
    32,
  );
  const cache = options.benchmark ? undefined : openCache(p, fonts);
  const dir = cache
    ? deliveryDirectory(p.root, cache.dir, id, options.out)
    : undefined;
  const ready = performance.now();
  const timings: Timing[] = [];
  let cursor = 0,
    stopped = false;
  async function worker() {
    while (!stopped && cursor < frames.length) {
      const index = cursor++,
        frame = frames[index],
        begin = performance.now();
      const svg = sample(frame),
        sampled = performance.now();
      const entry = cache?.frame(svg);
      const hit = options.fresh ? undefined : entry?.read();
      const bytes = hit?.bytes ?? (await raster(svg, fonts));
      const painted = performance.now();
      const sha256 = hit?.sha256 ?? digest(bytes);
      if (!hit) entry?.write(bytes, sha256);
      if (dir) {
        const file = join(dir, frameName(frame));
        writeFileSync(file, bytes, { flag: "wx" });
        if (options.svg) put(file.replace(/png$/, "svg"), svg);
      }
      const done = performance.now();
      timings[index] = {
        frame,
        reused: !!hit,
        sha256,
        samples: 1,
        elapsedMs: done - begin,
        stages: {
          sample: sampled - begin,
          rasterOrLoad: painted - sampled,
          write: done - painted,
        },
      };
      options.progress?.(timings[index]);
    }
  }
  const workers = Array.from({ length: Math.min(jobs, frames.length) }, worker);
  try {
    await Promise.all(workers);
  } catch (error) {
    stopped = true;
    await Promise.allSettled(workers);
    throw error;
  }
  const elapsedMs = performance.now() - ready;
  const report = {
    shot: id,
    kind: contiguous ? "sequence" : "samples",
    start: frames[0],
    end: frames.at(-1),
    depth: 8,
    ...size,
    fps,
    timings,
    inputs,
    refs,
    performance: {
      setupMs: ready - started,
      elapsedMs,
      framesPerSecond: (frames.length * 1000) / elapsedMs,
      reused: timings.filter((t) => t.reused).length,
      jobs,
    },
  };
  const manifest = dir && join(dir, "manifest.json");
  if (dir && manifest) {
    put(manifest, report);
    if (cache && frames.length === end - start + 1) cache.complete(id);
    if (options.opencut) opencut(dir, id, size.width, size.height, fps, frames);
  }
  return {
    ...report,
    dir,
    manifest,
    movie:
      dir && options.movie
        ? movie(dir, frames[0], fps, options.movie)
        : undefined,
  };
}

export async function review(p: Project, id: string, options: Options = {}) {
  const settings = { ...options, benchmark: true, jobs: 1 };
  const a = await render(p, id, settings);
  const frames = a.timings.map((t) => t.frame).reverse();
  const b = await render(p, id, { ...settings, frames });
  const failures = a.timings
    .filter((t, i) => t.sha256 !== b.timings.at(-1 - i)?.sha256)
    .map((t) => t.frame);
  return {
    shot: id,
    frames: frames.length,
    deterministic: !failures.length,
    failures,
  };
}
