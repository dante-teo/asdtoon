import type {
  Character,
  Design,
  Target,
  Side,
  Constraint,
  Override,
} from "./character.js"
import {
  seconds,
  clamp,
  spring,
  smooth,
  type Options,
  type Time,
  type Pose,
} from "./time.js"

type Keys<T> = Extract<keyof NonNullable<T>, string>
export const expressions = {
  neutral: {},
  happy: { smile: 1, brow: -3, squint: 0.23 },
  sad: { smile: -0.85, slope: -1, brow: 3 },
  angry: { slope: 1, brow: 6, smile: -0.7, squint: 0.28 },
  confused: { asym: 1, tilt: 9, smile: -0.4 },
  surprised: { open: 1, brow: -10, wide: 0.35 },
  annoyed: { squint: 0.48, brow: 4, slope: 0.45, smile: -0.45 },
  embarrassed: { blush: 1, asym: 0.65, smile: 0.4, squint: 0.22 },
  tired: { squint: 0.68, brow: 4, smile: -0.2 },
  deadpan: { squint: 0.53, brow: 2 },
}
// Reset every channel used by a named expression, in preset order.
const neutral: Pose = Object.fromEntries(
  Object.values(expressions).flatMap((pose) => Object.keys(pose).map((k) => [k, 0] as const)),
)
export class Direction<D extends Design = Design> {
  constructor(
    readonly actor: Character<D>,
    readonly time: number,
  ) {}
  override(values: Pose, o: Override = {}) {
    this.actor.edit(this.time, values, o)
    return this
  }
  releaseOverride(key: string, duration: Time = 0, layer?: number) {
    this.actor.clear(this.time, key, duration, layer)
    return this
  }
  releaseLook(o: Pick<Constraint, "duration" | "layer"> = {}) {
    this.actor.release(this.time, undefined, o)
    return this
  }
  turnTo(
    name: Keys<D["views"]>,
    via: readonly { before: Time; view: Keys<D["views"]> }[] = [],
  ) {
    for (const v of via)
      this.actor
        .at(this.time - seconds(v.before, this.actor.track.fps))
        .turnTo(v.view)
    this.actor.turn(this.time, name)
    return this
  }
  perform(name: string, o: Options = {}) {
    const p = this.actor.performance,
      action = Object.hasOwn(p.actions ?? {}, name)
        ? p.actions?.[name]
        : undefined
    const cue = this.after(p.reactionDelay ?? 0)
    if (action) action(cue, o)
    else if (name === "wave" || name === "raise") cue[name]("R", o)
    else if (
      name === "blink" ||
      name === "nod" ||
      name === "shake" ||
      name === "shrug" ||
      name === "idle"
    )
      cue[name](o)
    else throw Error("Unknown action " + name)
    return this
  }
  after(delay: Time) {
    return this.actor.at(this.time + seconds(delay, this.actor.track.fps))
  }
  pose(values: Pose, o: Options = {}) {
    this.actor.track.to(this.time, values, o)
    return this
  }
  expression(name: keyof typeof expressions | Pose, o: Options = {}) {
    const values =
      typeof name === "string" ? { ...neutral, ...expressions[name] } : name
    return this.pose(
      Object.fromEntries(
        Object.entries(values).map(([k, v]) => [k, v * (o.intensity ?? 1)]),
      ),
      { ...o, intensity: 1 },
    )
  }
  lookAt(target: Target, o: Constraint = {}) {
    this.actor.constrain(this.time, target, o)
    return this
  }
  reach(
    chain: Keys<D["chains"]>,
    target: Target,
    o: Constraint = {},
    bend?: 1 | -1,
  ) {
    this.actor.constrain(this.time, target, o, chain, bend)
    return this
  }
  release(
    chain: Keys<D["chains"]>,
    o: Pick<Constraint, "duration" | "layer"> = {},
  ) {
    this.actor.release(this.time, chain, o)
    return this
  }
  tiltHead(degrees: number, o: Options = {}) {
    return this.pose(
      { [(this.actor.design.gaze?.bone ?? "head") + ".angle"]: degrees },
      o,
    )
  }
  private gesture(
    duration: number,
    o: Options,
    fn: (u: number, w: number) => Pose,
  ) {
    const p = this.actor.performance
    this.actor.track.procedural(
      this.time,
      (u) => {
        const pose = fn(u, o.intensity ?? p.gestureAmplitude ?? 1)
        if (o.intensity === undefined && p.headMotion !== undefined)
          for (const k in pose)
            if (k.startsWith("head.")) pose[k] *= p.headMotion
        return pose
      },
      {
        layer: 10,
        duration: duration / (p.movementSpeed ?? 1),
        ...o,
      },
    )
    return this
  }
  idle(o: Options = {}) {
    const h = Math.abs(this.actor.design.bones.head?.y ?? 80)
    return this.gesture(8, o, (u, w) => {
      const y = (1 - Math.cos(u * Math.PI * 6)) * w * h * 0.014
      return {
        "torso.y": -y,
        "legL.y": y,
        "legR.y": y,
        "head.angle": y * 0.4,
        "armL.angle": y * 0.5,
        "armR.angle": -y * 0.5,
      }
    })
  }
  blink(o: Options = {}) {
    return this.gesture(
      0.18,
      {
        intensity: 1,
        duration:
          this.actor.performance.blinkDuration ??
          0.18 / (this.actor.performance.movementSpeed ?? 1),
        ...o,
      },
      (u, w) => ({
        blink: w * smooth(clamp(Math.min(u / 0.4, (1 - u) / 0.5))),
      }),
    )
  }
  nod(o: Options = {}) {
    return this.gesture(0.62, o, (u, w) => {
      const a = -Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u) * w
      return { "head.angle": a * 7, "head.y": a * 9 }
    })
  }
  shake(o: Options = {}) {
    return this.gesture(0.7, o, (u, w) => {
      const a = Math.sin(4 * Math.PI * u) * Math.sin(Math.PI * u) * w
      return { "head.angle": a * 6, "head.x": a * 9, gazeX: a * 0.3 }
    })
  }
  shrug(o: Options = {}) {
    return this.gesture(1, o, (u, w) => {
      const a = smooth(clamp(Math.min(u * 4, (1 - u) * 3))) * w
      return {
        "armL.angle": 40 * a,
        "armR.angle": -40 * a,
        "foreL.angle": 75 * a,
        "foreR.angle": -75 * a,
        "armL.y": -9 * a,
        "armR.y": -9 * a,
        "head.y": 5 * a,
        brow: -5 * a,
      }
    })
  }
  wave(side: Side = "R", o: Options = {}) {
    const s = side === "R" ? -1 : 1
    return this.gesture(1.8, o, (u, w) => {
      const a = smooth(clamp(Math.min(u * 4, (1 - u) * 4))) * w * s
      const swing = Math.sin(u * Math.PI * 10)
      return {
        ["arm" + side + ".angle"]: a * 74,
        ["fore" + side + ".angle"]: a * (75 + 17 * swing),
        ["hand" + side + ".angle"]:
          a * (17 + 21 * Math.sin(u * Math.PI * 10 - 0.65)),
      }
    })
  }
  raise(side: Side = "R", o: Options = {}) {
    const s = side === "R" ? -1 : 1
    return this.pose(
      { ["arm" + side + ".angle"]: s * 81, ["fore" + side + ".angle"]: s * 80 },
      { duration: 0.48, ease: spring(), ...o },
    )
  }
  lower(side: Side = "R", o: Options = {}) {
    const p = this.actor.track.initial,
      k = "arm" + side + ".angle",
      j = "fore" + side + ".angle"
    this.release(("arm" + side) as Keys<D["chains"]>, { duration: o.duration })
    return this.pose({ [k]: p[k], [j]: p[j], ["point" + side]: 0 }, o)
  }
  pointAt(target: Target, side: Side = "R", o: Options = {}) {
    const { duration = 0.3, layer, ease, intensity } = o
    const fps = this.actor.track.fps
    this.actor.constrain(
      this.time,
      target,
      { duration, layer, ease, intensity },
      "arm" + side,
      undefined,
      o.hold === false
        ? seconds(this.time + seconds(duration, fps), fps)
        : Infinity,
    )
    return this.pose({ ["point" + side]: 1 }, o)
  }
}
