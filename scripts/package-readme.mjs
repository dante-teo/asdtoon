import { readFileSync, unlinkSync, writeFileSync } from "node:fs";

const sdk = process.env.npm_package_name === "asdtoon";
const source = sdk ? "../docs/DESIGNS.md" : "../README.md";
const content = readFileSync(new URL(source, import.meta.url), "utf8").replace(
  /\]\((?!#|https?:\/\/)(?:\.\.\/)?([^)]+)\)/g,
  "](https://github.com/dante-teo/asdtoon/blob/main/$1)",
);

if (process.argv[2] === "--clean") {
  if (readFileSync("README.md", "utf8") !== content)
    throw Error("Package README changed during packing");
  unlinkSync("README.md");
} else {
  writeFileSync("README.md", content, { flag: "wx" });
}
