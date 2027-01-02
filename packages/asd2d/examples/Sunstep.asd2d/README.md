# Sunstep

A 440-frame vertical dance at 24 fps. The SVG animation runs without external media. The soundtrack is added at export and is not bundled.

Run from the repository root after building the workspace.

```sh
project=packages/asd2d/examples/Sunstep.asd2d
pnpm asd2d preview "$project" --shot freestyle --interactive
pnpm asd2d render "$project" --shot freestyle --out output/sunstep --movie mp4
```

To add the soundtrack, set `take` to the rendered directory and `reference` to the original clip path. This reads only the audio stream for the mix.

```sh
ffmpeg -i "$take/review.mp4" -i "$reference" -map 0:v:0 -map 1:a:0 -map_metadata -1 -c:v copy -af "atrim=end=18.333333,afade=t=out:st=18.26:d=0.073" -c:a aac -b:a 256k -movflags +faststart "$take/Sunstep.mp4"
```

To reuse the previous Sunstep mix without re-encoding, set `mix` to its MP4 path and run this instead.

```sh
ffmpeg -i "$take/review.mp4" -i "$mix" -map 0:v:0 -map 1:a:0 -map_metadata -1 -c copy -movflags +faststart "$take/Sunstep.mp4"
```

- [Pose keys](shots/freestyle/motion.ts) use zero-based frame indices. The body track uses smoothed landmark measurements with corrections where the dancer turns out of view. The arm and leg keys keep the dancer’s right side first throughout each turn.
- [Choreography](shots/freestyle/move.ts) interpolates the poses. Rotation uses seconds and continuous degrees. Each row of `plants` in `motion.ts` specifies an ankle index, start frame, anchor frame and end frame. The ankle follows the same courtyard point between three-frame blends. Hair uses the SDK’s `springTrack` at 24 fps, baked once for reversible playback. To retime the forward kick, adjust the leg keys around frame 187, the support foot curve and the sole reveal together.
- [Dancer](characters/dancer/index.ts) draws each pose around the waist. Change the clothing paths, facial expression or hair motion here.
- [Courtyard](scenes/courtyard/setup.ts) uses a fixed seed for the foliage. The shot applies camera movement and drifting leaves.

## Editing the motion data

The animation uses a 540 × 960 stage and a 24 fps choreography clock. Shot frame 188 is key index 187. The first column in each track gives the sample time.

| Track | Time | Remaining columns |
| --- | --- | --- |
| `body` | Frames | Waist x and y, zoom, spine lean and belt roll in degrees |
| `arms` | Frames | Upper arm and forearm angles from downward vertical, right then left |
| `legs` | Frames | Right ankle x and lift, left ankle x and lift, right and left knee offsets |
| `rotation`, `toss`, `gazeOffset` | Seconds | Continuous degrees |
| `reach` | Frames | Right and left arm reach factors |
| `kick` | Frames | Visibility of the shoe sole |

The separate 12 Hz landmark rows contain pairs of x and y offsets. They follow the right arm, left arm, right leg and left leg in that order. Each limb has two vectors from the body toward the extremity.

## How the rig works

[Tracking](shots/freestyle/tracking.ts) passes 12 Hz relative joint vectors from [landmarks.ts](shots/freestyle/landmarks.ts) to ASDTOON’s `retargetMotion`. Each vector is a pair of offsets in screen coordinates. Zero-length pairs mark missing observations. The animation samples the resulting directions at 24 fps and blends them with authored poses, downweighting conflicts such as a swapped wrist. It keeps the contact constraints on the supporting shoe. The measurements contain no frames or sound.

[The dancer](characters/dancer/index.ts) uses `turnBody` to project the shoulders, ribs and waist from their own dimensions and orientations. Edit these sections to adjust the silhouette. Surface anchors position sleeves, seams and the shirt emblem. Rotation keys supply depth cues that a single camera cannot resolve reliably.
