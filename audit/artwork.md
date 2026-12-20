# Artwork workflow review

The production exposed two recurring costs. Artists need to see ink beyond rig landmarks and verify motion independently of appearance. Existing pose callbacks already handle local deformation. The animator lesson keeps the outer head fixed while weighting fringe coordinates by turn. The reed applies the same idea to wind with a fixed base. Explicit coordinates leave the artist in control of anchors and curvature. A hair API, SVG parser or physics system would add complexity without improving either study.

![Original Pip, revised Pip and reed at quarter-second intervals from zero to one second](artwork.png)

I inspected these five poses at 50, 100 and 200 pixels per tile. At 50 pixels the highlight becomes subtle, while the collar, blink and change from frown to smile remain readable. At 200 pixels the fringe stays clear of the eyes through both turns. The reed tip crosses the base line’s midpoint while the root stays planted.

## Verification

- Node 26.14.0 and pnpm 11.28.13, offline frozen install. All 125 tests passed. Build checked 15 published examples. CI formatting, comment checks, interpreter tests and test boundaries passed.
- `docs/check-packed-release.sh` passed against the 0.3.3 tarball in three isolated installations outside the checkout. The public consumer passed all 15 authoring tasks. M1 verified that `saxes` could not resolve from the consumer directory, and M5 verified the same from inside the installed SDK. Both checks passed.
- In a separate renderer-enabled fixture I unpacked the pnpm tarball into node_modules/asdtoon and compiled the skill lessons and packaged consumer and review examples together. Offline resolution of the modified lesson lock lacked optional renderer metadata, so the fixture used the repository frozen development lock including Node 24 types instead of the lesson’s Node 22 types. This tests the candidate, leaving the standalone lesson’s 0.3.2 pin unchanged. All lessons and 15 consumer tasks passed. The refinement lesson compared 25 samples in forward, reverse and shuffled order.
- The beacon reported unchanged motion across frames 0–24. Its enlarged light first spilled six nontransparent pixels at frame 19 and reached 58 at frame 24 with the center still inside. The padded raster measures sampled ink at one resolution. It can miss distant shapes or masked content. Area changes merit review even when intentional.
- The package retains four entry points and zero runtime dependencies. Node comparison and optional rendering stay in examples. Comparing selected public state, timing and bindings allows visual changes without mandatory snapshots. Exact equality can flag harmless rounding and cannot prove equivalence between samples.
