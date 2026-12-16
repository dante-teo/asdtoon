# Authoring an action

Choose a lasting pose for a change of attitude and a temporary additive curve for a reaction. Keep offsets at zero on both ends to avoid a jump. Here is a reusable double take.

```ts
import {
  createCharacter,
  human,
  motion,
  parallel,
  sequence,
  wait,
  tween,
  repeat,
} from "asdtoon"
const actor = createCharacter(human())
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
