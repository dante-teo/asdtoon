# Evaluate animation by frame and isolate the host

Accepted. This records the existing runtime contract.

## Context

An editor seeks backward and skips display frames. A renderer can request a subset of frames concurrently. An embedded player may have its own clock or no filesystem. Advancing one mutable simulation for each displayed frame would make all three consumers depend on playback history.

## Decision

Resolve scheduled tracks and constraints at a supplied time. Use explicit inputs and seeds. Precompute history-dependent motion such as spring tracks or derive it from the authored signal. Map shot labels to local time once in the studio. Sample events alongside the image, even on a raster cache hit.

Keep the core, debug and contour entry points portable. Expose filesystem operations through `asdtoon/node`. Let the studio own project loading, rendering, encoding and preview clocks.

## Consequences

A single pose can drive inspection, host playback and SVG export. Reverse review can catch accidental mutable state. Hosts must resample after input changes and handle event delivery themselves. A PNG hash cannot establish event order or continuity between samples. The [playback example](../DESIGNS.md#evaluated-playback-on-a-layered-lantern) shows the host obligations.
