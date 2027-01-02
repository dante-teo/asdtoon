import {
  createCharacter,
  createScene,
  frames,
  humanoidRig,
  type Side,
  type State,
} from "asdtoon"

const lid = '<rect x="82" y="145" width="156" height="64" rx="8"/>'
function sleeve(side: Side) {
  return ({ points }: State) => {
    const path = ["arm", "fore", "hand"]
      .map((key) => points[key + side])
      .map((p) => p.x + "," + p.y)
    return `<polyline points="${path.join(" ")}" fill="none" stroke="#ed784e" stroke-width="23"/>`
  }
}

export function typingShot({
  fps = 24,
  beats = 12,
  intensity = 1,
  variation = 0.3,
} = {}) {
  const scene = createScene({
    width: 320,
    height: 224,
    fps,
    background: "#ffedce",
  })
  const actor = createCharacter(
    {
      ...humanoidRig({ arm: 48, body: 78, shoulderWidth: 92 }),
      initial: { x: 160, y: 155 },
      parts: {
        body: {
          bone: "torso",
          art: '<rect x="-55" y="-60" width="110" height="111" rx="29" fill="#c84330"/>',
        },
        head: {
          bone: "head",
          art: ({
            pose,
          }) => `<circle cy="-18" r="45" fill="#382742"/><rect x="-39" y="-45" width="78" height="74" rx="32" fill="#ffb37b"/>
        <g fill="#382742" transform="translate(0 ${5 * (pose.gazeY ?? 0)}) scale(1 ${1 - 0.94 * (pose.blink ?? 0)})"><ellipse cx="-16" rx="4" ry="7"/><ellipse cx="16" rx="4" ry="7"/></g>
        <path d="M-6 15 q6 4 12 0" fill="none" stroke="#382742" stroke-width="3"/>`,
        },
        display: {
          art:
            '<g fill="#384763">' +
            lid +
            '</g><circle cx="160" cy="177" r="7" fill="#ffedce"/>',
          occludes: { parts: ["left", "right", "palmL", "palmR"], shape: lid },
        },
        left: { art: sleeve("L") },
        right: { art: sleeve("R") },
        palmL: { bone: "handL", art: '<circle r="14" fill="#ffb37b"/>' },
        palmR: { bone: "handR", art: '<circle r="14" fill="#ffb37b"/>' },
      },
    },
    { fps },
  )
  const spacing = Math.max(1, fps / 4)
  const beatFrame = (i: number) => Math.round(i * spacing)
  const duration = beatFrame(beats) / fps
  for (let i = 0; i < beats; i++)
    scene.mark(i % 2 ? "tapR" : "tapL", frames(beatFrame(i)))

  function phaseAt(time: number) {
    const frame = time * fps
    const nearest = Math.round(frame / spacing)
    const i = frame < beatFrame(nearest) ? nearest - 1 : nearest
    const start = beatFrame(i)
    return i + (frame - start) / (beatFrame(i + 1) - start)
  }

  for (const side of ["L", "R"] as const) {
    const sign = side === "L" ? -1 : 1
    actor.at(0).reach(
      `arm${side}`,
      (time) => {
        const phase = phaseAt(time)
        const lift = (1 + sign * Math.cos(Math.PI * phase)) / 2
        return {
          x: 160 + sign * 33 + 12 * variation * Math.sin(phase * 1.7),
          y: 161 - 39 * lift * intensity,
        }
      },
      { duration: 0, hold: duration, release: 0.3 },
    )
  }
  actor
    .at(0)
    .lookAt({ x: 160, y: 175 }, { duration: 0 })
    .pose({ y: 155 + 6 * intensity }, { duration: 0.3 })
  actor.at(duration / 2).blink()
  actor.at(duration).pose({ y: 155 }, { duration: 0.3 })
  scene.add(
    actor,
    '<rect x="63" y="206" width="194" height="7" rx="3" fill="#647798"/>',
  )
  return { scene, actor }
}
