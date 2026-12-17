# Testing

Use the Node version in `.nvmrc`, the pnpm version in `package.json`, and a frozen lockfile. Run `pnpm test` from the checkout. Do not run competing builds or packs in one checkout: both write `dist/`.

- Wait for readiness, completion or an observable state. To exercise overlap, hold both operations at a barrier before releasing them. Drive playback with an injected clock, including delayed and stale callbacks; never sleep to make a test pass.
- Give each fixture its own resources. Await child exit and outstanding writes before cleanup, even after failure. Restore hooks in `finally`. Set finite hang guards with phase and command diagnostics; do not turn runtime observations into correctness budgets.
- Keep functional files discoverable at `tests/*.ts` or `docs/m2/*.test.mjs`. Test at `TEST_CONCURRENCY=1` and `2` (default). The network-dependent skill installation check is separate: run `sh tests/skill-install.sh "$external_scratch_parent"` with an existing external scratch directory. Keep numerical, structural and operation-count assertions intact; run timing and heap studies separately.
- On timeout, isolate the case, inspect setup, readiness and contention, then reproduce delayed completion explicitly. Investigate independent failures separately. Do not retry, skip or raise the deadline to obtain a pass.

See [developer workflow](docs/agents.md) for output ownership and [verification](docs/verification.md) for whole-suite checks.
