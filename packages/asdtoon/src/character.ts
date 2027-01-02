import { Envelope, order, type EnvelopeOptions } from "./envelope.js"
import { Direction } from "./direction.js"
import {
  resolveLayers,
  drawLayers,
  drawOccluders,
  type Part,
  type Outfit,
  type Attachment,
} from "./layers.js"
import {
  Timeline,
  traceTimeline,
  clamp,
  seconds,
  type Time,
  type Pose,
  type Options,
} from "./time.js"
import {
  validateRig,
  evaluate,
  local,
  type State,
  type Rig,
  type Point,
} from "./rig.js"

export interface View {
  parts?: Record<string, Part | null>
  sockets?: Rig["sockets"]
  offsets?: Pose
}
export interface Performance {
  reactionDelay?: number
  gestureAmplitude?: number
  movementSpeed?: number
  headMotion?: number
  blinkDuration?: Time
  actions?: Record<string, (cue: Direction, o: Options) => void>
}
export interface Override extends EnvelopeOptions {
  mode?: "replace" | "add"
}
export interface Constraint extends EnvelopeOptions {
  intensity?: number
}
export interface InstanceOptions {
  fps?: number
  performance?: Performance
}
export interface Design extends Rig {
  gaze?: { bone: string; origin?: string }
  parts?: Record<string, Part>
  views?: Record<string, View>
  performance?: Performance
  initial?: Pose
}
export type Side = "L" | "R"
export type Target = Point | Character | ((time: number) => Point)
function checkChain(design: Design, name?: string) {
  if (name !== undefined && !Object.hasOwn(design.chains ?? {}, name))
    throw Error("Unknown chain " + name)
}

function gazeOrigin(design: Design, s: State) {
  const origin =
    design.gaze?.origin ??
    design.gaze?.bone ??
    (s.points.face ? "face" : "head")
  if (!s.points[origin]) throw Error("Unknown gaze origin " + origin)
  return s.points[origin]
}
function resolve(target: Target, t: number) {
  if (typeof target === "function") return target(t)
  if (target instanceof Character)
    return gazeOrigin(target.design, target.base(t))
  return target
}
type AnchorName<D extends Design> = Extract<
  keyof D["bones"] | keyof NonNullable<D["sockets"]>,
  string
>
const transforms = new Set([
  "tilt", "mirror", "scale", "scaleX", "scaleY", "x", "y", "angle",
])

export class Character<D extends Design = Design> {
  readonly track: Timeline
  readonly parts: Record<string, Part>
  private constraints: {
    name?: string
    target: Target
    bend?: 1 | -1
    env: Envelope
    intensity: number
    through: number
  }[] = []
  private wardrobe = new Map<string, Outfit>()
  private turns: { time: number; name: string }[] = []
  private edits: {
    key: string
    value: number
    mode: "add" | "replace"
    env: Envelope
  }[] = []
  readonly performance: Performance
  constructor(
    readonly design: D,
    { fps = 60, performance: profile }: InstanceOptions = {},
  ) {
    validateRig(design)
    if (design.gaze && !Object.hasOwn(design.bones, design.gaze.bone))
      throw Error("Unknown gaze bone " + design.gaze.bone)
    for (const [key, value] of Object.entries(design.initial ?? {}))
      if (!Number.isFinite(value)) throw Error("Invalid initial channel " + key)
    for (const v of Object.values(design.views ?? {}))
      if (v.sockets)
        validateRig({ ...design, sockets: { ...design.sockets, ...v.sockets } })
    this.performance = {
      ...design.performance,
      ...profile,
      actions: { ...design.performance?.actions, ...profile?.actions },
    }
    const speed = this.performance.movementSpeed ?? 1
    if (!Number.isFinite(speed) || speed <= 0)
      throw Error("Positive movementSpeed required")
    const initial: Pose = {
      scale: 1,
      scaleX: 1,
      scaleY: 1,
      tilt: 0,
      ...design.initial,
    }
    for (const [n, b] of Object.entries(design.bones)) {
      for (const k of ["x", "y", "scale", "angle"] as const)
        initial[n + "." + k] ??= b[k] ?? (k === "scale" ? 1 : 0)
    }
    this.track = new Timeline(fps, initial)
    this.parts = Object.fromEntries(
      Object.entries(design.parts ?? {}).map(([name, p]) => [name, { ...p }]),
    )
  }
  at(t: Time) {
    return new Direction(this, seconds(t, this.track.fps))
  }
  removeOutfit(slot = "main") {
    this.wardrobe.delete(slot)
    return this
  }
  wear(outfit: Outfit, slot = "main") {
    this.wardrobe.set(slot, outfit)
    return this
  }
  turn(time: number, name: string) {
    if (!Object.hasOwn(this.design.views ?? {}, name))
      throw Error("Unknown view " + name)
    this.turns.push({ time, name })
    this.turns.sort((a, b) => a.time - b.time)
  }
  view(t: number) {
    for (let i = this.turns.length - 1; i >= 0; i--)
      if (this.turns[i].time <= t) return this.turns[i].name
  }
  rig(t: number) {
    if (!this.turns.length) return this.design
    const view = this.design.views?.[this.view(t) ?? ""]
    return view?.sockets
      ? { ...this.design, sockets: { ...this.design.sockets, ...view.sockets } }
      : this.design
  }
  attach(
    name: string,
    {
      art,
      z = 100,
      occludes,
      ...attachment
    }: Attachment & { anchor: AnchorName<D>; toward?: AnchorName<D> },
  ) {
    const known = (key: string) =>
      Object.hasOwn(this.design.bones, key) ||
      Object.hasOwn(this.design.sockets ?? {}, key) ||
      Object.values(this.design.views ?? {}).some((v) =>
        Object.hasOwn(v.sockets ?? {}, key),
      )
    for (const key of [attachment.anchor, attachment.toward])
      if (key !== undefined && !known(key))
        throw Error("Unknown attachment " + key)
    if (
      ![
        attachment.offset?.x ?? 0,
        attachment.offset?.y ?? 0,
        attachment.angle ?? 0,
      ].every(Number.isFinite)
    )
      throw Error("Invalid attachment transform " + name)
    this.parts[name] = { art, z, attachment, occludes }
    return this
  }
  layers(s: State) {
    const view = this.design.views?.[this.view(s.time) ?? ""]
    return resolveLayers(
      s,
      this.rig(s.time).sockets,
      this.parts,
      view?.parts,
      this.wardrobe,
      (t) => this.evaluate(t),
    )
  }
  drawOccluders(state: State) {
    return drawOccluders(this.layers(state), state)
  }
  drawParts(state: State, names?: readonly string[]) {
    return drawLayers(this.layers(state), state, names)
  }
  constrain(
    t: number,
    target: Target,
    o: Constraint,
    name?: string,
    bend?: 1 | -1,
    through = Infinity,
  ) {
    checkChain(this.design, name)
    const intensity = o.intensity ?? 1
    if (!Number.isFinite(intensity))
      throw Error("Invalid constraint intensity")
    const env = new Envelope(t, this.track.fps, {
      ...o,
      duration: o.duration ?? (name === undefined ? 0.18 : 0.3),
    })
    this.constraints.push({ name, target, bend, env, intensity, through })
    this.constraints.sort(order)
  }
  release(
    t: number,
    name: string | undefined,
    o: Pick<Constraint, "duration" | "layer">,
  ) {
    checkChain(this.design, name)
    for (const c of this.constraints)
      if (c.name === name && (o.layer === undefined || c.env.layer === o.layer))
        c.env.release(t, o.duration ?? 0.3)
  }
  private active(t: number) {
    return this.constraints.flatMap(
      ({ name, target, bend, env, intensity, through }) => {
        if (t > through) return []
        const weight = clamp(env.weight(t) * intensity)
        if (!weight) return []
        const point = resolve(target, t)
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y))
          throw Error("Invalid constraint target")
        return [{ name, target: point, bend, weight, layer: env.layer }]
      },
    )
  }
  edit(start: number, values: Pose, o: Override) {
    const entries = Object.entries(values)
    for (const [key, value] of entries)
      if (!Number.isFinite(value)) throw Error("Invalid override " + key)
    for (const [key, value] of entries) {
      this.edits.push({
        key,
        value,
        mode: o.mode ?? "replace",
        env: new Envelope(start, this.track.fps, o),
      })
    }
    this.edits.sort(order)
  }
  clear(time: number, key: string, duration: Time, layer?: number) {
    for (const e of this.edits)
      if (e.key === key && (layer === undefined || layer === e.env.layer))
        e.env.release(time, duration)
  }
  private weights(t: number) {
    return this.edits.flatMap(({ env, ...e }) => {
      const weight = env.weight(t)
      return weight
        ? [{ ...e, weight, start: env.start, layer: env.layer }]
        : []
    })
  }
  private poseAt(t: number, p = this.track.at(t)) {
    const tiltKey = (this.design.gaze?.bone ?? "head") + ".angle"
    if (tiltKey in p) p[tiltKey] += p.tilt
    if (this.turns.length) {
      const offsets = this.design.views?.[this.view(t) ?? ""]?.offsets
      for (const k in offsets) p[k] = (p[k] ?? 0) + offsets[k]
    }
    return p
  }
  base(t: number) {
    return evaluate(this.rig(t), this.poseAt(t), t)
  }

  private sample(t: Time) {
    const time = seconds(t, this.track.fps)
    return this.solve(time, this.poseAt(time))
  }

  evaluate(t: Time) {
    return this.sample(t).state
  }

  private solve(time: number, pose: Pose) {
    const rig = this.rig(time)
    const active = this.constraints.length ? this.active(time) : []
    const goals = active.flatMap(({ name, target, bend, weight }) =>
      name === undefined ? [] : [{ chain: name, target, bend, weight }],
    )
    const result = evaluate(rig, pose, time, goals)
    for (const { name, target, weight } of active) {
      if (name !== undefined) continue
      const bone = this.design.gaze?.bone ?? "head"
      const m = result.world[bone]
      if (!m) throw Error("Unknown gaze bone " + bone)
      const a = local(m, gazeOrigin(this.design, result)),
        b = local(m, target)
      const d = Math.max(30, Math.hypot(b.x - a.x, b.y - a.y))
      for (const [key, v] of [
        ["gazeX", b.x - a.x],
        ["gazeY", b.y - a.y],
      ] as const)
        result.pose[key] =
          (result.pose[key] ?? 0) * (1 - weight) + (weight * v) / d
    }

    const constrained = result.pose
    const overrides = this.edits.length ? this.weights(time) : []
    if (!overrides.length)
      return { state: result, constrained, active, overrides }
    const values = { ...constrained }
    let dirty = false
    for (const { key, value, mode, weight } of overrides) {
      const old = values[key] ?? 0
      values[key] =
        mode === "add"
          ? old + weight * value
          : weight === 1
            ? value
            : old + weight * (value - old)
      if (key === "tilt") {
        const k = (this.design.gaze?.bone ?? "head") + ".angle"
        if (k in values) values[k] += values.tilt - old
      }
      if (transforms.has(key) || key.includes(".")) dirty = true
    }

    const state = dirty
      ? evaluate(rig, values, time)
      : { ...result, pose: values }
    return { state, constrained, active, overrides }
  }

  private measureGoals(state: State, active: ReturnType<Character["active"]>) {
    return active.flatMap((c) => {
      if (c.name === undefined) return []
      const end = this.design.chains![c.name].end
      const actual = state.points[end]
      const gap = Math.hypot(actual.x - c.target.x, actual.y - c.target.y)
      return [{ ...c, name: c.name, end, actual, gap }]
    })
  }

  contacts(t: Time) {
    const { state, active } = this.sample(t)
    const goals = this.measureGoals(state, active)
    const byChain = new Map<string, (typeof goals)[number]>()
    for (const goal of goals) byChain.set(goal.name, goal)
    return [...byChain.values()].filter((goal) => goal.weight === 1)
  }

  private trace(t: Time) {
    const time = seconds(t, this.track.fps)
    const { pose, clips } = traceTimeline(this.track, time)
    const input = this.poseAt(time, pose)
    const { active, state, constrained, overrides } = this.solve(time, input)
    const rig = this.rig(time)
    const base = evaluate(rig, input, time).pose
    const goals = this.measureGoals(state, active)
    const looks = active.filter((c) => c.name === undefined)
    return {
      state,
      base,
      constrained: { ...constrained },
      clips,
      overrides,
      goals,
      looks,
    }
  }

  inspect(t: Time) {
    const trace = this.trace(t)
    const layers = this.layers(trace.state)
    return {
      ...trace,
      view: this.view(trace.state.time),
      order: layers.map((p) => p.name),
      matrices: Object.fromEntries(
        layers.flatMap((l) => (l.matrix ? [[l.name, l.matrix] as const] : [])),
      ),
    }
  }
  explain(key: string, t: Time) {
    const d = this.trace(t),
      rig = this.rig(d.state.time)
    return {
      key,
      initial: this.track.initial[key],
      base: d.base[key],
      constrained: d.constrained[key],
      value: d.state.pose[key],
      clips: d.clips.filter((c) => key in c.values),
      overrides: d.overrides.filter((e) => e.key === key),
      looks: ["gazeX", "gazeY"].includes(key) ? d.looks : [],
      goals: d.goals.filter((g) => {
        const c = rig.chains![g.name]
        return [c.upper, c.lower].some((n) => n + ".angle" === key)
      }),
    }
  }
}
export const createCharacter = <D extends Design>(
  design: D,
  options?: InstanceOptions,
) => new Character(design, options)
