import { readFileSync, lstatSync } from "node:fs";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { digest, frameName } from "./runtime.js";
import { json, integer, identifier, put } from "./project.js";
export function verify(file: string) {
  const m = json(file);
  identifier(m.shot);
  integer(m.start, 0);
  integer(m.end, m.start);
  if (
    m.kind !== "sequence" ||
    m.depth !== 8 ||
    m.timings.length !== m.end - m.start + 1
  )
    throw Error("Incomplete 8-bit sequence");
  for (let i = m.start; i <= m.end; i++) {
    const path = join(dirname(file), frameName(i)),
      item = m.timings[i - m.start];
    if (!lstatSync(path).isFile()) throw Error("Expected PNG file");
    const bytes = readFileSync(path);
    if (
      item.frame !== i ||
      digest(bytes) !== item.sha256 ||
      bytes.readUInt32BE(0) !== 0x89504e47 ||
      bytes.readUInt32BE(16) !== m.width ||
      bytes.readUInt32BE(20) !== m.height ||
      bytes[24] !== 8
    )
      throw Error("Frame integrity failed at " + i);
  }
  return { valid: true, frames: m.timings.length, shot: m.shot };
}
export function opencut(
  dir: string,
  shot: string,
  width: number,
  height: number,
  fps: number,
  frames: number[],
) {
  const assets = Object.fromEntries(
    frames.map((n) => ["f" + n, { kind: "image", path: "./" + frameName(n) }]),
  );
  const clips = frames.map((n, at) => ({
    id: "clip" + n,
    asset: "f" + n,
    at,
    duration: 1,
  }));
  const video = {
    name: shot,
    canvas: {
      width,
      height,
      frameRate: fps,
      durationFrames: frames.length,
      backgroundColor: "#16131f",
    },
    tracks: [{ id: "track-" + shot, type: "video", clips }],
  };
  put(join(dir, "opencut.json"), { name: shot });
  for (const [id, asset] of Object.entries(assets))
    put(join(dir, "assets", id + ".json"), asset);
  put(
    join(dir, "edit.video.ts"),
    'import { defineVideo } from "@opencut/sdk"\nexport default defineVideo(' +
      JSON.stringify({ version: 3, ...video, assets }) +
      ")\n",
  );
  put(
    join(dir, "edit.sequence.ts"),
    'import { defineVideo } from "@opencut/sdk"\nexport default defineVideo(' +
      JSON.stringify(video) +
      ")\n",
  );
}
export function movie(dir: string, start: number, fps: number, format: string) {
  const alpha = format === "prores";
  if (!alpha && format !== "mp4") throw Error("Expected mp4 or prores");
  const file = join(dir, alpha ? "alpha.mov" : "review.mp4");
  const codecs = alpha
    ? ["prores_ks"]
    : process.platform === "darwin"
      ? ["h264_videotoolbox", "libx264"]
      : ["libx264"];
  for (const codec of codecs) {
    const args = alpha
      ? ["-profile:v", "4", "-pix_fmt", "yuva444p10le"]
      : [
          "-vf",
          "format=gbrap,premultiply=inplace=1,pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p",
          ...(codec === "libx264"
            ? ["-crf", "16"]
            : ["-q:v", "75", "-allow_sw", "0"]),
        ];
    const result = spawnSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-y",
        "-framerate",
        String(fps),
        "-start_number",
        String(start),
        "-i",
        join(dir, "%07d.png"),
        "-c:v",
        codec,
        ...args,
        file,
      ],
      { encoding: "utf8" },
    );
    if (result.status === 0) return { file, codec };
    if (codec === codecs.at(-1)) throw result.error ?? Error(result.stderr);
  }
}
