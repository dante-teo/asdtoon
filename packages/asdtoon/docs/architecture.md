# Architecture

Consumers can share a rig and give each instance its own artwork and schedule. Sampling a frame in isolation makes the same authored motion available to playback, SVG export and inspection. Host clocks and file output live outside the evaluator. [Layered playback example](m5/README.md) · [Public consumer](../examples/consumer.ts)

Art stays in the coordinate system of the illustration. Rigid pieces inherit a bone transform. Weighted scene-space vertices already include that transform. Drawing them on a transformed part would move them twice. [Geometry example](../examples/geometry.ts)

Foreground order follows the artist’s intended overlap. Joining branch roots to the torso preserves the outline of a forearm crossing the body. [Occlusion example](../examples/occlusion.ts)
