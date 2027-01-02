---
name: asd2d
description: Author, inspect, preview and deliver trusted .asd2d animation projects using the ASD2D CLI and ASDTOON.
---

# ASD2D studio

1. Run `asd2d doctor --json`, then `asd2d inspect PATH.asd2d --json`. For new work run `asd2d init PATH.asd2d`. Use `--empty` for a cast library. Read project.json before choosing timing or framing.
2. Trace shared work with `inspect PATH.asd2d --ref character:pilot --json`. Use `add PATH.asd2d KIND ID --uses kind:id,kind:id`. Kinds include rig, expression, character, action, prop, script, asset, scene and shot. Copy an image or font via `add PATH.asd2d asset ID --source FILE`. Keep the originals intact.
3. Import from ../../asd2d.ts in resource modules. Default-export factories for mutable characters. In scenes/ID/setup.ts use `scene(({use}) => ({lead: use<() => Character>("character:pilot")()}))`. Put each cross-resource import in the importing resource’s own `uses`. A scene declaration alone cannot make a character portable. Compose rigs, expressions and actions with ASDTOON. Schedule gestures once during setup. For pose and attachment details run `asd2d skills animator attachments`.
4. Create a shot via `add PATH.asd2d shot take --scene deck`. In move.ts return keyed replacements or overlays from `shot(({t,seconds,frame}) => ({...}))`. Keep each sample independent. The start and end are inclusive. First frame is zero seconds. Check gaze, contact, silhouette and continuity in the preceding and following shots.
5. Run `validate PATH.asd2d --json` for metadata. Preview a trusted shot to check its TypeScript imports. Use `preview PATH.asd2d --shot take --frames 1,12,24 --json` with valid times. Scrub with `preview PATH.asd2d --shot take --interactive`. Compare first, last and contact frames at 100 percent.
6. Deliver via `render PATH.asd2d --shot take --opencut --progress --json`. Read progress on stderr and the result on stdout. Match events by shot and frame. Use the returned `dir` and `manifest` for this take. Add `--plate PATH/manifest.json` for an ASD3D sequence with matching timing and dimensions. For alpha keep PNGs or use `--movie prores`. Check the sequence with `verify PATH/manifest.json`. Use `edit.sequence.ts` in OpenCut 3 or `edit.video.ts` in OpenCut 2. Frame zero corresponds to the first exported frame. Sparse selections become consecutive clips.
7. Run `prune PATH.asd2d` for a dry run. Apply only when idle. Keep deliveries, source and project manifests. Use `pack PATH.asd2d --out COPY.asd2d` for handoff.

Copy reusable resources with `import PATH.asd2d --source LIBRARY.asd2d --ref character:pilot`. Run `review PATH.asd2d --shot take --json` to compare forward and reverse sampling. Exit 2 lists differing frames.
