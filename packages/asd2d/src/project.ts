import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  lstatSync,
  realpathSync,
  copyFileSync,
  constants,
} from "node:fs";
import {
  basename,
  dirname,
  join,
  resolve,
  relative,
  isAbsolute,
  sep,
} from "node:path";
export const kinds = [
  "asset",
  "rig",
  "character",
  "expression",
  "action",
  "prop",
  "script",
  "scene",
  "shot",
] as const;
type Kind = (typeof kinds)[number];
export type Settings = { width: number; height: number; fps: number };
export interface Resource {
  kind: Kind;
  id: string;
  uses: string[];
  file: string;
  source?: string;
  scene?: string;
  type?: "still" | "video";
  start?: number;
  end?: number;
  params?: Record<string, unknown>;
}
export const json = (file: string) => JSON.parse(readFileSync(file, "utf8"));
export function inside(root: string, file: string) {
  const path = relative(root, file);
  return path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path);
}
export function identifier(value: string) {
  if (typeof value !== "string" || !/^[a-z][a-z0-9_-]*$/.test(value))
    throw Error("Invalid ID: " + value);
  return value;
}
function folder(kind: Kind) {
  if (!kinds.includes(kind)) throw Error("Unknown resource kind: " + kind);
  return kind + "s";
}
function packagePath(path: string) {
  const root = resolve(path);
  if (!root.endsWith(".asd2d")) throw Error("Expected PROJECT.asd2d");
  return root;
}
export function put(path: string, data: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    typeof data === "string" ? data : JSON.stringify(data, null, 2) + "\n",
    { flag: "wx" },
  );
}
function regular(path: string) {
  if (!lstatSync(path).isFile()) throw Error("Expected regular file: " + path);
  return path;
}
function directory(path: string) {
  if (!lstatSync(path).isDirectory())
    throw Error("Expected directory: " + path);
  return path;
}
export function integer(n: number, min = 1, max = 9999999) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw Error("Expected integer " + min + ".." + max + ", got " + n);
  return n;
}
function dependencies(uses: unknown, label: string): string[] {
  if (
    !Array.isArray(uses) ||
    uses.some((key) => typeof key !== "string") ||
    new Set(uses).size !== uses.length
  )
    throw Error("Invalid uses in " + label);
  for (const key of uses)
    if (key.startsWith("shot:"))
      throw Error("Cannot depend on another shot: " + key);
  return uses;
}
export function loadProject(path: string) {
  const root = realpathSync(directory(packagePath(path)));
  const project = json(regular(join(root, "project.json")));
  if (
    project.version !== 1 ||
    typeof project.name !== "string" ||
    !project.name.trim()
  )
    throw Error("Invalid project or version");
  const defaults: Settings = project.defaults;
  integer(defaults.width, 1, 16384);
  integer(defaults.height, 1, 16384);
  integer(defaults.fps, 1, 240);
  const resources = new Map<string, Resource>();
  const folders = new Set(readdirSync(root));
  for (const kind of kinds) {
    const subdir = folder(kind);
    if (!folders.has(subdir)) continue;
    const dir = join(root, subdir);
    for (const id of readdirSync(directory(dir)).sort()) {
      if (id.startsWith(".")) continue;
      const file = regular(
        join(directory(join(dir, identifier(id))), kind + ".json"),
      );
      const data = json(file);
      if (data.id !== id) throw Error("ID does not match " + file);
      const uses = dependencies(data.uses ?? [], file);
      const ref = kind + ":" + id;
      const name =
        kind === "scene" || kind === "shot" ? data.script : data.source;
      if (kind === "shot") {
        if (typeof data.scene !== "string" || !data.scene.startsWith("scene:"))
          throw Error("Expected scene:ID in " + file);
        if (data.type === "still") {
          data.start = data.end = 1;
        } else if (data.type === "video") {
          integer(data.start, 0);
          integer(data.end, data.start);
        } else throw Error("Expected video or still in " + file);
        if (
          data.params !== undefined &&
          (!data.params ||
            typeof data.params !== "object" ||
            Array.isArray(data.params))
        )
          throw Error("Invalid params in " + file);
      }
      let source: string | undefined;
      if (kind !== "shot" || name !== undefined) {
        if (
          typeof name !== "string" ||
          !/^[-.\w]+$/.test(name) ||
          (kind !== "asset" && !name.endsWith(".ts"))
        )
          throw Error("Invalid source in " + file);
        source = regular(join(dirname(file), name));
      }
      resources.set(ref, {
        ...data,
        kind,
        file,
        uses: kind === "shot" ? [data.scene, ...uses] : uses,
        source,
      });
    }
  }
  function get(ref: string) {
    const item = resources.get(ref);
    if (!item) throw Error("Missing resource " + ref);
    return item;
  }
  function closure(ref: string) {
    const seen = new Set<string>(),
      stack = new Set<string>();
    function visit(key: string) {
      if (stack.has(key))
        throw Error("Dependency cycle: " + [...stack, key].join(" -> "));
      if (seen.has(key)) return;
      stack.add(key);
      for (const child of get(key).uses) visit(child);
      stack.delete(key);
      seen.add(key);
    }
    visit(ref);
    return [...seen];
  }
  for (const ref of resources.keys()) closure(ref);
  return {
    root,
    name: project.name as string,
    defaults,
    resources,
    get,
    closure,
  };
}
export type Project = ReturnType<typeof loadProject>;
export function inspect(p: Project, ref?: string) {
  const keys = [...p.resources.keys()];
  return {
    name: p.name,
    defaults: p.defaults,
    resources: (ref ? p.closure(ref) : keys).map((key) => ({
      ref: key,
      uses: p.get(key).uses,
      file: relative(p.root, p.get(key).file),
    })),
    consumers: ref
      ? keys.filter((k) => k !== ref && p.closure(k).includes(ref))
      : undefined,
  };
}
type AddOptions = { scene?: string; source?: string; uses?: string[] };
export function add(
  path: string | Project,
  kind: Kind,
  id: string,
  options: AddOptions = {},
) {
  const p = typeof path === "string" ? loadProject(path) : path;
  for (const key of dependencies(options.uses ?? [], id)) p.get(key);
  if (kind === "shot") p.get("scene:" + (options.scene ?? "main"));
  return createResource(p.root, kind, id, options);
}
const templates: Record<Exclude<Kind, "asset">, string> = {
  script: "export default {}\n",
  shot: 'import { shot } from "../../asd2d.ts"\nexport default shot(() => ({}))\n',
  character:
    'import { createCharacter, humanoidRig } from "../../asd2d.ts"\nexport default () => createCharacter(humanoidRig())\n',
  rig: 'import { humanoidRig } from "../../asd2d.ts"\nexport default () => humanoidRig()\n',
  action:
    'import type { Character } from "../../asd2d.ts"\nexport default (actor: Character, at = 0) => actor.at(at).blink()\n',
  expression:
    'import type { Pose } from "../../asd2d.ts"\nexport default { smile: 0.6 } satisfies Pose\n',
  prop: `export default '<circle r="12" fill="#fcc353"/>'\n`,
  scene: 'import { scene } from "../../asd2d.ts"\nexport default scene({})\n',
};
function createResource(
  root: string,
  kind: Kind,
  id: string,
  options: AddOptions = {},
  starter?: string,
) {
  const base = packagePath(root);
  const subdir = folder(kind);
  const parent = join(base, subdir);
  const dir = join(parent, identifier(id));
  const data: Record<string, unknown> = { id, uses: options.uses ?? [] };
  let filename: string;
  if (kind === "asset") {
    if (!options.source) throw Error("Expected --source FILE");
    regular(options.source);
    filename = basename(options.source);
    if (!/^[-.\w]+$/.test(filename) || filename === "asset.json")
      throw Error("Invalid asset name");
    data.source = filename;
  } else if (kind === "shot") {
    filename = "move.ts";
    Object.assign(data, {
      type: "video",
      scene: "scene:" + identifier(options.scene ?? "main"),
      start: 1,
      end: 48,
      script: filename,
    });
  } else if (kind === "scene") {
    filename = "setup.ts";
    data.script = filename;
  } else {
    filename = "index.ts";
    data.source = filename;
  }
  if (!readdirSync(root).includes(subdir)) mkdirSync(parent);
  directory(parent);
  mkdirSync(dir);
  const file = join(dir, filename);
  if (kind === "asset") copyFileSync(options.source!, file);
  else put(file, starter ?? templates[kind]);
  put(join(dir, kind + ".json"), data);
  return { ref: kind + ":" + id, dir };
}
export function init(path: string, empty = false) {
  const root = packagePath(path);
  mkdirSync(dirname(root), { recursive: true });
  mkdirSync(root);
  put(join(root, "project.json"), {
    version: 1,
    name: basename(root, ".asd2d"),
    defaults: { width: 960, height: 540, fps: 24 },
  });
  put(join(root, "asd2d.ts"), 'export * from "asd2d"\n');
  put(join(root, "tsconfig.json"), {
    compilerOptions: {
      module: "Preserve",
      target: "ESNext",
      strict: true,
      noEmit: true,
      allowImportingTsExtensions: true,
      skipLibCheck: true,
    },
  });
  put(
    join(root, "AGENTS.md"),
    "Run asd2d skills and inspect --json before editing. Declare uses. Keep scenes reusable and shot patches pure. Validate metadata before previewing trusted scripts. Keep output outside this project.\n",
  );
  for (const k of kinds) mkdirSync(join(root, folder(k)));
  if (!empty) {
    createResource(
      root,
      "scene",
      "main",
      {},
      'import { scene } from "../../asd2d.ts"\nexport default scene({ ground: \'<path d="M120 420H840" stroke="#486179" stroke-width="8"/>\' })\n',
    );
    createResource(
      root,
      "shot",
      "hello",
      {},
      'import { shot, smooth } from "../../asd2d.ts"\nexport default shot(({ t }) => ({ ball: `<circle cx="${160+640*smooth(t)}" cy="${370-230*Math.sin(Math.PI*t)}" r="46" fill="#eb6140"/>` }))\n',
    );
  }
  return { root };
}
function* portableFiles(dir: string): Generator<string> {
  for (const name of readdirSync(directory(dir))) {
    if ([".git", "node_modules", ".DS_Store"].includes(name)) continue;
    const file = join(dir, name);
    if (lstatSync(file).isDirectory()) yield* portableFiles(file);
    else yield regular(file);
  }
}
export function pack(p: Project, path: string) {
  const out = packagePath(path);
  if (inside(p.root, out) || inside(p.root, realpathSync(dirname(out))))
    throw Error("Choose a destination outside project");
  const files = [...portableFiles(p.root)];
  mkdirSync(out);
  for (const file of files) {
    const target = join(out, relative(p.root, file));
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(file, target);
  }
  loadProject(out);
  return { out, files: files.length };
}

export function importResource(target: Project, source: Project, ref: string) {
  const refs = source.closure(ref);
  const plan = new Map<string, string>();
  for (const key of refs) {
    const resource = source.get(key);
    const dir = dirname(resource.file);
    const subdir = folder(resource.kind);
    if (readdirSync(target.root).includes(subdir))
      directory(join(target.root, subdir));
    const existing = target.resources.get(key);
    const files = [...portableFiles(dir)];
    if (existing) {
      const other = dirname(existing.file);
      const local = new Set(
        [...portableFiles(other)].map((file) => relative(other, file)),
      );
      if (
        local.size !== files.length ||
        files.some((file) => {
          const name = relative(dir, file);
          return (
            !local.has(name) ||
            !readFileSync(join(other, name)).equals(readFileSync(file))
          );
        })
      )
        throw Error("Conflicting resource " + key);
    } else
      for (const file of files)
        plan.set(file, join(target.root, relative(source.root, file)));
  }
  for (const [file, dest] of plan) {
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(file, dest, constants.COPYFILE_EXCL);
  }
  loadProject(target.root);
  return { refs, files: plan.size };
}
