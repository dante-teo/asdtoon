import { anchor, draw, placed, type Art } from "./art.js"
import {
  multiply,
  origin,
  transform,
  type Point,
  type Rig,
  type State,
} from "./rig.js"
import { clamp, memoize } from "./time.js"

interface Drawing {
  occludes?: { parts: readonly string[]; shape: Art }
  z?: number | ((s: State) => number)
  art: Art
}
export interface Part extends Drawing {
  bone?: string
  region?: string
  attachment?: Mount
}
export interface Outfit {
  parts: Record<string, Part>
  covers?: readonly string[]
}
export interface Attachment extends Drawing, Mount {}
export interface Mount {
  anchor: string
  toward?: string
  orientation?: "local" | "world" | "gravity"
  position?: boolean
  scale?: boolean
  offset?: Partial<Point>
  angle?: number
  swing?: { stiffness?: number; damping?: number }
}
export function mount(
  o: Mount,
  s: State,
  sample: (t: number) => State,
  bone: string,
) {
  const m = s.world[bone],
    p = anchor(s, o.anchor)
  if (!m) throw Error("Unknown mount " + bone)
  const target = o.toward ? anchor(s, o.toward) : undefined
  const local = !target && (o.orientation ?? "local") === "local"
  const { x, y } = o.position === false ? origin : p
  const offset = transform(o.offset?.x, o.offset?.y, o.angle)
  let sway = 0
  if (o.swing || o.orientation === "gravity") {
    const { stiffness = 120, damping = 16 } = o.swing ?? {}
    if (
      !Number.isFinite(stiffness) ||
      stiffness <= 0 ||
      !Number.isFinite(damping) ||
      damping <= 0
    )
      throw Error("Positive swing parameters required")
    const frequency = Math.sqrt(stiffness)
    let last = p.x
    for (let i = 1; i <= 12 && (i - 1) / 20 < s.time; i++) {
      const t = i / 20
      const past = sample(Math.max(0, s.time - t)).points[o.anchor]
      if (!past) break
      const x = past.x
      sway +=
        (x - last) * Math.exp((-damping * t) / 2) * Math.cos(frequency * t)
      last = x
    }
  }
  const [a, b, c, d] = m
  if (local && o.scale !== false && !sway)
    return multiply([a, b, c, d, x, y], offset)

  const sign = local && a * d - b * c < 0 ? -1 : 1
  const angle = target
    ? (Math.atan2(target.y - p.y, target.x - p.x) * 180) / Math.PI
    : local
      ? (Math.atan2(sign * b, sign * a) * 180) / Math.PI
      : 0
  const width = Math.hypot(a, b)
  const sx = o.scale === false ? 1 : width
  const sy = o.scale === false ? 1 : Math.hypot(c, d)
  const rotation = angle + clamp(sway / (width || 1), -32, 32)
  return multiply(transform(x, y, rotation, sign * sx, sy), offset)
}

type Parts = Record<string, Part | null>

function visibleParts(
  base: Parts,
  view: Parts | undefined,
  wardrobe: ReadonlyMap<string, Outfit>,
) {
  if (!view && !wardrobe.size) return base
  const parts = { ...base, ...view }
  for (const [slot, outfit] of wardrobe) {
    if (outfit.covers)
      for (const [name, part] of Object.entries(parts)) {
        if (part?.region && outfit.covers.includes(part.region))
          delete parts[name]
      }
    for (const [name, part] of Object.entries(outfit.parts))
      parts[slot + "." + name] = part
  }
  return parts
}

function partMatrix(
  part: Part,
  name: string,
  state: State,
  sockets: Rig["sockets"],
  sample: (t: number) => State,
) {
  const { bone, attachment } = part
  if (bone && attachment)
    throw Error("Conflicting attachment and bone for " + name)
  const key = attachment?.anchor ?? bone
  if (!key) return
  const socket = sockets?.[key]
  if (attachment) return mount(attachment, state, sample, socket?.bone ?? key)
  if (socket)
    return multiply(
      state.world[socket.bone],
      transform(socket.point?.x, socket.point?.y),
    )
  if (!state.world[key]) throw Error("Unknown part anchor " + key)
  return state.world[key]
}

export function resolveLayers(
  state: State,
  sockets: Rig["sockets"],
  base: Parts,
  view: Parts | undefined,
  wardrobe: ReadonlyMap<string, Outfit>,
  evaluate: (time: number) => State,
) {
  const sample = memoize(evaluate)
  const parts = visibleParts(base, view, wardrobe)
  const layers = []
  for (const name of Object.keys(parts)) {
    const part = parts[name]
    if (!part) continue
    const z = typeof part.z === "function" ? part.z(state) : (part.z ?? 0)
    if (!Number.isFinite(z)) throw Error("Invalid depth for " + name)
    const matrix = partMatrix(part, name, state, sockets, sample)
    const { art, bone, attachment, occludes } = part
    layers.push({ matrix, name, art, bone, attachment, z, occludes })
  }
  return layers.sort((a, b) => a.z - b.z)
}

type Layer = ReturnType<typeof resolveLayers>[number]

function drawLayer(layer: Layer, state: State, art = layer.art) {
  const svg = draw(art, state)
  return svg && layer.matrix ? placed(layer.matrix, svg) : svg
}

function maskId(index: number, shape: string) {
  let hash = 0x811c9dc5
  for (let i = 0; i < shape.length; i++)
    hash = Math.imul(hash ^ shape.charCodeAt(i), 0x01000193)
  return `asd_occlusion_${index}_${(hash >>> 0).toString(36)}`
}

function occluders(layers: Layer[], state: State, selected?: Layer[]) {
  const shapes = []
  for (const [index, layer] of layers.entries()) {
    const rule = layer.occludes
    if (!rule) continue
    if (selected && !selected.some(({ name }) => rule.parts.includes(name)))
      continue
    const shape = drawLayer(layer, state, rule.shape)
    if (shape)
      shapes.push({ id: maskId(index, shape), shape, parts: rule.parts })
  }
  return shapes
}

export function drawOccluders(layers: Layer[], state: State) {
  const shapes = occluders(layers, state)
    .map((o) => o.shape)
    .join("")
  return shapes ? `<g fill="#ff2080" opacity="0.5">${shapes}</g>` : ""
}

const maskBounds = 'x="-100%" y="-100%" width="300%" height="300%"'

export function drawLayers(
  layers: Layer[],
  state: State,
  names?: readonly string[],
) {
  const selected = names ? layers.filter((l) => names.includes(l.name)) : layers
  const masks = occluders(layers, state, selected)
  const defs = masks
    .map(
      ({ id, shape }) =>
        `<mask id="${id}" maskUnits="userSpaceOnUse" ${maskBounds}><rect ${maskBounds} fill="white"/><g fill="black">${shape}</g></mask>`,
    )
    .join("")
  const body = selected
    .map((layer) => {
      let svg = drawLayer(layer, state)
      for (const { id, parts } of masks)
        if (parts.includes(layer.name)) svg = `<g mask="url(#${id})">${svg}</g>`
      return svg
    })
    .join("")
  return defs ? `<defs>${defs}</defs>` + body : body
}
