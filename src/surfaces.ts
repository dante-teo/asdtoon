import type { Part, Outfit } from "./layers.js"
import {
  anchor,
  draw,
  segments,
  silhouette,
  placed,
  type Outline,
  type Surface,
  type Art,
} from "./art.js"
import { circle, ellipse } from "./shapes.js"
import { transform, type Chain } from "./rig.js"

export interface Cover {
  /** Distance along the two links in link units, between 0 and 2. */
  length: number
  fill: string
  width?: readonly [number, number, number]
  /** Cuff is local to the end of the covering, with +y along the link. */
  cuff?: Art
}
export interface Branch extends Chain {
  width: readonly [number, number, number]
  fill: string
  cover?: Cover
  endShape?: Art
  endLayer?: "joined" | "front"
  z?: Part["z"]
}
export interface Articulation {
  base: Surface
  outline: Outline
  trim?: Art
  links: Record<string, Branch>
  region?: string
  z?: number
}
// The cuff and the garment boundary share one fractional link coordinate.
function coverArt(
  { upper, lower, end, width, cover }: Branch,
  outline: Outline,
): { surface: Art; fill: string; rootWidth: number; cuff?: Art } | undefined {
  const length = cover?.length ?? 0
  if (!cover || length === 0) return
  const { fill, cuff } = cover
  if (!Number.isFinite(length) || length < 0 || length > 2)
    throw Error("Coverage must span 0 to 2 links")

  const w = cover.width ?? [width[0] + 6, width[1] + 6, width[2] + 6]
  const link = length > 1 ? 1 : 0
  const from = link ? lower : upper
  const to = link ? end : lower
  const at = length - link
  const edge = { from, to, at }
  const diameter = w[link] + at * (w[link + 1] - w[link])
  const surface = silhouette(
    outline,
    ...segments({
      from: upper,
      through: link ? lower : undefined,
      to: edge,
      width: link ? [w[0], w[1], diameter] : [w[0], diameter],
      fill,
      openStart: true,
    }),
  )
  const cloth = { surface, fill, rootWidth: w[0] }
  if (!cuff) return cloth
  const placeCuff: Art = (s) => {
    const a = anchor(s, from),
      b = anchor(s, to),
      p = anchor(s, edge)
    const angle = (Math.atan2(a.x - b.x, b.y - a.y) * 180) / Math.PI
    const k = Math.abs(s.pose.scale ?? 1)
    return placed(
      transform(p.x, p.y, angle, s.pose.mirror ? -k : k, k),
      draw(cuff, s),
    )
  }
  return { ...cloth, cuff: placeCuff }
}

/** Join each root to the base, keeping the rest of each branch in its own depth plane. */
export function articulated({
  base,
  outline,
  links,
  trim,
  region = "body",
  z = 0,
}: Articulation): Outfit {
  const roots: Surface[] = [base]
  const parts: Record<string, Part> = {}
  for (const [name, b] of Object.entries(links)) {
    if (name === "base" || name === "trim")
      throw Error("Reserved branch name " + name)
    const { upper, lower, end, fill, width, endShape } = b
    const cloth = coverArt(b, outline)
    const r = Math.max(width[0], cloth?.rootWidth ?? 0) / 2
    roots.push({
      fill: cloth?.fill ?? fill,
      shape: (s) => {
        const p = anchor(s, upper)
        return circle({ ...p, r: r * Math.abs(s.pose.scale ?? 1) })
      },
    })
    const anatomy = segments({
      from: upper,
      through: lower,
      to: end,
      width,
      fill,
      openStart: true,
    })
    const tip = endShape ? { bone: end, shape: endShape, fill } : undefined
    const front =
      tip && b.endLayer === "front" ? silhouette(outline, tip) : undefined
    if (tip && !front) anatomy.push(tip)
    const skin = silhouette(outline, ...anatomy)
    parts[name] = {
      region,
      z: b.z ?? z + 2,
      art: (s) => {
        let svg = draw(skin, s)
        if (cloth) svg += draw(cloth.surface, s)
        if (front) svg += draw(front, s)
        if (cloth?.cuff) svg += draw(cloth.cuff, s)
        return svg
      },
    }
  }
  const body: Part = { art: silhouette(outline, ...roots), region, z }
  return {
    covers: [region],
    parts: {
      base: body,
      ...(trim
        ? { trim: { bone: base.bone, art: trim, z: z + 1, region } }
        : {}),
      ...parts,
    },
  }
}

export interface Shirt {
  /** Base depth. Trim and arms default to z + 1 and z + 2. */
  z?: number
  torso: Art
  fill: string
  skin: string
  outline: Outline
  sleeves?: Partial<Record<"L" | "R", number>>
  cuffs?: Partial<Record<"L" | "R", Art>>
  depth?: Partial<Record<"L" | "R", Part["z"]>>
  handLayer?: Partial<Record<"L" | "R", "joined" | "front">>
  armWidth?: readonly [number, number, number]
  hand?: Art
  trim?: Art
}
export function shirt(o: Shirt): Outfit {
  const links: Record<string, Branch> = {}
  for (const side of ["R", "L"] as const) {
    const length = o.sleeves?.[side] ?? 0.55
    links["arm" + side] = {
      upper: "arm" + side,
      lower: "fore" + side,
      end: "hand" + side,
      fill: o.skin,
      endLayer: o.handLayer?.[side] ?? (length > 1 ? "front" : "joined"),
      width: o.armWidth ?? [30, 25, 20],
      endShape: o.hand ?? ellipse({ y: 11, rx: 15, ry: 18 }),
      cover: {
        length,
        fill: o.fill,
        cuff: o.cuffs?.[side],
      },
      z: o.depth?.[side],
    }
  }
  return articulated({
    base: { shape: o.torso, bone: "torso", fill: o.fill },
    links,
    outline: o.outline,
    trim: o.trim,
    z: o.z,
    region: "upper",
  })
}
