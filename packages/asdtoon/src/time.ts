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
function applies(c: Clip, t: number) {
  return t >= c.start && (c.hold || t <= c.end)
}
function applyClip(p: Pose, mode: Clip["mode"], values: Pose) {
  for (const k in values) p[k] = (mode === "add" ? (p[k] ?? 0) : 0) + values[k]
}

export function memoize<K, V extends object>(sample: (key: K) => V) {
  let cache: Map<K, V> | undefined
  return (key: K) => {
    cache ??= new Map()
    const value = cache.get(key)
    if (value) return value
    const result = sample(key)
    cache.set(key, result)
    return result
  }
}

export function traceTimeline(track: Timeline, t: number) {
  const clips = track.active(t)
  const pose = { ...track.initial }
  for (const c of clips) applyClip(pose, c.mode, c.values)
  return { pose, clips }
}

export class Timeline {
  private clips: Clip[] = []
  private dirty = false
  private index?: Map<string, Clip[]>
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
    for (const k in pose)
      if (!Number.isFinite(pose[k])) throw Error("Invalid channel " + k)
    pose = { ...pose }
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
    if (!Number.isFinite(o.layer ?? 0) || !Number.isFinite(o.intensity ?? 1))
      throw Error("Invalid layer or intensity")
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
  private value(c: Clip, t: number) {
    const values = c.sample(
      t >= c.end ? 1 : (t - c.start) / (c.end - c.start),
      Math.min(t, c.end),
      c.from,
    )
    for (const key in values)
      if (!Number.isFinite(values[key]))
        throw Error("Invalid sampled channel " + key)
    return values
  }
  private indexedValues(t: number) {
    return memoize((clip: Clip) => this.value(clip, t))
  }
  private read(t: number, end: number) {
    const p = { ...this.initial }
    for (let i = 0; i < end; i++) {
      const c = this.clips[i]
      if (!applies(c, t)) continue
      applyClip(p, c.mode, this.value(c, t))
    }
    return p
  }
  active(time: Time) {
    this.prepare()
    const t = seconds(time, this.fps)
    return this.clips.flatMap((c) => {
      if (!applies(c, t)) return []
      const { start, end, mode, layer } = c
      return [{ start, end, mode, layer, values: this.value(c, t) }]
    })
  }
  private prepare() {
    if (!this.dirty) return
    this.clips.sort((a, b) => a.layer - b.layer || a.start - b.start)
    const layer = this.clips[0]?.layer
    const indexable = this.clips.length >= 16 && this.clips.every(
      (c) => c.hold && c.keys && c.mode === "replace" && c.layer === layer,
    )
    this.index = indexable ? new Map() : undefined
    this.clips.forEach((c, i) => {
      if (!c.keys || c.mode !== "replace") return
      if (!this.index) {
        const pre = this.read(c.start, i)
        for (const k of c.keys) c.from[k] = pre[k] ?? 0
        return
      }
      const values = this.indexedValues(c.start)
      for (const k of c.keys) {
        const list = this.index.get(k) ?? []
        const last = list.at(-1)
        c.from[k] = last ? values(last)[k] : (this.initial[k] ?? 0)
        list.push(c)
        this.index.set(k, list)
      }
    })
    this.dirty = false
  }
  at(time: Time) {
    this.prepare()
    const t = seconds(time, this.fps)
    if (!this.index) return this.read(t, this.clips.length)
    const p = { ...this.initial }
    const values = this.indexedValues(t)
    for (const [k, list] of this.index) {
      let lo = 0,
        hi = list.length
      while (lo < hi) {
        const mid = (lo + hi) >>> 1
        if (list[mid].start <= t) lo = mid + 1
        else hi = mid
      }
      if (lo) p[k] = values(list[lo - 1])[k]
    }
    return p
  }
}

export function springTrack(
  targets: readonly number[],
  fps: number,
  { damping = 9, frequency = 16 } = {},
): number[] {
  if (![fps, damping, frequency].every((n) => Number.isFinite(n) && n > 0))
    throw Error("Expected positive finite spring parameters and frame rate")
  if (!targets.every(Number.isFinite)) throw Error("Invalid spring target")
  const decay = Math.exp(-damping / fps)
  const phase = frequency / fps
  const cos = decay * Math.cos(phase)
  const sin = (decay * Math.sin(phase)) / frequency
  const stiffness = damping ** 2 + frequency ** 2
  let position = targets[0]
  let velocity = 0
  return targets.map((target, i) => {
    if (!i) return target
    const previous = targets[i - 1]
    const speed = (target - previous) * fps
    const lag = (2 * damping * speed) / stiffness
    const x = position - previous + lag
    const v = velocity - speed
    position = target - lag + x * cos + (v + damping * x) * sin
    velocity = speed + v * cos - (stiffness * x + damping * v) * sin
    return position
  })
}
