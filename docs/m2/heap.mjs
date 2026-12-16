import assert from 'node:assert/strict';
import { geometryActor } from '../../examples/geometry.ts';
import { environment } from './perf-protocol.mjs';

const report = { environment, fixture: 'examples/geometry.ts:geometryActor', gcAvailable: typeof global.gc === 'function' };
if (report.gcAvailable) {
  const actor = () => {
    const a = geometryActor();
    a.evaluate(0.5);
    return a;
  };
  const measure = () => {
    global.gc();
    const bytes = process.memoryUsage().heapUsed;
    assert.ok(Number.isFinite(bytes));
    return bytes;
  };
  for (let i = 0; i < 100; i++) actor();
  report.baselineBytes = measure();
  report.samples = [1, 10, 100].map(count => {
    const live = Array.from({ length: count }, actor);
    const liveBytes = measure();
    live.length = 0;
    return { count, liveBytes, releasedBytes: measure() };
  });
}
console.log(JSON.stringify(report));
