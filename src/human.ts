import type { Bone, Chain, Socket } from "./rig.js"
import type { Side } from "./character.js"

export interface Proportions {
  body?: number
  arm?: number
  leg?: number
  shoulderWidth?: number
  hipWidth?: number
  head?: number
}
type Joint =
  | "torso"
  | "head"
  | `${"arm" | "fore" | "hand" | "leg" | "shin" | "foot"}${Side}`
export function humanoidRig({
  body = 105,
  arm = 66,
  leg = 76,
  shoulderWidth = 88,
  hipWidth = 49,
  head = 1,
}: Proportions = {}) {
  for (const [name, n] of Object.entries({
    body,
    arm,
    leg,
    shoulderWidth,
    hipWidth,
    head,
  }))
    if (!(Number.isFinite(n) && n > 0))
      throw Error("Invalid proportion " + name)
  const bones = {
    torso: {},
    head: { parent: "torso", y: -body, scale: head },
  } as Record<Joint, Bone>
  const sockets = { face: { bone: "head", point: { x: 0, y: -56 } } } as Record<
    "face" | `grip${Side}`,
    Socket
  >
  const chains = {} as Record<`${"arm" | "leg"}${Side}`, Chain>
  for (const side of ["L", "R"] as const) {
    const s = side === "L" ? -1 : 1
    bones[`arm${side}`] = {
      parent: "torso",
      x: (s * shoulderWidth) / 2,
      y: -body + 32,
      angle: -s * 14,
    }
    bones[`fore${side}`] = { parent: "arm" + side, y: arm, angle: s * 9 }
    bones[`hand${side}`] = { parent: "fore" + side, y: arm }
    bones[`leg${side}`] = {
      parent: "torso",
      x: (s * hipWidth) / 2,
      y: 1,
      angle: -s * 4,
    }
    bones[`shin${side}`] = { parent: "leg" + side, y: leg, angle: s * 3 }
    bones[`foot${side}`] = { parent: "shin" + side, y: leg }
    sockets[`grip${side}`] = { bone: "hand" + side, point: { x: 0, y: 13 } }
    chains[`arm${side}`] = {
      upper: "arm" + side,
      lower: "fore" + side,
      end: "hand" + side,
      bend: s,
    }
    chains[`leg${side}`] = {
      upper: "leg" + side,
      lower: "shin" + side,
      end: "foot" + side,
      bend: s === 1 ? -1 : 1,
    }
  }
  return { bones, sockets, chains }
}
