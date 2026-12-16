export * from "./time.js"
export * from "./rig.js"
export * from "./human.js"
import {
  Timeline,
  seconds,
  clamp,
  smooth,
  spring,
  type Time,
  type Options,
  type Pose,
} from "./time.js"
import {
  evaluate,
  apply,
  local,
  multiply,
  transform,
  type State,
  type Rig,
  type Point,
  type Goal,
} from "./rig.js"
export type Art = string | ((state: State) => string)
export interface Part {
  bone?: string
  z?: number
  art: Art
}
export interface Design extends Rig {
  parts: Record<string, Part>
  initial?: Pose
}
export type Side = "L" | "R"
export type Target = Point | Character | ((time: number) => Point)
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
const neutral = {
  smile: 0,
  brow: 0,
  squint: 0,
  slope: 0,
  asym: 0,
  tilt: 0,
  open: 0,
  wide: 0,
  blush: 0,
}
const resolve = (target: Target, t: number) =>
  typeof target === "function"
    ? target(t)
    : target instanceof Character
      ? (target.base(t).points.face ?? target.base(t).points.head)
      : target
export class Character {
  readonly track: Timeline
  readonly parts: Record<string, Part>
  private goals: {
    name: string
    target: Target
    bend?: 1 | -1
    key: string
  }[] = []
  private looks: Target[] = []
  constructor(
    readonly design: Design,
    fps = 60,
  ) {
    const initial: Pose = { ...neutral, scale: 1, ...design.initial }
    for (const [n, b] of Object.entries(design.bones)) {
      for (const k of ["x", "y", "scale", "angle"] as const)
        initial[n + "." + k] ??= b[k] ?? (k === "scale" ? 1 : 0)
    }
    this.track = new Timeline(fps, initial)
    this.parts = { ...design.parts }
  }
  at(t: Time) {
    return new Direction(this, seconds(t, this.track.fps))
  }
  attach(name: string, bone: string, art: Art, z = 100) {
    this.parts[name] = { bone, art, z }
    return this
  }
  aim(t: number, target: Target, o: Options) {
    const index = this.looks.push(target) - 1
    this.track.to(t, { ["look" + index]: 1 }, o)
  }
  pin(t: number, name: string, target: Target, o: Options, bend?: 1 | -1) {
    const key = "ik" + this.goals.length
    this.goals.push({ name, target, bend, key })
    this.track.to(t, { [key]: 1 }, o)
    return key
  }
  release(t: number, name: string, o: Options) {
    for (const goal of this.goals)
      if (goal.name === name) this.track.to(t, { [goal.key]: 0 }, o)
  }
  base(t: number) {
    const p = this.track.at(t)
    if ("head.angle" in p) p["head.angle"] += p.tilt
    return evaluate(this.design, p, t)
  }
  evaluate(t: Time) {
    const time = seconds(t, this.track.fps),
      state = this.base(time),
      p = state.pose
    const goals: Goal[] = []
    for (const g of this.goals)
      if (p[g.key] > 0)
        goals.push({
          chain: g.name,
          target: resolve(g.target, time),
          bend: g.bend,
          weight: p[g.key],
        })
    const result = goals.length ? evaluate(this.design, p, time, goals) : state
    this.looks.forEach((target, i) => {
      const weight = clamp(p["look" + i] ?? 0)
      if (!weight) return
      const m = result.world.head
      const a = local(m, result.points.face ?? result.points.head),
        b = local(m, resolve(target, time))
      const d = Math.max(30, Math.hypot(b.x - a.x, b.y - a.y))
      for (const [key, v] of [
        ["gazeX", b.x - a.x],
        ["gazeY", b.y - a.y],
      ] as const)
        result.pose[key] =
          (result.pose[key] ?? 0) * (1 - weight) + (weight * v) / d
    })
    return result
  }
}
export const createCharacter = (design: Design, fps = 60) =>
  new Character(design, fps)
export class Direction {
  constructor(
    readonly actor: Character,
    readonly time: number,
  ) {}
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
  lookAt(target: Target, o: Options = {}) {
    this.actor.aim(this.time, target, { duration: 0.18, ...o })
    return this
  }
  reach(chain: string, target: Target, o: Options = {}, bend?: 1 | -1) {
    this.actor.pin(this.time, chain, target, o, bend)
    return this
  }
  release(chain: string, o: Options = {}) {
    this.actor.release(this.time, chain, o)
    return this
  }
  tiltHead(degrees: number, o: Options = {}) {
    return this.pose({ "head.angle": degrees }, o)
  }
  private gesture(
    duration: number,
    o: Options,
    fn: (u: number, w: number) => Pose,
  ) {
    this.actor.track.procedural(this.time, (u) => fn(u, o.intensity ?? 1), {
      layer: 10,
      duration,
      ...o,
    })
    return this
  }
  idle(o: Options = {}) {
    const h = Math.abs(this.actor.design.bones.head.y ?? 80)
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
    return this.gesture(0.18, o, (u, w) => ({
      blink: w * smooth(clamp(Math.min(u / 0.4, (1 - u) / 0.5))),
    }))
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
    this.release("arm" + side, o)
    return this.pose({ [k]: p[k], [j]: p[j], ["point" + side]: 0 }, o)
  }
  pointAt(target: Target, side: Side = "R", o: Options = {}) {
    return this.reach("arm" + side, target, o).pose({ ["point" + side]: 1 }, o)
  }
}
export interface Size {
  width: number
  height: number
}
export interface SceneOptions extends Size {
  fps?: number
  background?: string
}
export type SceneState = { time: number; actors: State[] }
type ElementArt = string | ((scene: SceneState) => string)
const checkSize = ({ width, height }: Size) => {
  if (![width, height].every((v) => Number.isFinite(v) && v > 0))
    throw Error("Invalid dimensions")
}
// Consume complete quoted attributes so metadata and text that resemble
// id or href assignments are never treated as SVG references.
function scopeIds(svg: string, prefix: string) {
  if (!/id\s*=|href\s*=|url\(/.test(svg)) return svg
  const urls = (value: string) =>
    value.replace(/(url\(\s*["']?#)/g, "$1" + prefix)
  let inStyle = false
  return svg.replace(
    /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/style\s*>|<[^!/?\s>](?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+/g,
    (token) => {
      if (token.startsWith("<!")) return token
      if (!token.startsWith("<")) return inStyle ? urls(token) : token
      inStyle = /^<style(?:\s|>)/.test(token) && !token.endsWith("/>")
      return token.replace(
        /(\s+)([^\s=]+)(\s*=\s*)(["'])(.*?)\4/gs,
        (
          raw,
          space: string,
          key: string,
          eq: string,
          quote: string,
          value: string,
        ) => {
          if (key === "id") value = prefix + value
          else if (
            (key === "href" || key === "xlink:href") &&
            value.startsWith("#")
          )
            value = "#" + prefix + value.slice(1)
          else if (!key.startsWith("data-") && value.includes("url("))
            value = urls(value)
          else return raw
          return space + key + eq + quote + value + quote
        },
      )
    },
  )
}
export class Scene {
  readonly fps: number
  private actors: Character[] = []
  private items: (Character | ElementArt)[] = []
  constructor(readonly options: SceneOptions) {
    checkSize(options)
    this.fps = options.fps ?? 60
    if (!(this.fps > 0 && Number.isFinite(this.fps))) throw Error("Invalid fps")
  }
  add(...items: (Character | ElementArt)[]) {
    this.items.push(...items)
    for (const item of items)
      if (item instanceof Character) this.actors.push(item)
    return this
  }
  evaluate(t: Time): SceneState {
    const time = seconds(t, this.fps)
    return { time, actors: this.actors.map((a) => a.evaluate(time)) }
  }
  renderSVG(t: Time, size: Size = this.options) {
    checkSize(size)
    const scene = this.evaluate(t),
      { width, height, background } = this.options
    let index = 0
    const content = this.items
      .map((item, i) => {
        let art: string
        if (item instanceof Character) {
          const state = scene.actors[index++]
          art = Object.values(item.parts)
            .sort((a, b) => (a.z ?? 0) - (b.z ?? 0))
            .map(({ bone, art }) => {
              let m = bone ? state.world[bone] : undefined
              const socket = bone && item.design.sockets?.[bone]
              if (socket)
                m = multiply(
                  state.world[socket.bone],
                  transform(socket.point?.x, socket.point?.y),
                )
              if (bone && !m) throw Error("Unknown attachment " + bone)
              const svg = typeof art === "string" ? art : art(state)
              return m
                ? '<g transform="matrix(' + m.join(" ") + ')">' + svg + "</g>"
                : svg
            })
            .join("")
        } else art = typeof item === "string" ? item : item(scene)
        return scopeIds(art, "asd" + i + "_")
      })
      .join("")
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' +
      size.width +
      '" height="' +
      size.height +
      '" viewBox="0 0 ' +
      width +
      " " +
      height +
      '" stroke-linejoin="round" stroke-linecap="round">' +
      (background
        ? '<rect width="100%" height="100%" fill="' + background + '"/>'
        : "") +
      content +
      "</svg>"
    )
  }
}
export const createScene = (options: SceneOptions) => new Scene(options)
