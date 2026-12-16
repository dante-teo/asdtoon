import assert from 'node:assert/strict';
import test from 'node:test';
import { checkRender, environment, workload, medianMs } from './perf-protocol.mjs';

test('five-pass median uses numeric order; reject incompatible evidence', () => {
  const passMs = [10, 2, 21, 3, 1];
  assert.equal(medianMs(passMs), 3);
  const record = { environment, workload, passMs, medianMs: 3, peakKiB: 1 };
  checkRender(record);
  for (const change of [{ medianMs: 2 }, { peakKiB: Infinity }, { workload: {} },
    { passMs: [1, 2, 3, 4, NaN] }, { environment: {} }]) {
    assert.throws(() => checkRender({ ...record, ...change }));
  }
});

test('published processes have comparable render and retained-heap measurements', async () => {
  const { readFile } = await import('node:fs/promises');
  const { renders, heap } = JSON.parse(await readFile(new URL('./performance-results.json', import.meta.url), 'utf8'));
  assert.equal(renders.length, 3);
  const reference = renders[0].environment;
  for (const key of Object.keys(environment)) assert.ok(typeof reference[key] === 'string' && reference[key].length);
  for (const record of renders) checkRender(record, reference);
  assert.deepEqual(heap.environment, reference);
  assert.equal(heap.fixture, 'examples/geometry.ts:geometryActor');
  assert.equal(heap.gcAvailable, true);
  const checkBytes = n => assert.ok(Number.isSafeInteger(n) && n >= 0);
  checkBytes(heap.baselineBytes);
  assert.deepEqual(heap.samples.map(s => s.count), [1, 10, 100]);
  for (const sample of heap.samples) {
    checkBytes(sample.liveBytes);
    checkBytes(sample.releasedBytes);
  }
});

test('runner isolates workers from parent NODE_OPTIONS', async () => {
  const { execFileSync } = await import('node:child_process');
  const runner = new URL('./performance.mjs', import.meta.url).href;
  // Set the option after startup: a worker inheriting it would fail to start.
  const script = `process.env.NODE_OPTIONS = '--not-a-node-option'; await import(${JSON.stringify(runner)})`;
  const report = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8' }));
  assert.equal(report.renders.length, 3);
  assert.equal(report.heap.gcAvailable, true);
});
