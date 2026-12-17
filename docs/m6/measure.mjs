import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { frames, seconds } from "asdtoon";
import { designs, secondary, damp } from "../../examples/secondary.ts";
import { sample } from "../../examples/spatial-score.ts";

const fps = 24,
  horizon = 4,
  tolerance = 0.05,
  window = 2,
  rate = 192;
const rest = () => ({ angle: 0, velocity: 0 });
const times = Array.from({ length: fps * horizon }, (_, i) => (i + 0.5) / fps);
const rows = [],
  peaks = [];
function finite(x) {
  assert.ok(Number.isFinite(x));
  return x;
}
// Independent explicit midpoint integration. Freeze forcing at the substep
// midpoint so discontinuities on grid boundaries affect only the new interval.
function reference(force, p, hz) {
  let x = 0,
    v = 0;
  const result = [];
  const stiffness = p.decay ** 2 + p.frequency ** 2,
    h = 1 / hz;
  for (let i = 0; i < horizon * hz; i++) {
    const target = force((i + 0.5) * h),
      acc = (x, v) => stiffness * (target - x) - 2 * p.decay * v;
    const vm = v + (h / 2) * acc(x, v),
      am = acc(x + (h / 2) * v, vm);
    x += h * vm;
    v += h * am;
    if ((i + 1) % (hz / fps) === hz / fps / 2) result.push(finite(x));
  }
  assert.equal(result.length, times.length);
  return result;
}
function makeBounded(p, force, lookback = window) {
  return (t) => {
    const span = Math.min(t, lookback),
      n = Math.ceil(span * rate),
      h = span / n;
    let state = rest();
    for (let j = 0; j < n; j++)
      state = damp(h, state, force(t - span + (j + 0.5) * h), p);
    return { angle: state.angle, n };
  };
}
for (const [design, params] of Object.entries(designs)) {
  const exact = secondary(design, "analytical"),
    phase = secondary(design, "phase");
  for (const [channel, p] of params.entries())
    for (const profile of ["cue", "tip"]) {
      const force = (t) => {
        const u = t - p.delay;
        return profile === "tip"
          ? (p.gain * sample(u).tip.x) / 30
          : u < 1
            ? 0
            : u < 1.5
              ? p.gain
              : -p.gain;
      };
      const ref = reference(force, p, 6144),
        coarse = reference(force, p, 3072);
      function compare(method, get, expect, limit = tolerance) {
        let peak;
        times.forEach((time, i) => {
          const value = finite(get(time, i)),
            error = finite(Math.abs(value - ref[i]));
          const row = {
            design,
            channel,
            profile,
            method,
            time,
            fps,
            units: "deg",
            value,
            reference: ref[i],
            error,
          };
          rows.push(row);
          if (!peak || error > peak.error) peak = row;
        });
        peaks.push({ ...peak, tolerance: limit });
        assert.equal(peak.error <= limit, expect);
      }
      compare(
        "reference refinement",
        (_, i) => coarse[i],
        true,
        tolerance / 10,
      );
      if (profile === "cue") {
        compare("analytical", (t) => exact.at(t).channels[channel].angle, true);
        compare(
          "phase (artistic)",
          (t) => phase.at(t).channels[channel].angle,
          false,
        );
      } else {
        // Retain only samples at the original segment boundaries.
        compare(
          "cue-held control",
          (t) => {
            let state = rest(),
              a = 0;
            for (const b of [1 + p.delay, 1.5 + p.delay, t]) {
              state = damp(Math.min(t, b) - a, state, force(a), p);
              if (b >= t) break;
              a = b;
            }
            return state.angle;
          },
          false,
        );
        const query = makeBounded(p, force);
        const fullPrefix = makeBounded(p, force, Infinity);
        compare("bounded", (t) => query(t).angle, true);
        // Same step grid, but retain the entire prefix to isolate window loss.
        let truncation = 0;
        for (const t of times)
          truncation = Math.max(
            truncation,
            finite(Math.abs(query(t).angle - fullPrefix(t).angle)),
          );
        peaks.at(-1).maxWindowDifference = truncation;
        const baseline = times.map(query);
        for (const f of [24, 60]) {
          const coldQuery = makeBounded(p, force);
          for (let i = 0; i < times.length; i++) {
            const j = (i * 37 + 53) % times.length;
            const address = frames(((j + 0.5) * f) / fps);
            const t = seconds(address, f);
            assert.equal(t, times[j]);
            assert.deepEqual(coldQuery(t), baseline[j]);
          }
        }
        for (const t of [2, 20, 2000]) assert.equal(query(t).n, window * rate);
      }
    }
}
// Timings are observations, never pass/fail thresholds.
const p = designs.needle[0],
  force = (t) => (p.gain * sample(t).tip.x) / 30;
const timedQuery = makeBounded(p, force);
const cost = [2, 20, 2000].map((time) => {
  let checksum = 0;
  const start = performance.now();
  for (let i = 0; i < 1000; i++) checksum += timedQuery(time + i / 1000).angle;
  return {
    time,
    queries: 1000,
    elapsedMs: finite(performance.now() - start),
    checksum: finite(checksum),
  };
});
console.log(
  JSON.stringify({
    peaks,
    rows,
    cost,
    runtime: [process.version, process.platform, process.arch],
  }),
);
