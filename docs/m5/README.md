# Evaluated playback on a layered lantern

The [lantern](lantern.svg) keeps its own gradient, clip paths and paint. [Host setup](host.ts) namespaces each copy. [Binding](binding.ts) converts the sampled world matrix to the carrier’s parent space. This preserves the artwork’s existing transform when a parent is already rotated or scaled.

Each copy has its own [transport](transport.ts). A host supplies a clock, display callback and optional motion preference. Use live evaluation for changing inputs and rebuild frozen samples when their inputs change. A full SVG render also supports changes in topology.

Run `pnpm test tests/m5-fixture.ts tests/playback.ts tests/m5-transport.ts` for the fixture, coordinate and lifecycle checks. These use a headless attribute tree. Browser appearance and native interpolation need separate visual evaluation.
