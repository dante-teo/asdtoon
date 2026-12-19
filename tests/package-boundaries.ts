import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

test("portable public entries bundle without host modules or runtime packages", async () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  const entryPoints = Object.keys(manifest.exports)
    .filter((name) => name !== "./node")
    .map((name) =>
      name === "." ? manifest.name : manifest.name + name.slice(1),
    )
    .map((specifier) => fileURLToPath(import.meta.resolve(specifier)));
  const { metafile } = await build({
    entryPoints,
    tsconfig: process.env.TSX_TSCONFIG_PATH,
    platform: "neutral",
    format: "esm",
    bundle: true,
    write: false,
    metafile: true,
    outdir: "out",
    packages: "external",
  });
  for (const [path, output] of Object.entries(metafile.outputs)) {
    assert.deepEqual(
      output.imports,
      [],
      `unexpected runtime imports in ${path}`,
    );
  }
});
