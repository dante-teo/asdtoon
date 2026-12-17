import assert from 'node:assert/strict';
import os from 'node:os';

export const environment = {
  runtime: process.version, platform: process.platform, release: os.release(),
  arch: process.arch, cpu: os.cpus()?.[0]?.model || null,
  loading: 'asdtoon package exports (dist), native Node TS examples',
};
export const workload = {
  fixture: 'docs/m2/fixtures.mjs:createBaseline + checkBaseline', scenes: 6,
  fps: 60, firstFrame: 0, lastFrame: 60, rendersPerPass: 366,
  warmupPasses: 1, timedPasses: 5,
};
export function medianMs(times) {
  assert.ok(Array.isArray(times));
  assert.equal(times.length, workload.timedPasses);
  assert.ok([...times].every(t => Number.isFinite(t) && t >= 0));
  return [...times].sort((a, b) => a - b)[2];
}
export function checkRender(record, expectedEnvironment = environment) {
  for (const key of Object.keys(environment)) {
    assert.ok(typeof expectedEnvironment[key] === 'string' && expectedEnvironment[key].trim(),
      `Cannot compare evidence: missing environment field ${key}`);
  }
  assert.deepEqual(record.environment, expectedEnvironment);
  assert.deepEqual(record.workload, workload);
  assert.equal(record.medianMs, medianMs(record.passMs));
  assert.ok(Number.isFinite(record.peakKiB) && record.peakKiB > 0);
}

export function checkHeap(heap, reference) {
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
}
