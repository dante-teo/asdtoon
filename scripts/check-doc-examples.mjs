import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";

// Treat each published TypeScript fence as a standalone consumer entry. Tutorials
// that copy orb.ts beside the entry resolve it from the shipped examples folder.
const options = {
  strict: true,
  noEmit: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.NodeNext,
  skipLibCheck: true,
};
const host = ts.createCompilerHost(options);
const snippets = new Map();
for (const path of globSync(["README*.md", "docs/**/*.md"])) {
  const text = readFileSync(path, "utf8");
  for (const match of text.matchAll(
    /^`{3}(?:ts|typescript)\r?\n([\s\S]*?)^`{3}\s*$/gm,
  )) {
    const line = text.slice(0, match.index).split("\n").length + 1;
    const file = resolve("examples", `.snippet-${snippets.size}.mts`);
    snippets.set(file, { path, line, source: match[1] });
  }
}
const read = host.readFile.bind(host);
host.readFile = (file) => snippets.get(file)?.source ?? read(file);
const program = ts.createProgram([...snippets.keys()], options, host);
for (const diagnostic of ts.getPreEmitDiagnostics(program)) {
  const file = diagnostic.file;
  const snippet = snippets.get(file?.fileName);
  const offset =
    file && diagnostic.start !== undefined
      ? file.getLineAndCharacterOfPosition(diagnostic.start).line
      : 0;
  console.error(
    `${snippet?.path ?? file?.fileName ?? "tsc"}:${(snippet?.line ?? 1) + offset}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}`,
  );
  process.exitCode = 1;
}
console.log(`Checked ${snippets.size} published TypeScript examples`);
