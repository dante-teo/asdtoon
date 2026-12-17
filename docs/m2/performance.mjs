import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkRender, checkHeap } from './perf-protocol.mjs';

export async function runWorker(script, flags = [], { validate, readyDeadline } = {}) {
  const path = fileURLToPath(new URL(script, import.meta.url));
  // execFile collects bounded output and calls back after the child's pipes close.
  const output = await new Promise((resolve, reject) => {
    let timer, phase = readyDeadline === undefined ? 'execution' : 'startup';
    let expired;
    const child = execFile(process.execPath, [...flags, path], { env: {}, killSignal: 'SIGKILL' },
      (error, stdout, stderr) => {
        clearTimeout(timer);
        const diagnostic = `${path} (exit ${child.exitCode}, signal ${child.signalCode}): ${stderr.trim() || 'no stderr'}`;
        if (expired || error) reject(new Error(`${expired || 'worker failed'}: ${diagnostic}`, { cause: error }));
        else if (readyDeadline !== undefined && phase === 'startup') reject(new Error(`worker exited before ready: ${diagnostic}`));
        else resolve({ stdout: readyDeadline === undefined ? stdout : stdout.slice('ready\n'.length), diagnostic });
      });
    function arm(ms) {
      timer = setTimeout(() => { expired = `${phase} timed out`; child.kill('SIGKILL'); }, ms);
    }
    arm(120_000);
    if (readyDeadline !== undefined) {
      let prefix = '';
      child.stdout.on('data', chunk => {
        if (phase !== 'startup' || expired) return;
        prefix += chunk;
        if (prefix.startsWith('ready\n')) {
          clearTimeout(timer);
          phase = 'execution';
          arm(readyDeadline);
        }
      });
    }
  });
  let record;
  try { record = JSON.parse(output.stdout); }
  catch (cause) { throw new Error(`invalid JSON from ${output.diagnostic}`, { cause }); }
  try { validate?.(record); }
  catch (cause) { throw new Error(`invalid record from ${output.diagnostic}`, { cause }); }
  return record;
}

export async function benchmark() {
  const renders = [];
  for (let i = 0; i < 3; i++) renders.push(await runWorker('../assessment/cross-character.mjs', [], { validate: checkRender }));
  const heap = await runWorker('./heap.mjs', ['--expose-gc'], { validate: record => checkHeap(record, renders[0].environment) });
  return { renders, heap };
}
if (import.meta.main) console.log(JSON.stringify(await benchmark(), null, 2));
