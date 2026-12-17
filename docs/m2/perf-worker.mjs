import { execFileSync } from 'node:child_process';

// Keep measurement workers independent of the invoking shell's Node options.
export function runWorker(args) {
  return JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8', env: {} }));
}
