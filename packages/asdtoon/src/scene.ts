import { Character } from "./character.js"
import { type State } from "./rig.js"
import { seconds, type Time } from "./time.js"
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
export interface AnimationEvent {
  name: string
  frame: number
}
export interface ContactIssue {
  actor: number
  frame: number
  chain: string
  end: string
  gap: number
}
export class Scene {
  private markers = new Map<number, string[]>()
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
  private frameAt(time: Time) {
    const frame = Math.round(seconds(time, this.fps) * this.fps)
    if (!Number.isSafeInteger(frame))
      throw Error("Invalid animation event frame")
    return frame
  }
  mark(name: string, time: Time) {
    if (!name.trim()) throw Error("Invalid animation event")
    const frame = this.frameAt(time)
    const names = this.markers.get(frame)
    if (names) names.push(name)
    else this.markers.set(frame, [name])
    return this
  }
  eventsAt(time: Time) {
    return this.markers.get(this.frameAt(time))?.slice() ?? []
  }
  events() {
    const events: AnimationEvent[] = []
    for (const [frame, names] of this.markers)
      for (const name of names) events.push({ name, frame })
    return { fps: this.fps, events: events.sort((a, b) => a.frame - b.frame) }
  }
  auditContacts({
    start,
    end: lastFrame,
    maxGap,
    ignore,
  }: {
    start: number
    end: number
    maxGap: number
    ignore?: (issue: ContactIssue) => boolean
  }) {
    if (
      ![start, lastFrame].every(Number.isSafeInteger) ||
      start < 0 ||
      lastFrame < start ||
      !Number.isFinite(maxGap) ||
      maxGap < 0
    )
      throw Error("Invalid contact audit range or tolerance")
    const issues: ContactIssue[] = []
    for (let frame = start; frame <= lastFrame; frame++) {
      this.actors.forEach((actor, index) => {
        const contacts = actor.contacts(frame / this.fps)
        for (const { name: chain, end, gap } of contacts) {
          if (gap <= maxGap) continue
          const issue = { actor: index, frame, chain, end, gap }
          if (!ignore?.(issue)) issues.push(issue)
        }
      })
    }
    return issues
  }
  evaluate(t: Time): SceneState {
    const time = seconds(t, this.fps)
    return { time, actors: this.actors.map((a) => a.evaluate(time)) }
  }
  renderSVG(t: Time, size: Size = this.options, idPrefix = "") {
    if (!/^[a-zA-Z0-9_-]*$/.test(idPrefix)) throw Error("Invalid SVG id prefix")
    checkSize(size)
    const scene = this.evaluate(t),
      { width, height, background } = this.options
    let index = 0
    const content = this.items
      .map((item, i) => {
        let art: string
        if (item instanceof Character) {
          const state = scene.actors[index++]
          art = item.drawParts(state)
        } else art = typeof item === "string" ? item : item(scene)
        return scopeIds(art, idPrefix + "asd" + i + "_")
      })
      .join("")
    const backdrop = background
      ? `<rect width="100%" height="100%" fill="${background}"/>`
      : ""
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ' +
      `width="${size.width}" height="${size.height}" viewBox="0 0 ${width} ${height}" ` +
      `stroke-linejoin="round" stroke-linecap="round">${backdrop}${content}</svg>`
    )
  }
}
export const createScene = (options: SceneOptions) => new Scene(options)
