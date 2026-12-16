export type Pose = Record<string, number>
export type Time = number | { frame: number }
export const frames = (frame: number) => ({ frame })
export type Ease = (u: number) => number
export const linear: Ease = (u) => u
export const smooth: Ease = (u) => u * u * (3 - 2 * u)
export function spring(damping = 6, frequency = 10): Ease {
  const f = (u: number) =>
    1 -
    Math.exp(-damping * u) *
      (Math.cos(frequency * u) +
        (damping / frequency) * Math.sin(frequency * u))
  if (!(frequency > 0 && damping > 0))
    throw Error("Positive spring parameters required")
  return (u) => f(u) / f(1)
}
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export function blend(a: Pose, b: Pose, w: number): Pose {
  const p = { ...a }
  for (const k in b) p[k] = (a[k] ?? 0) * (1 - w) + b[k] * w
  return p
}
export interface Options {
  duration?: Time
  ease?: Ease
  layer?: number
  mode?: "add" | "replace"
  intensity?: number
  hold?: boolean
}
export interface Action {
  length: (fps: number) => number
  run: (track: Timeline, start: number) => void
}
// Recover exact frame boundaries after floating-point addition. Keep subframes.
function snapFrame(s: number, fps: number) {
  const index = s * fps
  const nearest = Math.round(index)
  return Number.isSafeInteger(nearest) &&
    Math.abs(index - nearest) <= 8 * Number.EPSILON * Math.abs(index)
    ? nearest / fps
    : s
}
export function seconds(t: Time, fps: number) {
  const s = typeof t === "number" ? t : t.frame / fps
  if (!Number.isFinite(s) || s < 0) throw Error("Expected nonnegative time")
  return snapFrame(s, fps)
}
export function motion(duration: Time, run: Action["run"]): Action {
  return { length: (f) => seconds(duration, f), run }
}
export const wait = (duration: Time) => motion(duration, () => {})
export function sequence(...actions: Action[]): Action {
  return {
    length: (f) => actions.reduce((n, a) => snapFrame(n + a.length(f), f), 0),
    run: (track, t) => {
      for (const a of actions) {
        a.run(track, t)
        t = snapFrame(t + a.length(track.fps), track.fps)
      }
    },
  }
}
export function parallel(...actions: Action[]): Action {
  return {
    length: (f) => Math.max(0, ...actions.map((a) => a.length(f))),
    run: (track, t) => actions.forEach((a) => a.run(track, t)),
  }
}
export const repeat = (count: number, a: Action) =>
  sequence(...Array<Action>(count).fill(a))
export function tween(pose: Pose, o: Options = {}): Action {
  return motion(o.duration ?? 0.3, (track, t) => track.to(t, pose, o))
}
type Clip = {
  start: number
  end: number
  layer: number
  mode: "add" | "replace"
  hold: boolean
  sample: (u: number, t: number, base: Pose) => Pose
  from: Pose
  keys?: string[]
}
export class Timeline {
  private clips: Clip[] = []
  private dirty = false
  constructor(
    public readonly fps = 60,
    public readonly initial: Pose = {},
  ) {
    if (!(fps > 0 && Number.isFinite(fps))) throw Error("Invalid fps")
  }
  play(t: Time, ...actions: Action[]) {
    sequence(...actions).run(this, seconds(t, this.fps))
    return this
  }
  keyframes(
    keys: readonly { at: Time; pose: Pose; ease?: Ease }[],
    o: Omit<Options, "duration"> = {},
  ) {
    let last = 0
    keys.forEach(({ at, pose, ease }, i) => {
      const t = seconds(at, this.fps)
      if (i && t < last) throw Error("Keyframes must be ordered")
      this.to(i ? last : t, pose, {
        ...o,
        ease: ease ?? o.ease,
        duration: i ? t - last : 0,
      })
      last = t
    })
    return this
  }
  to(t: Time, pose: Pose, o: Options = {}) {
    return this.insert(
      t,
      (u, _, base) =>
        blend(base, pose, (o.ease ?? smooth)(u) * (o.intensity ?? 1)),
      { ...o, hold: o.hold ?? true },
      Object.keys(pose),
    )
  }
  procedural(
    t: Time,
    sample: (progress: number, time: number) => Pose,
    o: Options = {},
  ) {
    return this.insert(t, (u, time) => sample((o.ease ?? linear)(u), time), {
      mode: "add",
      ...o,
    })
  }
  private insert(t: Time, sample: Clip["sample"], o: Options, keys?: string[]) {
    const start = seconds(t, this.fps)
    this.clips.push({
      start,
      end: snapFrame(start + seconds(o.duration ?? 0.3, this.fps), this.fps),
      mode: o.mode ?? "replace",
      layer: o.layer ?? 0,
      hold: o.hold ?? false,
      from: {},
      keys,
      sample,
    })
    this.dirty = true
    return this
  }
  private read(t: number, end: number) {
    const p = { ...this.initial }
    for (let i = 0; i < end; i++) {
      const c = this.clips[i]
      if (t < c.start || (!c.hold && t > c.end)) continue
      const u = t >= c.end ? 1 : (t - c.start) / (c.end - c.start)
      const values = c.sample(u, Math.min(t, c.end), c.from)
      for (const k in values)
        p[k] = (c.mode === "add" ? (p[k] ?? 0) : 0) + values[k]
    }
    return p
  }
  at(time: Time) {
    if (this.dirty) {
      this.clips.sort((a, b) => a.layer - b.layer || a.start - b.start)
      this.clips.forEach((c, i) => {
        if (c.keys && c.mode === "replace") {
          const pre = this.read(c.start, i)
          for (const k of c.keys) c.from[k] = pre[k] ?? 0
        }
      })
      this.dirty = false
    }
    return this.read(seconds(time, this.fps), this.clips.length)
  }
}
