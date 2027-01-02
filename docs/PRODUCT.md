# ASD2D and ASDTOON

An animator should be able to change one beat, inspect it in isolation and deliver the same performance from a clean checkout. ASD2D is the production tool. ASDTOON lets applications use the same character animation model without installing the studio.

## Author a reusable performance

- Keep a production in a portable, version-controlled `.asd2d` folder. Artists can inspect the cast, find consumers of a shared resource and copy a character with all of its declared dependencies. Import must protect local edits.
- Separate illustration, skeleton and timing. Two instances can share a design while keeping independent schedules. The same named cue can make a cat fan its ears or a robot light its lamp.
- Support custom SVG, procedural art, pose tracks, expressions, gaze, two-link reaches, grip sockets, layered clothing and selective masks. A shot can replace a scene item, hide it or draw an overlay without modifying the reusable scene.
- Inspection and validation must work without executing project scripts. Explain missing dependencies, cycles and invalid ranges before rendering. Execution of project TypeScript and embedded SVG requires trusted input.

## Inspect a frame

A frame label must identify the same pose, pixels and ordered events after a seek, reverse playback, a partial render or a cache hit under identical inputs and renderer settings. Shot labels are positive and inclusive. The first frame maps to local frame zero. A still has zero elapsed time and progress.

Live Preview supports playback, stepping and seeking. A broken edit must produce a visible diagnostic and a corrected edit must restore playback. Review compares two sampling orders. Artists still need to inspect silhouettes, contacts and continuity between samples. [Sunstep](DESIGNS.md#sunstep-choreography) and the [contact studies](DESIGNS.md#visual-checks) illustrate these checks.

## Deliver a take

Write each take outside the source project in a fresh directory. Preserve frame labels in numbered PNGs and event data. Keep transparent output possible and movie encoding optional. A verified sequence must be consecutive and match its recorded dimensions and hashes. Sparse samples remain useful for review.

Support transparent layers over matching ASD3D plates and timeline handoff to OpenCut. Send machine-readable results to stdout and progress or diagnostics to stderr in JSON mode. Offline instructions must remain readable even when the renderer cannot load. See the [delivery guide](../README.md#delivery) for formats and limits.
