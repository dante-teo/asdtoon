import assert from 'node:assert/strict';
import test from 'node:test';
import { checkHeap, checkRender, workload, medianMs } from './perf-protocol.mjs';

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runWorker } from './performance.mjs';

test('five-pass median uses numeric order; reject incompatible evidence', () => {
  const passMs = [10, 2, 21, 3, 1];
  assert.equal(medianMs(passMs), 3);
  const reference = { runtime: 'node', platform: 'test', release: '1', arch: 'test', cpu: 'fixture CPU', loading: 'fixture' };
  const record = { environment: reference, workload, passMs, medianMs: 3, peakKiB: 1 };
  checkRender(record, reference);
  const unavailable = { ...reference, cpu: null };
  assert.throws(() => checkRender({ ...record, environment: unavailable }, unavailable), /missing environment field cpu/);
  for (const change of [{ medianMs: 2 }, { peakKiB: Infinity }, { workload: {} },
    { passMs: [1, 2, 3, 4, NaN] }, { environment: {} }]) {
    assert.throws(() => checkRender({ ...record, ...change }, reference));
  }
});

test('published processes have comparable render and retained-heap measurements', async () => {
  const { readFile } = await import('node:fs/promises');
  const { renders, heap } = JSON.parse(await readFile(new URL('./performance-results.json', import.meta.url), 'utf8'));
  assert.equal(renders.length, 3);
  const reference = renders[0].environment;
  for (const record of renders) checkRender(record, reference);
  checkHeap(heap, reference);
  assert.throws(() => checkHeap({ ...heap, samples: [] }, reference));
  assert.throws(() => checkHeap({ ...heap, baselineBytes: -1 }, reference));
});

test('runner isolates workers from parent NODE_OPTIONS', async () => {
  const { execFileSync } = await import('node:child_process');
  const helper = new URL('./perf-worker.mjs', import.meta.url).href;
  // Probe the same subprocess launcher without timing renders or collecting heaps.
  const script = `process.env.NODE_OPTIONS = '--not-a-node-option';
    const { runWorker } = await import(${JSON.stringify(helper)});
    console.log(JSON.stringify(runWorker(['--expose-gc', '-e',
      'console.log(JSON.stringify([typeof global.gc, process.env.NODE_OPTIONS ?? null]))'])));`;
  const output = execFileSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(output), ['function', null]);
});

test('worker launch isolates options and diagnoses failures', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'm2-worker-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  function fixture(name, source) {
    const path = join(dir, `${name}.mjs`);
    writeFileSync(path, source);
    return pathToFileURL(path);
  }
  const original = process.env.NODE_OPTIONS;
  t.after(() => {
    if (original === undefined) delete process.env.NODE_OPTIONS;
    else process.env.NODE_OPTIONS = original;
  });
  process.env.NODE_OPTIONS = '--not-a-node-option';
  const probe = fixture('probe', `console.log(JSON.stringify([process.execArgv, typeof global.gc, process.env.NODE_OPTIONS]))`);
  assert.deepEqual(await runWorker(probe, ['--expose-gc']), [['--expose-gc'], 'function', null]);
  await assert.rejects(() => runWorker(fixture('failure', `console.error('detail'); process.exit(7)`)), /failure\.mjs \(exit 7, signal null\): detail/);
  await assert.rejects(() => runWorker(fixture('malformed', `console.log('{'); console.error('detail')`)), /invalid JSON.*malformed\.mjs \(exit 0, signal null\): detail/);
  const incomplete = { environment: {}, fixture: 'examples/geometry.ts:geometryActor', gcAvailable: true, baselineBytes: 0 };
  const invalid = fixture('incomplete', `console.log('${JSON.stringify(incomplete)}'); console.error('detail')`);
  await assert.rejects(runWorker(invalid, [], { validate: record => checkHeap(record, {}) }), error => {
    assert.match(error.message, /invalid record.*incomplete\.mjs \(exit 0, signal null\): detail/);
    assert.ok(error.cause instanceof TypeError);
    return true;
  });
  const stall = fixture('stall', `setInterval(() => {}, 60000); console.error('running', process.pid); console.log('ready')`);
  await assert.rejects(runWorker(stall, [], { readyDeadline: 1 }), error => {
    const match = /execution timed out: .*stall\.mjs \(exit null, signal SIGKILL\): running (\d+)/.exec(error.message);
    assert.ok(match, error.message);
    assert.throws(() => process.kill(Number(match[1]), 0), { code: 'ESRCH' });
    return true;
  });
});
