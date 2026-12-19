import { fileURLToPath } from "node:url";
import { constants } from "node:os";
import { spawn } from "node:child_process";

import { fastTests, integrationTests } from "./test-files.mjs";

const workers = process.env.TEST_CONCURRENCY ?? "2";
if (!["1", "2"].includes(workers)) {
  console.error("TEST_CONCURRENCY must be 1 or 2");
  process.exit(1);
}

const args = process.argv.slice(2);
const integration = args[0] === "--integration";
if (integration) args.shift();
const built = args[0] === "--dist";
if (built) args.shift();
const patterns = integration ? integrationTests : fastTests;
const files = [],
  filters = [];
for (const arg of args) {
  if (arg.startsWith("--test-name-pattern=")) filters.push(arg);
  else if (arg === "--") continue;
  else if (arg.startsWith("-")) throw new Error(`Unknown test option: ${arg}`);
  else files.push(arg);
}
// Inherit the same paths in example subprocesses, even with a different cwd.
process.env.TSX_TSCONFIG_PATH = fileURLToPath(
  new URL(
    built ? "../tsconfig.json" : "../tsconfig.test.json",
    import.meta.url,
  ),
);

// Node expands these patterns and isolates each matching file in a process.
const child = spawn(
  process.execPath,
  [
    "--import=tsx",
    "--test",
    `--test-reporter=${new URL("./test-reporter.mjs", import.meta.url)}`,
    `--test-concurrency=${workers}`,
    ...filters,
    ...(files.length ? files : patterns),
  ],
  { stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => child.kill(signal));
}
child.on("exit", (code, signal) => {
  process.exitCode = code ?? 128 + constants.signals[signal];
});
