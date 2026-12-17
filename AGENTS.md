# Testing

Use the Node version in `.nvmrc`, the pnpm version in `package.json`, and a frozen lockfile. Start with a focused file or case (`pnpm test tests/sdk.ts --test-name-pattern="world pins"`), then run `pnpm test` from the checkout. This tests source without building. Use `pnpm build` separately for strict checks. Do not run competing builds or packs in one checkout: both write `dist/`.

- Wait for readiness, completion or an observable state. To exercise overlap, hold both operations at a barrier before releasing them. Drive playback with an injected clock, including delayed and stale callbacks; never sleep to make a test pass.
- Give each fixture its own resources. Await child exit and outstanding writes before cleanup, even after failure. Restore hooks in `finally`. Set finite hang guards with phase and command diagnostics; do not turn runtime observations into correctness budgets.
- Put fast deterministic tests in `tests/*.ts` or `docs/m2/*.test.mjs`. Use fresh factories under `tests/fixtures/`. Prefer representative boundaries to repeating happy paths; mock external edges, not internal interactions. Keep numerical, structural and operation-count assertions intact. Test at `TEST_CONCURRENCY=1` and `2` (default).
- Daily checks: `pnpm test:integration` (`tests/integration/*.ts`, real pixels or OS-specific checks), `pnpm test:e2e "$external_scratch_parent"` (external installation, packaging and artifacts). Weekly: `pnpm build && pnpm test:performance`. Run these locally only when directly relevant, requested or investigating a failure.
- On timeout, isolate the case, inspect setup, readiness and contention, then reproduce delayed completion explicitly. Investigate independent failures separately. Do not retry, skip or raise the deadline to obtain a pass.

See [developer workflow](docs/agents.md) for output ownership and [verification](docs/verification.md) for whole-suite checks.
