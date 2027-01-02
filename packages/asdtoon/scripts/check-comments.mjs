import { docSnippets } from "./doc-snippets.mjs";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parsers } from "prettier/plugins/typescript";
import { parsers as yaml } from "prettier/plugins/yaml";

const python = `
import ast, io, tokenize, sys
source = sys.stdin.read()
for token in tokenize.generate_tokens(io.StringIO(source).readline):
    if token.type == tokenize.COMMENT:
        print(token.start[0])
for node in ast.walk(ast.parse(source)):
    if isinstance(node, (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)) and ast.get_docstring(node) is not None:
        print(node.body[0].lineno)
`;

const ruby = `
require "ripper"
Ripper.lex(STDIN.read).each do |position, kind, text|
  puts position.first if [:on_comment, :on_embdoc_beg].include?(kind)
end
`;

function shellLines(source) {
  const lines = [];
  const stack = [];
  const pending = [];
  let quote = "",
    boundary = true;
  const rows = source.split(/\r?\n/);
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    let continued = false;
    for (let i = 0; i < row.length; i++) {
      const c = row[i];
      if (c === "\\" && quote !== "'") {
        if (++i === row.length) continued = true;
        else boundary = false;
        continue;
      }
      if (quote && c === quote) {
        quote = "";
        boundary = false;
      } else if (quote === "'") continue;
      else if (row.startsWith("$(", i) || (!quote && c === "(")) {
        if (c === "$") i++;
        stack.push(quote);
        quote = "";
        boundary = true;
      } else if (quote) continue;
      else if (c === ")" && stack.length) {
        quote = stack.pop();
        boundary = false;
      } else if (c === "'" || c === '"') quote = c;
      else if (c === "#" && boundary) {
        lines.push(index + 1);
        break;
      } else if (row.startsWith("<<<", i)) {
        i += 2;
        boundary = true;
      } else if (row.startsWith("<<", i)) {
        const match = row
          .slice(i)
          .match(/^<<(-?)[ \t]*(?:'([^']*)'|"([^"]*)"|\\?([^\s;|&()<>]+))/);
        if (match) {
          pending.push({
            tabs: !!match[1],
            delimiter: match[2] ?? match[3] ?? match[4],
          });
          i += match[0].length - 1;
        }
        boundary = false;
      } else boundary = /[\s;|&()<>]/.test(c);
    }
    if (continued || quote) continue;
    boundary = true;
    for (const { tabs, delimiter } of pending) {
      const start = index + 1;
      while (++index < rows.length) {
        const body = rows[index];
        if ((tabs ? body.replace(/^\t+/, "") : body) === delimiter) break;
      }
      if (/^(js|ts|javascript|typescript)$/i.test(delimiter)) {
        for (const line of commentLines(
          "stdin.ts",
          rows.slice(start, index).join("\n"),
        ))
          lines.push(start + line);
      }
    }
    pending.length = 0;
  }
  return lines;
}

function yamlLines(node, workflow, parentKey) {
  if (!node || typeof node !== "object") return [];
  if (node.type === "comment") return [node.position.start.line];
  const lines = [];
  if (node.type === "mappingItem") {
    const [key, value] = node.children;
    const name = key.children[0]?.value;
    const script = value?.children[0];
    if (
      workflow &&
      parentKey === "steps" &&
      name === "run" &&
      typeof script?.value === "string"
    ) {
      const offset =
        script.position.start.line - (script.type.startsWith("block") ? 0 : 1);
      for (const line of shellLines(script.value)) lines.push(offset + line);
    }
    parentKey = name;
  }
  return lines.concat(
    Object.values(node).flatMap((child) =>
      yamlLines(child, workflow, parentKey),
    ),
  );
}

export function commentLines(file, source) {
  if (/\.ya?ml$/.test(file))
    return yamlLines(
      yaml.yaml.parse(source),
      file.startsWith(".github/workflows/"),
    );
  if (/^(?:packages\/[^/]+\/)?(?:README[^/]*|docs\/.*)\.md$/.test(file))
    return [...docSnippets(source)].flatMap(({ line, source }) =>
      commentLines("snippet.mts", source).map((n) => line + n - 1),
    );
  let lines;
  if (/\.(py|rb)$/.test(file)) {
    const command = file.endsWith(".py")
      ? ["python3", "-c", python]
      : ["ruby", "-e", ruby];
    lines = execFileSync(command[0], command.slice(1), {
      input: source,
      encoding: "utf8",
    })
      .split("\n")
      .filter(Boolean)
      .map(Number);
  } else if (/\.(sh|bash)$/.test(file)) lines = shellLines(source);
  else if (/\.[cm]?[jt]sx?$/.test(file)) {
    lines = parsers.typescript
      .parse(source, { filepath: file })
      .comments.map((comment) => comment.loc.start.line);
  } else return [];
  return lines.filter((line) => line !== 1 || !source.startsWith("#!"));
}

if (import.meta.main) {
  const files = execFileSync(
    "git",
    ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { encoding: "utf8" },
  ).split("\0");
  for (const file of files) {
    if (!/\.(?:[cm]?[jt]sx?|py|rb|sh|bash|md|ya?ml)$/.test(file)) continue;
    if (process.argv.includes("--portable") && /\.(py|rb)$/.test(file))
      continue;
    try {
      for (const line of commentLines(file, readFileSync(file, "utf8"))) {
        console.error(`${file}:${line}: remove code comment`);
        process.exitCode = 1;
      }
    } catch (error) {
      if (error.code === "ENOENT" && error.path === file) continue;
      console.error(`${file}: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
