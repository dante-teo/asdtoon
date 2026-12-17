import test from "node:test";
import assert from "node:assert/strict";
import { transport } from "../docs/m5/transport.js";
import { bind } from "../docs/m5/binding.js";
import { Element, mount } from "../docs/m5/host.js";

function fixture(loop?: number) {
  let ms = 0;
  const queue = new Set<() => void>();
  const carrier = new Element("g", {});
  const binding = bind({ carrier }, [1, 0, 0, 1, 0, 0], []);
  const player = transport(
    {
      now: () => ms,
      request(fn) {
        queue.add(fn);
        return () => {
          queue.delete(fn);
        };
      },
    },
    1,
    (time) => binding.apply({ time, world: [1, 0, 0, 1, time * 8, 0] }),
    loop,
  );
  return {
    player,
    queue,
    carrier,
    elapse(delta: number) {
      ms += delta;
    },
    advance(delta: number) {
      ms += delta;
      for (const fn of [...queue]) {
        queue.delete(fn);
        fn();
      }
    },
    expect(x: number) {
      assert.equal(carrier.attrs.transform, `matrix(1 0 0 1 ${x} 0)`);
    },
  };
}
test("pause, seek and terminate at accelerated endpoint", () => {
  const a = fixture();
  a.player.play();
  a.advance(250);
  a.expect(2);
  a.player.pause();
  assert.equal(a.queue.size, 0);
  a.advance(500);
  a.expect(2);
  a.player.seek(0.75);
  a.expect(6);
  a.player.setRate(2);
  a.player.play();
  a.advance(125);
  a.expect(8);
  assert.equal(a.queue.size, 0);
});
test("late one-shot delivery after restart crosses endpoint or loop periods", () => {
  for (const loop of [undefined, 4]) {
    const a = fixture(loop);
    a.player.play();
    const stale = [...a.queue][0]!;
    a.player.pause();
    a.player.play();
    const current = [...a.queue][0]!;
    const writes = a.carrier.writes;
    a.elapse(3375);
    stale();
    a.expect(0);
    assert.equal(a.carrier.writes, writes);
    assert.deepEqual([...a.queue], [current]);
    a.advance(0);
    a.expect(loop ? 2 : 8);
    assert.equal(a.carrier.writes, writes + 1);
    assert.equal(a.queue.size, loop ? 1 : 0);
    a.player.dispose();
    assert.equal(a.queue.size, 0);
  }
});
test("rate changes preserve position and reject unsupported values atomically", () => {
  const a = fixture();
  a.player.play();
  a.advance(250);
  a.player.setRate(2);
  a.expect(2);
  for (const r of [0, -1, Infinity, NaN, Number.MAX_VALUE])
    assert.throws(() => a.player.setRate(r), /rate/);
  a.advance(125);
  a.expect(4);
});
test("half-open loop, independent seeks and unchanged writes", () => {
  const a = fixture(4),
    b = fixture();
  a.player.play();
  a.advance(999);
  a.expect(6);
  const writes = a.carrier.writes;
  b.player.seek(0.5);
  b.expect(4);
  a.advance(0);
  assert.equal(a.carrier.writes, writes);
  a.advance(1);
  a.expect(0);
  a.advance(1250);
  a.expect(2);
  b.expect(4);
});

function probe(duration: number, fps?: number, cue?: (t: number) => void) {
  let ms = 0;
  const calls: number[] = [];
  const callbacks: (() => void)[] = [];
  let active = false;
  const cancel = () => {
    active = false;
  };
  const player = transport(
    {
      now: () => ms,
      request(fn) {
        assert.equal(active, false);
        active = true;
        callbacks.push(fn);
        return cancel;
      },
    },
    duration,
    (t) => {
      calls.push(t);
      cue?.(t);
    },
    fps,
  );
  return {
    player,
    calls,
    callbacks,
    active: () => active,
    tick(time: number) {
      ms = time;
      assert.ok(active);
      active = false;
      callbacks.at(-1)!();
    },
  };
}
test("roundoff at frame, wrap and endpoint boundaries", () => {
  for (const delta of [-0.000001, 0, 0.000001]) {
    for (const loop of [false, true]) {
      const p = probe(loop ? 1 : 0.25, loop ? 4 : undefined);
      p.player.play();
      p.tick(19);
      p.player.setRate(3);
      p.tick(96 + delta);
      if (loop) assert.equal(p.calls.at(-1), delta < 0 ? 0 : 0.25);
      else {
        assert.equal(p.active(), delta < 0);
        assert.equal(p.calls.at(-1) === 0.25, delta >= 0);
      }
    }
    const p = probe(0.8, 5);
    p.player.play();
    p.tick(2400 + delta);
    assert.equal(p.calls.at(-1), delta < 0 ? 0.6 : 0);
  }
});
test("pause inside display and restart after a rejected tick", () => {
  const p = probe(1, undefined, (t) => {
    if (t === 0.25) p.player.pause();
    if (t === 0.5) throw Error("rejected");
  });
  p.player.play();
  p.tick(250);
  assert.equal(p.active(), false);
  assert.deepEqual(p.calls, [0, 0.25]);
  p.player.play();
  assert.throws(() => p.tick(500), /rejected/);
  p.player.seek(0.1);
  p.player.play();
  p.tick(600);
  assert.equal(p.calls.at(-1), 0.2);
});
test("stale request with shared cancel and duplicate frames do not present", () => {
  const p = probe(1, 4);
  p.player.play();
  const stale = p.callbacks[0]!;
  p.player.pause();
  p.player.play();
  stale();
  assert.equal(p.callbacks.length, 2);
  p.tick(200);
  p.tick(200);
  assert.deepEqual(p.calls, [0]);
  p.player.seek(0);
  assert.deepEqual(p.calls, [0, 0]);
});

for (const paused of [true, false])
  test(`dispose (paused=${paused})`, () => {
    const doc = new Element("svg", {});
    const a = mount(doc, "a", ""),
      b = mount(doc, "b", "");
    a.targets.spark.set("opacity", ".90");
    const matrix = [1, 0, 0, 1, 0, 0] as const;
    const binding = bind(a.targets, [...matrix], []);
    const other = bind(b.targets, [...matrix], []);
    let ms = 0,
      restores = 0;
    const requests = new Set<() => void>(),
      listeners = new Set<(v: boolean) => void>();
    const clock = {
      now: () => ms,
      request(fn: () => void) {
        requests.add(fn);
        return () => {
          requests.delete(fn);
        };
      },
    };
    const inputs = new Set<() => void>();
    const input = () => p.seek(1);
    const times: number[] = [];
    const p = transport(
      clock,
      2,
      (time) => {
        times.push(time);
        binding.apply({ time, world: matrix, glow: time / 2 });
      },
      undefined,
      {
        motion: {
          still: 0.25,
          reduced: () => true,
          subscribe(fn) {
            listeners.add(fn);
            return () => {
              listeners.delete(fn);
            };
          },
        },
        restore() {
          inputs.delete(input);
          restores++;
          binding.restore();
        },
      },
    );
    inputs.add(input);
    const change = [...listeners][0]!;
    p.play();
    assert.deepEqual(times, [0.25]);
    assert.equal(requests.size, 0);
    change(false);
    const old = [...requests][0]!;
    change(true);
    change(true);
    old();
    assert.equal(requests.size, 0);
    assert.deepEqual(times, [0.25, 0.25]);
    p.seek(0.5);
    ms = 10000;
    change(false);
    ms += 250;
    const tick = [...requests][0]!;
    requests.delete(tick);
    tick();
    assert.deepEqual(times, [0.25, 0.25, 0.5, 0.75]);
    const stale = [...requests][0]!;
    const sibling = transport(clock, 2, (time) =>
      other.apply({ time, world: matrix, glow: time / 2 }),
    );
    sibling.play();
    const siblingTick = [...requests].at(-1)!;
    if (paused) p.pause();
    const { carrier, spark } = a.targets,
      writes = carrier.writes + spark.writes;
    p.dispose();
    p.dispose();
    change(true);
    stale();
    input();
    p.play();
    assert.equal(inputs.size + listeners.size, 0);
    assert.equal(restores, 1);
    assert.equal(carrier.writes + spark.writes, writes + 2);
    assert.ok(!Object.hasOwn(carrier.attrs, "transform"));
    assert.equal(spark.attrs.opacity, ".90");
    assert.deepEqual([...requests], [siblingTick]);
    ms += 500;
    requests.delete(siblingTick);
    siblingTick();
    assert.equal(b.targets.spark.attrs.opacity, "0.25");
    assert.equal(requests.size, 1);
    sibling.dispose();
    assert.equal(requests.size, 0);
    for (const copy of [a, b]) {
      copy.verifyOwnership();
      assert.deepEqual(copy.snapshot(), copy.after);
    }
  });

test("still display can opt in; registration can suspend before returning", () => {
  let notify!: (v: boolean) => void;
  let displays = 0,
    cancels = 0;
  const p = transport(
    {
      now: () => 0,
      request() {
        notify(true);
        return () => {
          cancels++;
        };
      },
    },
    1,
    () => {
      if (++displays === 1) notify(false);
    },
    undefined,
    {
      motion: {
        still: 0.5,
        reduced: () => true,
        subscribe(fn) {
          notify = fn;
          return () => {};
        },
      },
    },
  );
  p.play();
  assert.equal(cancels, 1);
  assert.equal(displays, 2);
  p.dispose();
  assert.equal(cancels, 1);
});

test("cleanup continues after cancellation throws", () => {
  const events: string[] = [];
  const p = transport(
    {
      now: () => 0,
      request: () => () => {
        throw Error("cancel");
      },
    },
    1,
    () => {},
    undefined,
    {
      motion: {
        still: 0,
        reduced: () => false,
        subscribe: () => () => {
          events.push("unsubscribe");
        },
      },
      restore: () => events.push("restore"),
    },
  );
  p.play();
  assert.throws(() => p.dispose(), /cancel/);
  p.dispose();
  assert.deepEqual(events, ["unsubscribe", "restore"]);
});

for (const fail of ["display", "subscribe"])
  test(`rollback after ${fail} failure`, () => {
    const events: string[] = [];
    assert.throws(
      () =>
        transport(
          { now: () => 0, request: () => () => {} },
          1,
          () => {
            events.push("write");
            if (fail === "display") throw Error(fail);
          },
          undefined,
          {
            motion: {
              still: 0,
              reduced: () => true,
              subscribe(fn) {
                if (fail === "subscribe") {
                  fn(true);
                  throw Error(fail);
                }
                return () => events.push("unsubscribe");
              },
            },
            restore: () => events.push("restore"),
          },
        ),
      new RegExp(fail),
    );
    assert.deepEqual(
      events,
      fail === "display"
        ? ["write", "unsubscribe", "restore"]
        : ["write", "restore"],
    );
  });
