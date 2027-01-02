import ts from "typescript";
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) =>
  readFileSync(new URL(path, root), "utf8").replaceAll("\r\n", "\n").trim();
const manual = read("../../README.md").split(/^(?=## )/m);
const designs = read("../../docs/DESIGNS.md").split(/^(?=## )/m);
function section(heading, subheading, guide = manual) {
  const block = guide.find((part) => part.startsWith("## " + heading + "\n"));
  if (!block) throw Error("Missing guide section " + heading);
  if (!subheading) return block.trim();
  const part = block
    .split(/^(?=### )/m)
    .find((part) => part.startsWith("### " + subheading + "\n"));
  if (!part) throw Error("Missing guide section " + subheading);
  return part.trim();
}
function skill(path) {
  const source = read(path);
  const match = /^---\nname: ([^\n]+)\n[\s\S]*?\n---\n+/.exec(source);
  if (!match) throw Error("Missing skill name in " + path);
  return { alias: match[1], content: source.slice(match[0].length) };
}
const sdk = (heading) => section(heading, undefined, designs);
function helpers() {
  const entry = fileURLToPath(new URL("dist/index.d.ts", root));
  const program = ts.createProgram([entry], {
    module: ts.ModuleKind.NodeNext,
    types: [],
  });
  const checker = program.getTypeChecker();
  const exports = checker.getExportsOfModule(
    checker.getSymbolAtLocation(program.getSourceFile(entry)),
  );
  const lines = [];
  for (const symbol of exports) {
    const target =
      symbol.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(symbol)
        : symbol;
    for (const decl of target.declarations ?? []) {
      if (ts.isFunctionDeclaration(decl) || ts.isVariableDeclaration(decl))
        lines.push(
          decl
            .getText()
            .replace(/\s+/g, " ")
            .replace(/^export declare /, ""),
        );
    }
  }
  return [
    "## Public helpers",
    "Import from ../../asd2d.ts in resource modules.",
    "```ts",
    ...lines.sort(),
    "```",
  ].join("\n");
}
const studio = skill("skills/asd2d/SKILL.md");
const animator = skill("../asdtoon/skills/asdtoon-animator/SKILL.md");
const guides = [];
function guide(id, summary, source, route) {
  const lesson = typeof source === "string" ? { content: source } : source;
  const workflow = route && { topic: id, ...route };
  guides.push({ id, summary, ...lesson, workflow });
}
guide(
  "start",
  "Create and preview your first animation",
  section("First production"),
);
guide("studio", "Follow the ASD2D production workflow", studio);
guide(
  "project",
  "Inspect resources, manifests and dependencies",
  section("Project model").split("\n### ")[0],
  {
    task: "Inspect a project",
    workflow: "inspect --ref → validate",
    alternatives: "inspect without --ref lists all resources",
  },
);
guide(
  "assets",
  "Import a cast and repair missing dependencies",
  ["Reuse the Signal pilot", "Fix a missing dependency"]
    .map((title) => section("Project model", title))
    .join("\n\n"),
  {
    task: "Reuse characters",
    workflow: "import --source → inspect → pack",
    alternatives: "add for new assets",
  },
);
guide(
  "scenes",
  "Set up a scene and schedule character cues",
  section("Directing a shot", "Scenes"),
  {
    task: "Direct a performance",
    workflow: "scene → use → shot",
    alternatives: "read animator and actions for gestures",
  },
);
guide(
  "shots",
  "Direct a shot with frame timing and SVG overlays",
  section("Directing a shot", "Shots"),
);
guide("animator", "Animate gestures, props and character turns", {
  alias: animator.alias,
  content:
    "## Animator studies\n\nThe setup commands apply only when running the standalone studies.\n\n" +
    animator.content,
});
guide("rigs", "Build rigs and character instances", sdk("Rigs and instances"));
guide(
  "actions",
  "Schedule actions and pose overrides",
  sdk("Authoring an action"),
);
guide(
  "attachments",
  "Control sockets, grip and prop contact",
  sdk("Attachments"),
);
guide(
  "faces",
  "Map expressions to artwork",
  sdk("Mapping controls to artwork"),
);
guide(
  "clothing",
  "Draw layers and deformable limbs",
  sdk("Connected geometry and clothing"),
);
guide("helpers", "Read public TypeScript signatures", helpers());
guide(
  "api",
  "Look up ASDTOON helpers and motion retargeting",
  sdk("Public API"),
);
guide(
  "review",
  "Scrub frames and check deterministic playback",
  section("Preview and rendering", "Review"),
  {
    task: "Check frame order",
    workflow: "preview --interactive → review",
    alternatives: "benchmark for timings",
  },
);
guide(
  "render",
  "Render PNGs, use fonts and manage cached frames",
  section("Preview and rendering", "Render"),
);
guide(
  "delivery",
  "Export movies, OpenCut edits and ASD3D plates",
  section("Delivery"),
  {
    task: "Export a movie",
    workflow: "render --movie mp4 → verify",
    alternatives: "--movie prores for alpha or --opencut for editing",
  },
);
writeFileSync(new URL("dist/guides.json", root), JSON.stringify(guides));
