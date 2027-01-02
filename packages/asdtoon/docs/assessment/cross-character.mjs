import assert from 'node:assert/strict';
import { frames } from 'asdtoon';
import { createBaseline, checkBaseline } from '../m2/fixtures.mjs';
import { environment, workload, medianMs } from '../m2/perf-protocol.mjs';

const baseline = createBaseline();
checkBaseline(baseline);
assert.equal(baseline.scenes.length, workload.scenes);
function renderPass() {
  for (const scene of baseline.scenes) {
    for (let i = workload.firstFrame; i <= workload.lastFrame; i++) scene.renderSVG(frames(i));
  }
}
renderPass();
const passMs = [];
for (let pass = 0; pass < workload.timedPasses; pass++) {
  const start = performance.now();
  renderPass();
  passMs.push(performance.now() - start);
}
console.log(JSON.stringify({ pid: process.pid, environment, workload, passMs,
  medianMs: medianMs(passMs), peakKiB: process.resourceUsage().maxRSS }));
