import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkRender } from './perf-protocol.mjs';

function run(script, flags = []) {
  const path = fileURLToPath(new URL(script, import.meta.url));
  return JSON.parse(execFileSync(process.execPath, [...flags, path], { encoding: 'utf8', env: {} }));
}
const renders = Array.from({ length: 3 }, () => run('../assessment/cross-character.mjs'));
renders.forEach(record => checkRender(record));
const heap = run('./heap.mjs', ['--expose-gc']);
console.log(JSON.stringify({ renders, heap }, null, 2));
