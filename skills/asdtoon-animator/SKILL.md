---
name: asdtoon-animator
description: Runnable Asdtoon character animation lessons for TypeScript.
---

In a copy of this skill's [examples](examples/package.json) directory run

```sh
pnpm install --frozen-lockfile
pnpm lessons
```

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
