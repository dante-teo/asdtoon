/** Host requests are asynchronous and one-shot; now() is monotonic milliseconds. */
export interface Clock {
  now(): number;
  request(tick: () => void): () => void;
}

// Allow for roundoff in sums of scaled clock intervals at grid boundaries.
function near(a: number, b: number) {
  return (
    Number.isFinite(b) &&
    Math.abs(a - b) <= 4 * Number.EPSILON * Math.max(Math.abs(a), Math.abs(b))
  );
}
export function transport(
  clock: Clock,
  duration: number,
  display: (seconds: number) => void,
  loopFps?: number,
  lifecycle?: {
    motion?: {
      still: number;
      reduced(): boolean;
      subscribe(change: (reduced: boolean) => void): () => void;
    };
    restore?: () => void;
  },
) {
  if (!(Number.isFinite(duration) && duration > 0))
    throw Error("invalid duration");
  if (
    loopFps !== undefined &&
    !(Number.isFinite(duration * loopFps) && loopFps > 0)
  )
    throw Error("invalid fps");
  let local = 0,
    wall = 0,
    rate = 1,
    playing = false;
  let pending: { cancel?: () => void } | undefined;
  let last: number | undefined;
  function bound(t: number) {
    if (!Number.isFinite(t)) throw Error("invalid local time");
    if (loopFps === undefined)
      return near(t, duration) ? duration : Math.min(duration, Math.max(0, t));
    const remainder = t % duration;
    if (
      near(t, t - remainder) ||
      near(t, t - remainder + Math.sign(t) * duration)
    )
      return 0;
    const phase = remainder < 0 ? remainder + duration : remainder;
    return phase === duration ? 0 : phase;
  }
  function stop() {
    playing = false;
    const request = pending;
    pending = undefined;
    request?.cancel?.();
  }
  function show(t: number, force = false) {
    if (loopFps !== undefined) {
      const frame = t * loopFps,
        rounded = Math.round(frame);
      t =
        (near(frame, rounded) && rounded / loopFps < duration
          ? rounded
          : Math.floor(frame)) / loopFps;
    }
    if (!Number.isFinite(t)) {
      stop();
      throw Error("invalid displayed time");
    }
    if (!force && t === last) return;
    last = t;
    try {
      display(t);
    } catch (e) {
      last = undefined;
      stop();
      throw e;
    }
  }
  function sample(now: number) {
    try {
      return bound(local + ((now - wall) / 1000) * rate);
    } catch (e) {
      stop();
      throw e;
    }
  }
  function present(t: number) {
    if (t === duration) {
      local = t;
      stop();
    }
    show(t);
  }
  function schedule() {
    if (!playing || pending) return;
    const request: { cancel?: () => void } = {};
    pending = request;
    request.cancel = clock.request(() => {
      if (pending !== request) return;
      pending = undefined;
      present(sample(clock.now()));
      schedule();
    });
    if (pending !== request) request.cancel();
  }
  const motion = lifecycle?.motion;
  const still = bound(motion?.still ?? 0);
  let reduced = false,
    resume = false,
    disposed = false;
  function preference(next: boolean) {
    if (disposed || next === reduced) return;
    reduced = next;
    if (next) {
      resume = playing;
      stop();
      local = still;
      show(local, true);
    } else if (resume) {
      resume = false;
      player.play();
    }
  }
  const player = {
    play() {
      if (disposed || playing) return;
      if (reduced) {
        resume = true;
        return;
      }
      wall = clock.now();
      playing = true;
      present(local);
      schedule();
    },
    pause() {
      resume = false;
      if (!playing) return;
      local = sample(clock.now());
      stop();
      show(local);
    },
    seek(t: number) {
      if (disposed) return;
      if (!Number.isFinite(t)) throw Error("invalid seek time");
      local = bound(t);
      wall = clock.now();
      if (local === duration) stop();
      show(local, true);
    },
    /** Supported playback multipliers: (0, Number.MAX_SAFE_INTEGER]. */
    setRate(next: number) {
      if (disposed) return;
      if (!(next > 0 && next <= Number.MAX_SAFE_INTEGER))
        throw Error("invalid playback rate");
      if (playing) {
        const now = clock.now();
        local = sample(now);
        wall = now;
        rate = next;
        present(local);
      } else rate = next;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      try {
        stop();
      } finally {
        try {
          unsubscribe?.();
        } finally {
          lifecycle?.restore?.();
        }
      }
    },
  };
  let unsubscribe: (() => void) | undefined;
  if (motion) {
    try {
      let notified = false;
      unsubscribe = motion.subscribe((value) => {
        notified = true;
        preference(value);
      });
      if (!notified) {
        const initial = motion.reduced();
        if (!notified) preference(initial);
      }
    } catch (error) {
      try {
        player.dispose();
      } catch {
        // Preserve the setup failure after attempting all cleanup.
      }
      throw error;
    }
  }
  return player;
}
