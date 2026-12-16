# Authoring an action

Choose a lasting pose for a change of attitude and a temporary additive curve for a reaction. Keep offsets at zero on both ends to avoid a jump. Here is a reusable double take.

```ts
import {
  createCharacter,
  humanoidRig,
  motion,
  parallel,
  sequence,
  wait,
  tween,
  repeat,
} from "asdtoon"
const actor = createCharacter(humanoidRig())
const recoil = (amount: number) =>
  motion(0.4, (track, start) => {
    track.procedural(
      start,
      (u) => {
        const pulse = Math.sin(Math.PI * u) ** 2 * amount
        return {
          "head.y": -8 * pulse,
          "head.angle": 9 * pulse,
          wide: 0.24 * pulse,
        }
      },
      { duration: 0.4, layer: 12 },
    )
  })
actor.track.play(
  1,
  parallel(
    sequence(recoil(1), wait(0.12), recoil(0.48)),
    tween({ open: 0.8, brow: -6 }, { duration: 0.22 }),
  ),
  wait(0.45),
  tween({ open: 0, brow: 0 }),
)
actor.at(2.4).blink()
actor.track.play(3, repeat(2, sequence(recoil(0.3), wait(0.3))))
```

The action builder runs once to schedule clips. Its callback's start is in seconds. The procedural sampler runs on demand, including when computing baselines. Never depend on how often it runs. Compute noise from a seed and frame index. Give custom channels an initial value via design.initial when zero is unsuitable.

For a custom expression use `actor.at(0).expression({asym:.8,smile:-.4,brow:3})`. Then override one feature with `actor.at(.2).pose({open:.5})`. To follow a moving prop use `actor.at(1).reach("armR", t=>({x:90,y:-65+12*Math.sin(t)}))`. Fade the pin with `actor.at(3).release("armR")`. If a wrist flips during a partial blend, check whether the target crossed the shoulder or the ±180° rotation boundary. Adjust the approach pose, bend or staging. Compare the frame before and after contact.

## Temporary pointing

`pointAt` combines an arm reach with a numeric channel for your hand artwork. Read `state.pose.pointR ?? 0` for the right hand or `state.pose.pointL ?? 0` for the left. The channel targets 1. The rig supplies no finger artwork.

```ts
import { createCharacter, humanoidRig, frames } from "asdtoon"

const actor = createCharacter(humanoidRig(), { fps: 60 })
actor.at(0).reach("armR", { x: 50, y: -10 }, { duration: 0 })
actor.at(frames(60)).pointAt({ x: 100, y: -110 }, "R", {
  duration: frames(6),
  intensity: 0.5,
  hold: false,
})

console.log(actor.inspect(frames(66)).goals.length) // 2
console.log(actor.inspect(frames(67)).goals.length) // 1
```

The arm and finger share duration, easing and intensity. By default both hold after the transition. With `hold: false`, the last sample still includes the gesture. At the next sample the earlier reach continues and the finger returns to its underlying value without a fade. A zero-duration temporary gesture affects only its start instant.

## Post-constraint layers

```ts
import { createCharacter } from "asdtoon"
const a = createCharacter({ bones: { head: {} }, parts: {} })
a.at(0).lookAt((t) => ({ x: 200 - 45 * t, y: 25 }))
a.at(1).override({ gazeX: -1 }, { duration: 0.15, hold: 0.5, release: 0.2 })
a.at(1.2).override({ gazeY: 0.1 }, { mode: "add", layer: 2 })
a.at(2).releaseOverride("gazeY", 0.2, 2)
a.at(3).releaseLook({ duration: 0.25 })
console.log(a.explain("gazeX", 1.4))
```

Override duration means entry time, default zero. Omit hold and release for persistence. Otherwise the plateau and fade each default to zero. Times accept seconds or frames. The end of the fade is exclusive. A zero-length temporary override therefore has no active interval. The ease option affects entry, release uses smoothstep. Each replacement blends from the live lower result. Add mode contributes a weighted offset. Later layers win, then later starts, then later insertions. ReleaseOverride targets existing edits on one key and optionally one layer, preserving partial entry weight. Release during an existing automatic fade leaves that fade running.

Final edits affect numeric outputs, including solved bone angles. A transform change rebuilds world points subject to joint limits without solving constraints again. Contact can therefore move. Use release(chain, options) for IK and releaseLook(options) for directed gaze. Specify layer to release one priority or omit it to release all registered constraints of that kind. Register constraints before their releases. IK runs before gaze. Higher layers run later within each phase. Each constraint fades from zero, holds indefinitely by default and accepts the same timed hold and release as an override. Pose and procedural clips use a boolean hold instead.

Time is absolute in actor.at(t). Chain methods for simultaneous starts. Use after(delta) to advance relative to the preceding start or track.play for sequential and parallel Action values. Poses replace and persist by default, procedures add and expire. A same-layer replacement starts at the prior sampled value. When interrupting a multi-channel transition, key every channel that must change direction. Higher layers and final edits continue independently.

See [one cue, three readings](m4/README.md) for the runnable orb, cat and robot comparison.
