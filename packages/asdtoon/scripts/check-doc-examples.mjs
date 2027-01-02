import { docSnippets } from "./doc-snippets.mjs";
import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";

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
  for (const { line, source } of docSnippets(text)) {
    const file = resolve("examples", `.snippet-${snippets.size}.mts`);
    snippets.set(file, { path, line, source });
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
