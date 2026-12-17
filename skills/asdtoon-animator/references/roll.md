# Keep both tools through the roll

![Nine samples of Pip rolling right with the broom and dustpan](../assets/roll-sheet.png)

Read across each row: stand (0 s), compress (.80), tip (1.05), invert (1.32); uncoil (1.56), descend with the bristles clear (1.70), land (1.86), overshoot (2.02), settle (2.45). The little rock back before takeoff gives the travel a direction. Let the knees fold before the head comes around. Keep the wide gold bristles and the blue pan on opposite ends of the silhouette; the two flashes of color tell the audience which end is coming down next.

**Render and test.** Copy the installed `examples/` directory to an empty directory, then from that copy run:

```sh
pnpm install --frozen-lockfile
pnpm build && node dist/roll.js
```

This writes `output/roll-sheet.png`. `roll.ts` is example code. Both tools are drawn once, around the handle at local (0,0), and attached in local orientation. Never swap sockets when screen-left becomes screen-right. The broom stays behind the far fist and coat; the pan stays above the coat but below the near fist. Counter-rotating the far wrist lets the elbow fold without steering the broom into the head. Change the pose to expose the bristles, not the layer order to expose the entire handle.

**When a grip disappears:**

1. Inspect `order` and `matrices` at 1.32 s. If the tool lacks a resolved layer, check the active view and attachment anchor before editing the drawing. If present, apply its resolved matrix to the *local grip*, not to the center of the bristles or blade. Measure against the point on the intended hand. A layer in the SVG proves neither alignment nor visibility.
2. In the valid inversion the far hand's pixel is coat teal, but a pixel inside the bristles is gold and the pan blade is blue and its grip pixel is skin. The broom precedes the coat in `order`, and its transformed grip coincides with the far fist center (the origin of `handL`, independent of the socket): **covered, not lost**. The test also brackets entry and exit from solid coat coverage with fractional samples (the rounded pixel can change before or after a key).
3. `diagnose(-9)` deliberately slides the broom nine scene pixels along its own axis. The same color and order checks still pass, but the grip error becomes 9 instead of 0. A separate 12 px displacement of the pan socket gives a 12 px error against the near fist even though the pan still follows the socket. Fix the local offset or socket; moving the coat would only disguise the slip.

**Observed:** clean frozen consumer, published `asdtoon@0.3.2`, pnpm 11.28.13. Strict compilation, shared rig probe and roll render passed. Every frame through 2.5 s at 30 and 60 fps plus quarter-frame offsets around the turn and landing keys: one resolved part per designated owner, finite geometry, isolated raster bounds 66 × 18 px (broom) and 30 × 24 px (pan), transformed without resizing (tolerance 0.000001 px) and clear of the floor stroke at every sample, maximum grip errors **0/0 px** (same tolerance). Forward, reverse and seeded shuffled comparisons matched. Repository tests (106) and regression passed.

Inspected the nine-cell PNG: both end shapes remain distinct while the far fist vanishes into the coat at inversion; the landed feet open before the final upright hold. Pixels at selected points don't establish an unclipped silhouette between samples, convincing weight transfer, or whether the recovery feels rushed. Those need eyes on the full motion at speed; no playback review was performed.

**Installation check:** From the checkout root, `sh tests/skill-install.sh` exercised local discovery and project-scoped copy installation with Skills CLI 1.11.0. The installed entry point passed the YAML/name/description checks; its standalone examples resolved the published SDK locally and regenerated both reference sheets byte-for-byte. This tests the local source, not the post-merge GitHub command.
