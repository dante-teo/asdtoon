import { Character } from "./character.js"
import { draw, placed } from "./art.js"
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
          art = item
            .layers(state)
            .map(({ art, matrix }) => {
              const svg = draw(art, state)
              return matrix ? placed(matrix, svg) : svg
            })
            .join("")
        } else art = typeof item === "string" ? item : item(scene)
        return scopeIds(art, idPrefix + "asd" + i + "_")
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
