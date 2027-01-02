# Changelog

## 0.6.0

- Added [selective prop masks](docs/clothing.md#hide-a-palm-behind-a-moving-phone) and a debug overlay for moving parts and attachments.
- Added [contact audits and event markers](docs/debug.md#audit-contacts-and-export-cues). ASD2D exports marked frames to `events.json` and checks event order during review.
- Added a [typing study](docs/verification.md#review-laptop-typing) that keeps alternating hand contacts aligned with tap events at different frame rates.

## 0.5.0

- Added `retargetMotion` to transfer tracked joint directions to a rig, `turnBody` to project rotating body sections, and `springTrack` for secondary motion that stays consistent when seeking.
- Added the Sunstep dance project to ASD2D with planted feet, independent shoulder and hip turns, and spring-driven hair.
- Added `asd2d skills` to browse and search bundled guides offline. Try `asd2d skills --search retargetMotion`. The guides remain available if `asd2d doctor` reports a renderer loading error.

## 0.4.0

- Moved the standalone SDK to a shared workspace with ASD2D. Existing public imports and animation behavior are unchanged.
- Released the ASD2D studio for Apple silicon via `brew install dante-teo/tap/asd2d`, with live preview, transparent rendering and OpenCut and ASD3D integration.

## 0.3.7

- Added a runnable wave to the animator skill. [Compare the wave and cup studies](docs/verification.md#review-the-wave-and-cup-studies) to check wrist movement, palm orientation and prop contact.

## 0.3.6

- Two-link chains can now end at a grip socket. Existing humanoid arm chains still end at the wrist. Each active reach in `inspect(t).goals` reports the endpoint name, final position and distance to the target.
- Added [`surfaceStroke`](docs/attachments.md#writing-on-a-moving-page) to drive a tool and its ink from one timed path on a moving surface.
- Added [`drawParts`](docs/debug.md#isolate-a-drawing-layer) to render selected character parts as an SVG fragment in scene coordinates.

## 0.3.5

- Added [`deformableLimb`](docs/clothing.md#artist-directed-elbows) for independently posed bends, with separate back and front layers for SVG and Canvas. Existing `reach` chains keep their endpoints.
- Added a [cup pickup and release study](docs/attachments.md#pick-up-a-cup-and-put-it-back) and a two-handed cup lesson in the animator skill. The lesson uses `limb` on SDK versions without `deformableLimb`.

## 0.3.4

- The installed animator skill now runs all bundled lessons with `pnpm lessons` from a copy of its `examples/` directory. The command builds the lessons and renders their reference sheets.
- Added artwork refinement lessons and motion diagnostics, plus frame-range controls and playback in the browser preview.
- Streamlined the SDK implementation while retaining its public API and behavior.
- Contributor checks are in the [verification guide](docs/verification.md). The instruction audit, including the blinded scorecard and archived evidence, is in `audit/context/` in the source checkout.

## 0.3.3

- Added an installable character animation skill with examples and delivery guidance.
- Made automated checks more deterministic and isolated release verification resources. The runtime and public API are unchanged from 0.3.2.

## 0.3.2

- Added examples for key transfers, semantic cues across rigs, layered SVG playback and secondary motion.
- Added a first animation guide and performance benchmarks. The runtime and public API are unchanged from 0.3.1.

## 0.3.1

- Added a [consumer roadmap](https://github.com/dante-teo/asdtoon/blob/2630ed48cf8813dbe49b6ef7f292d4b1c183e0d5/docs/task-7-roadmap.md) and reproducible examples for comparing character rigs.
- Expanded tests for authoring, interaction, playback and semantic actions. The runtime and public API are unchanged from 0.3.0.

## 0.3.0

- Separated bare rig construction from art. Removed illustrated defaults, production demos and positional attachment and fps overloads. See [breaking changes](docs/migration.md).
- Added independently ordered articulated branches, coverage regions, cuffs, contour controls and typed drawing helpers.
- Unified constraint and override timing, added priority-aware release and indexed persistent numeric tracks. Shared resolved attachment matrices with inspection.
- Added independent feature opt-outs and optional compatible shape interpolation under asdtoon/contours. See [verification](docs/verification.md).

### Fixes in 0.3.0

- [Pointing](docs/actions.md#temporary-pointing) now applies intensity and temporary timing to the arm and finger together.
- [Swinging attachments](docs/attachments.md#view-specific-sockets) can start on a socket introduced by a view change.
- Indexed timelines reuse a clip’s sampled values across channels during preparation and playback.

## 0.2.0 · local build

- Added tapered segments, shared silhouettes, clipping, weighted path deformation, wearable slots and a human rig shirt adapter.
- Added independent facial channels, configurable gaze axes, final overrides, gaze release, view cues, performance defaults and attachment inheritance with optional sway.
- Added inspection, property tracing and optional SVG tools under `asdtoon/debug`. See [migration](docs/migration.md).

## 0.1.1 · 2026-12-16

- Prepared the public npm package with canonical Git repository metadata and npm installation instructions in English and Simplified Chinese.
- The runtime and public API are unchanged from 0.1.0.

## 0.1.0 · 2026-12-16

- Initial release with a TypeScript character builder, open rig format, hierarchical transforms, joint limits and two-link IK.
- Added numeric tracks, expressions, gestures, attachments, random access, SVG scenes and Node sequence export.
- Included three original example characters, The Button, eight studies, standalone preview generator, benchmarks and tests.

### Fixes included in 0.1.0

- Relative starts and repeated waits now land on the intended frame. Temporary clips include their exact end instant.
- Two-link IK now respects signed joint limits when choosing between equivalent rotations, including fully folded elbows and knees.
- SVG output now scopes Unicode IDs and their local references per item while preserving custom data attributes and visible text.
