import { build } from "esbuild";
import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { fastTests, integrationTests } from "./test-files.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const focused = process.argv.slice(2);
const entryPoints = focused.length
  ? focused
  : globSync([...fastTests, ...integrationTests], { cwd: root });
const { metafile } = await build({
  absWorkingDir: root,
  entryPoints,
  bundle: true,
  write: false,
  metafile: true,
  platform: "node",
  packages: "external",
  format: "esm",
  outdir: "out",
  tsconfig: "tsconfig.test.json",
});

const network = /^(?:node:)?(?:net|tls|dgram|http|https|http2|dns)(?:\/|$)/;
for (const [path, { imports }] of Object.entries(metafile.inputs)) {
  for (const dep of imports) {
    if (network.test(dep.path)) {
      console.error(`${path}: ${dep.path} belongs in the E2E suite`);
      process.exitCode = 1;
    }
    if (
      dep.path === "@resvg/resvg-js" &&
      !path.startsWith("tests/integration/")
    ) {
      console.error(`${path}: ${dep.path} belongs in the integration suite`);
      process.exitCode = 1;
    }
  }
  if (!path.startsWith("tests/") && !path.endsWith(".test.mjs")) continue;
  const source = ts.createSourceFile(
    path,
    readFileSync(resolve(root, path), "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  function inspect(node) {
    if (
      ts.isNewExpression(node) &&
      node.expression.getText(source) === "Promise"
    ) {
      const fn = node.arguments?.[0];
      if (
        fn &&
        (ts.isFunctionExpression(fn) || ts.isArrowFunction(fn)) &&
        fn.parameters.length
      ) {
        const resolveName = fn.parameters[0].name.getText(source);
        function timer(child) {
          if (ts.isFunctionLike(child)) return;
          if (
            ts.isCallExpression(child) &&
            child.expression.getText(source) === "setTimeout" &&
            child.arguments[0]?.getText(source) === resolveName
          ) {
            const { line } = source.getLineAndCharacterOfPosition(
              child.getStart(source),
            );
            console.error(
              `${path}:${line + 1}: wait for completion or advance a test clock`,
            );
            process.exitCode = 1;
          }
          ts.forEachChild(child, timer);
        }
        timer(fn.body);
      }
    }
    ts.forEachChild(node, inspect);
  }
  inspect(source);
}
