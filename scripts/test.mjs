import { constants } from 'node:os';
import { spawn } from 'node:child_process';

const workers = process.env.TEST_CONCURRENCY ?? '2';
if (!['1', '2'].includes(workers)) {
  console.error('TEST_CONCURRENCY must be 1 or 2');
  process.exit(1);
}

// Node expands these patterns and isolates each matching file in a process.
const child = spawn(process.execPath, [
  '--import=tsx', '--test', `--test-concurrency=${workers}`,
  'tests/*.ts', 'docs/m2/*.test.mjs',
], { stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => child.kill(signal));
}
child.on('exit', (code, signal) => {
  process.exitCode = code ?? 128 + constants.signals[signal];
});
