# Coding agent workflow

Start here: [first character without a template](first-orb.md) — grouped artwork, a named anchor, blink/gaze, and replacing motion.

1. Install the tarball in a clean ESM directory. Compile [consumer.ts](../examples/consumer.ts) with strict NodeNext settings. Import only the root, node, debug and contours exports.
2. Start with an empty rig and declare sockets, chains and coordinate spaces. Keep a narrow inferred design type. Inspect actor.evaluate(t).points before adding artwork.
3. Use [geometric samples](../examples/geometry.ts) for deformation and [occlusion probes](../examples/occlusion.ts) for foreground tests. Check the frame before, during and after a transition, then sample in reverse order. Check pixels as well as matrices.
4. For unexpected motion compare actor.explain(key,t) at initial, base, constrained and final stages. For missing artwork check inspect(t).order and matrices, outfit coverage and the active view. Repeated callbacks must be pure.
5. Run pnpm test, pnpm regression and pnpm pack from the checkout. Reinstall each new archive in a fresh directory and check the installed version.
