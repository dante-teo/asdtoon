import { isDeepStrictEqual } from "node:util"
import { createScene, frames, type Character, type Size } from "asdtoon"

function motion(actor: Character, frame: number, parts?: readonly string[]) {
  const { state, view, clips } = actor.inspect(frames(frame))
  const { sockets } = actor.rig(state.time)
  const parent = (key?: string) => (key ? sockets?.[key]?.bone : undefined)
  return {
    fps: actor.track.fps,
    time: state.time,
    timing: clips.map(({ start, end }) => ({ start, end })),
    view,
    points: state.points,
    world: state.world,
    pose: state.pose,
    bindings: Object.fromEntries(
      actor
        .layers(state)
        .filter(({ name }) => !parts || parts.includes(name))
        .map(({ name, bone, attachment, matrix }) => [
          name,
          {
            bone,
            attachment,
            matrix,
            socketParent: parent(attachment?.anchor ?? bone),
            towardParent: parent(attachment?.toward),
          },
        ]),
    ),
  }
}

export function compareMotion(
  before: Character,
  after: Character,
  samples: Iterable<number>,
  parts?: readonly string[],
) {
  return Array.from(samples, (frame) => {
    const a = motion(before, frame, parts),
      b = motion(after, frame, parts)
    const changed = (Object.keys(a) as (keyof typeof a)[]).filter(
      (key) => !isDeepStrictEqual(a[key], b[key]),
    )
    return { frame, changed }
  }).filter((row) => row.changed.length)
}

type Raster = Size & { pixels: Uint8Array }

export function coverage(
  actor: Character,
  frame: number,
  size: Size,
  pad: number,
  render: (svg: string) => Raster,
) {
  const { width, height } = size
  if (![width, height, pad].every((n) => Number.isSafeInteger(n) && n > 0))
    throw Error("Use positive whole pixel dimensions and padding")
  const w = width + 2 * pad,
    h = height + 2 * pad
  const svg = createScene({ width, height, fps: actor.track.fps })
    .add(actor)
    .renderSVG(frames(frame), { width: w, height: h })
  const box = `viewBox="0 0 ${width} ${height}"`
  if (!svg.slice(0, svg.indexOf(">")).includes(box))
    throw Error("Unexpected scene viewport")
  const raster = render(svg.replace(box, `viewBox="-${pad} -${pad} ${w} ${h}"`))
  const pixels = raster.pixels
  if (
    raster.width !== w ||
    raster.height !== h ||
    pixels.length !== w * h * 4
  )
    throw Error("Expected padded RGBA raster")
  let inside = 0,
    outside = 0,
    touchesMargin = false
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!pixels[4 * (y * w + x) + 3]) continue
      if (x >= pad && x < pad + width && y >= pad && y < pad + height) inside++
      else outside++
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touchesMargin = true
    }
  return { frame, inside, outside, touchesMargin }
}
