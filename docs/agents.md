# Agent workflow

1. Import only `asdtoon` and, for files, `asdtoon/node`. Run `pnpm build` before repo examples. Use [studies](../examples/studies.ts) for isolated patterns and [short](../examples/short.ts) for staging.
2. Set viewBox and fps first. Use the same fps when creating actors. Set hip positions with duration zero. Inspect parts, sockets and joints before writing targets.
3. Block the scene at the key story beats. Test silhouettes, eye lines and reading time. Sample `scene.evaluate(frames(n)).actors[i].points` to measure hand distances and verify contact independent of artwork.
4. Add expressions, blinks and secondary actions on separate channels. Avoid simultaneous ownership of a joint by IK and a manual pose. Use a release. Register look and reach events in time order.
5. Keep callbacks deterministic. Test identical SVG strings when seeking A → B → A. Inspect around cuts, extreme bends and the final pose. Track world points frame by frame for sudden motion. Compare the rendered frames too, since a valid matrix cannot prove an illustration reads well.
6. Run `pnpm test`, `pnpm preview` and `pnpm demo` after changes. Review the encoded video and sheet. Record any blocked authoring task with the smallest public-API example, fps, frame and desired composition.
