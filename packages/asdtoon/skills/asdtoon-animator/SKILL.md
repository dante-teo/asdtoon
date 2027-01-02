---
name: asdtoon-animator
description: Animate TypeScript characters with Asdtoon. Use for character performance, waves, artist-directed elbows, prop contact, layered artwork and frame-by-frame review.
---

In a copy of this skill's [examples](examples/package.json) directory run

```sh
pnpm install --frozen-lockfile
pnpm lessons
```

## Choose a hand study

| Action | Inspect first | Review sheet |
| --- | --- | --- |
| [Wave](examples/wave.ts) | Elbow silhouette, wrist sweep, palm facing | `output/wave.png` |
| [Set down a cup](examples/contact.ts) | Both grip points, landing, release | `output/contact.png` |

## Wave with an open palm

Run `pnpm build && node dist/wave.js`. Read the two rows in order at
30 fps reference frames 0, 8, 18, 25, 35 and 45.

- **Stage the elbow.** In `wavePose`, lift the upper arm and bend the
  forearm separately. Screen y increases downward. The elbow inherits
  the upper arm’s rotation, so subtract the upper arm angle from the
  desired forearm angle. The elbow stays out and slightly below the shoulder
  during the greeting. With `reach`, check the bend side even when the
  wrist hits its target.
- **Compare frames 18 and 25.** The elbow stays put while the fingertips
  swing to opposite sides of the wrist. In this drawing, the tip should
  clear the wrist center by more than half the wrist width on both sides.
  Set the wrist's `17 * sweep` contribution to zero and rerun the study. The fingertip check should
  catch the shorter inward swing before the lesson writes a new PNG.
  Restore the sweep and rerun to refresh the sheet.
- **Show the palm.** Watch the thumb, spread fingers and crease as the
  hand turns toward the viewer, then narrows on the way down. The hand
  path divides its base width by the palm scale to keep the wrist joint
  aligned. Check at delivery size. A round marker hides the turn.

## Direct elbows and keep both hands on a prop

Run `pnpm build && node dist/contact.js` for the [cup study](examples/contact.ts).
Edit the [poses and contact points](examples/fixtures/contact.ts).
Read `output/contact.png` left to right. Lower the cup, adjust both elbows
without moving the cup, then separate the hands. Compare poses at delivery
size before inspecting the outlines. The cup lands at 1 s. Both grips stay
planted until release at 1.5 s, when the table takes over.

- **Choose the motion model.** For fixed bone lengths, `humanoidRig()` ends
  `reach("armR", …)` at the wrist. Its default `gripR` sits 13 local units
  farther along the hand. Check the actual socket on a custom rig. If the
  grip misses a fixed handle, restage the reach or leave the object in place.
- **Direct the silhouette.** For cartoon foreshortening, give shoulder,
  elbow and palm the same parent. Pose the elbow independently. Try moving
  one elbow in the second beat and check that neither hand slides. Use
  `deformableLimb({ from, through, to, width, fill, outline })` when the
  installed SDK exports it. It draws the existing pose. Put `back` below
  the table and `front` above it, both without a part bone. For Canvas,
  draw each layer from `strokes(state)` in order with round joins. Set
  `ctx.lineCap` from each stroke’s `lineCap` to avoid a seam at the bend.
  The bundled 0.3.2 install uses a continuous `limb()` in one layer.
- **Transfer the prop.** Attach an upright cup to one grip and check the
  other against a second contact point. At release, switch to the matching
  table position. Seek across the boundary in both directions. Check
  elbow folds, finger opening and prop drift separately. The study uses
  simple palm markers, so supply finger poses for a close-up.

## Refine artwork on an existing performance

Run just these studies with `pnpm build && node dist/refine.js`. Open the
three strips in `output/` at 100% (100 pixels per pose), then zoom out to
half size or your delivery size. Read the action before zooming in for seams.

1. **Keep a likeness.** Compare `plain.png` and `refined.png` column by
   column. In [portrait](examples/refine.ts), Pip starts with a circular
   cap behind an oval face, two eyes and a mouth. Cover the interior and
   check the off-center crest. Reveal the face and check the eye spacing.
   Pip keeps round cheeks, wide eye spacing and an asymmetric crest in both
   cuts. Pick your own recognition cues before changing a design.
2. **Spend detail where it reads.** The collar echoes the face's warm
   color. The lighter lock separates two dark masses and one curved stroke
   describes its direction. Try removing the stroke, then doubling its
   width. If the line draws attention before the expression at delivery
   size, reduce its contrast or leave it out.
3. **Reuse the turn.** The eyes and mouth slide nine local units each way
   within a fixed face contour. The fringe tip follows 70% of that slide
   while its anchors stay fixed on the cap. If you change the fraction,
   update the expected tip positions and check both extremes for eye
   clearance. In the middle
   pose the blink should still read as two short marks. The root carries
   the whole drawing across the frame. Keep the timing in `study` unchanged
   while editing the art. The lesson compares pose values, part matrices
   and draw order throughout the second and checks SVG seeking.
4. **Transfer the idea.** In [reed](examples/refine.ts), wind moves the
   blade's base, curve handles and seed head by zero, a quarter and the
   full displacement respectively. Compare `reed.png` with a linear weight
   (replace `h * h` with `h`). Watch where the stem bends and whether its
   foot slides. These weights place Bézier controls in local space. The
   handles pull the curve toward them without lying on it in general. The
   blade uses the same height on each side to keep horizontal thickness as
   its centerline moves.

For .asd2d projects, keep these performances in reusable character and action modules. Schedule cues during scene setup, then use the asd2d skill for frame review and delivery.
