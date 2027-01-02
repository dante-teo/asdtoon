import type { Rig } from "./rig.js"

export const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180

export function boneOrder(rig: Rig, names = Object.keys(rig.bones)) {
  const done = new Set<string>(),
    pending = new Set<string>()
  function visit(n: string) {
    if (done.has(n)) return
    if (!n || !Object.hasOwn(rig.bones, n)) throw Error("Unknown bone " + n)
    if (pending.has(n)) throw Error("Cyclic bone " + n)
    pending.add(n)
    const b = rig.bones[n]
    if (b.parent !== undefined) visit(b.parent)
    if (
      ![
        b.x ?? 0,
        b.y ?? 0,
        b.angle ?? 0,
        b.scale ?? 1,
        b.pivot?.x ?? 0,
        b.pivot?.y ?? 0,
        ...(b.limits ?? []),
      ].every(Number.isFinite) ||
      (b.limits && b.limits[0] > b.limits[1])
    )
      throw Error("Invalid transform or limits for " + n)
    pending.delete(n)
    done.add(n)
  }
  for (const name of names) visit(name)
  return done
}
