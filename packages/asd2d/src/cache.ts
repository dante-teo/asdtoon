import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  renameSync,
  unlinkSync,
  lstatSync,
} from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { put, json, type Project } from "./project.js";
import { digest, rendererVersion } from "./runtime.js";
function cacheDir(p: Project) {
  const dir = p.root + ".cache";
  if (existsSync(dir)) {
    if (
      !lstatSync(dir).isDirectory() ||
      readFileSync(join(dir, ".owner"), "utf8") !== p.root
    )
      throw Error("Foreign cache directory: " + dir);
  } else {
    mkdirSync(dir);
    put(join(dir, ".owner"), p.root);
  }
  return dir;
}
function atomic(file: string, bytes: Buffer | string) {
  const tmp = file + "." + randomUUID();
  writeFileSync(tmp, bytes, { flag: "wx" });
  renameSync(tmp, file);
}
export function prune(p: Project, apply = false, all = false) {
  if (!existsSync(p.root + ".cache"))
    return { dryRun: !apply, files: 0, bytes: 0 };
  const dir = cacheDir(p),
    keep = new Set<string>(),
    remove: string[] = [];
  const files = readdirSync(dir);
  for (const file of files)
    if (/^shot-[a-z][\w-]*\.json$/.test(file)) {
      if (!all && p.resources.has("shot:" + file.slice(5, -5)))
        for (const key of json(join(dir, file))) keep.add(key);
      else remove.push(file);
    }
  for (const file of files)
    if (/^[a-f0-9]{64}\.png$/.test(file) && !keep.has(file)) remove.push(file);
  let bytes = 0;
  for (const name of remove) {
    const file = join(dir, name),
      stat = lstatSync(file);
    if (!stat.isFile()) throw Error("Unexpected cache entry " + file);
    bytes += stat.size;
    if (apply) unlinkSync(file);
  }
  return { dryRun: !apply, files: remove.length, bytes };
}

export function openCache(p: Project, fonts: string[]) {
  const dir = cacheDir(p);
  const keys = new Set<string>();
  const signature = JSON.stringify([
    rendererVersion,
    process.platform,
    process.arch,
    ...fonts.map((f) => digest(readFileSync(f))),
  ]);
  return {
    dir,
    frame(svg: string) {
      const key = digest(signature + svg) + ".png";
      keys.add(key);
      const file = join(dir, key);
      return {
        read() {
          try {
            const record = readFileSync(file);
            const bytes = record.subarray(64);
            const sha256 = digest(bytes);
            if (sha256 === record.toString("ascii", 0, 64))
              return { bytes, sha256 };
          } catch (e) {
            if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
          }
        },
        write(bytes: Buffer, sha256: string) {
          atomic(file, Buffer.concat([Buffer.from(sha256), bytes]));
        },
      };
    },
    complete(id: string) {
      atomic(join(dir, "shot-" + id + ".json"), JSON.stringify([...keys]));
    },
  };
}
