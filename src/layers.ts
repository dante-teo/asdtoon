import { anchor, type Art } from "./art.js"
import {
  multiply,
  origin,
  transform,
  type Point,
  type Rig,
  type State,
} from "./rig.js"
import { clamp } from "./time.js"

export interface Part {
  bone?: string
  z?: number | ((s: State) => number)
  region?: string
  attachment?: Omit<Attachment, "art" | "z">
  art: Art
}
export interface Outfit {
  parts: Record<string, Part>
  covers?: readonly string[]
}
export interface Attachment {
  anchor: string
  toward?: string
  art: Art
  z?: Part["z"]
  orientation?: "local" | "world" | "gravity"
  position?: boolean
  scale?: boolean
  offset?: Partial<Point>
  angle?: number
  swing?: { stiffness?: number; damping?: number }
}
export function mount(
  o: Omit<Attachment, "art" | "z">,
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
    // Bounded causal velocity history, evaluated from scratch at each sample.
    const frequency = Math.sqrt(stiffness)
    let last = p.x
    for (let i = 1; i <= 12 && (i - 1) / 20 < s.time; i++) {
      const t = i / 20
      // A previous view may predate this socket.
      const past = sample(Math.max(0, s.time - t)).points[o.anchor]
      if (!past) break
      const x = past.x
      sway +=
        (x - last) * Math.exp((-damping * t) / 2) * Math.cos(frequency * t)
      last = x
    }
  }
  // Keep the full affine basis when rotation and scale are inherited.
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

// Only the layer pass needs earlier states. Each render owns its own cache.
export function resolveLayers(
  state: State,
  sockets: Rig["sockets"],
  base: Parts,
  view: Parts | undefined,
  wardrobe: ReadonlyMap<string, Outfit>,
  evaluate: (time: number) => State,
) {
  let history: Map<number, State> | undefined
  const sample = (t: number) => {
    history ??= new Map()
    let past = history.get(t)
    if (!past) {
      past = evaluate(t)
      history.set(t, past)
    }
    return past
  }
  const parts = visibleParts(base, view, wardrobe)
  const layers = []
  for (const name of Object.keys(parts)) {
    const part = parts[name]
    if (!part) continue
    const z = typeof part.z === "function" ? part.z(state) : (part.z ?? 0)
    if (!Number.isFinite(z)) throw Error("Invalid depth for " + name)
    const matrix = partMatrix(part, name, state, sockets, sample)
    layers.push({
      matrix,
      name,
      art: part.art,
      bone: part.bone,
      attachment: part.attachment,
      z,
    })
  }
  return layers.sort((a, b) => a.z - b.z)
}
