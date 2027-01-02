# Working in this workspace

Use the Node version in `.nvmrc` and pnpm pinned in `package.json`. Run commands from the root unless indicated. Install with `pnpm install --frozen-lockfile`. Use `pnpm dlx` for one-off JS tools.

## Development

- Use strict TypeScript and ESM. Match nearby formatting and keep code and published TypeScript examples free of comments. Prefer existing helpers and justify new dependencies.
- Keep ASDTOON portable and free of runtime dependencies. Keep host I/O in `asdtoon/node` and production tooling in ASD2D. Preserve deterministic seeking and public package boundaries.
- Run `pnpm build` before `pnpm asd2d skills` or running examples. Only execute trusted projects. Keep outputs outside projects. Preserve approved media, fixtures, licenses and the inputs needed to reproduce them.
- Build and pack share `dist/`. Run them sequentially. Packing generates package READMEs and removes them afterward. Never maintain those copies by hand.

## Documentation

Update the canonical source in place. Use [README](README.md) for installation, quick start and usage, this file for agent rules and commands, [PRODUCT](docs/PRODUCT.md) for requirements, [ARCHITECTURE](docs/ARCHITECTURE.md) for implementation and boundaries, [DESIGNS](docs/DESIGNS.md) for concrete design specifications and [adrs](docs/adrs) for significant decisions with rationale and consequences.

Avoid task reports, plans, placeholders and duplicate guides. Preserve tool inputs such as skill descriptors, example agent files and the registered study protocol. Repair links and consumers when moving content. The studio extracts sections by heading and the SDK type-checks TypeScript fences in DESIGNS. Verify both after documentation edits.

## Verification

- Run `pnpm test` before committing. Every push, PR and release must run unit and integration coverage for both packages. Keep it fast, deterministic and self-contained after installation. Use temporary fixtures, fake clocks and test doubles at external boundaries. No network (including loopback), external applications, services, GPUs or special hardware. CPU raster tests use pinned libraries with system fonts disabled.
- SDK tests use `tests/*.ts`, `tests/*.test.mjs`, `docs/m2/*.test.mjs` and `tests/integration/*.ts` for raster checks. Studio tests use `tests/*.test.mjs`. Keep real CLI, server, install and platform checks under `tests/e2e/` or in acceptance scripts. Never hide failures with retries, skips or weaker assertions.
- Focus with `pnpm --filter asdtoon test tests/sdk.ts --test-name-pattern="world pins"`, `pnpm test:integration` or `pnpm --filter asd2d test`. After building, use `pnpm --filter asdtoon test --dist && pnpm test:integration --dist` for SDK exports. Set `TEST_CONCURRENCY=1` for serial SDK runs.
- Run `node packages/asdtoon/scripts/check-test-boundaries.mjs` for SDK imports and timers. `pnpm check:comments` includes Git, Ruby and Python checks.
- Run `pnpm test:e2e /tmp` or dispatch **Acceptance** for relevant changes. It needs external writable scratch space, POSIX tools, loopback and registry access or cached packages. For package checks alone use `pnpm pack:all && pnpm test:archives output/archives`. For visual changes inspect the [reference studies](docs/DESIGNS.md#visual-checks).
- Run `pnpm build && pnpm test:performance` or dispatch **Performance** for performance-sensitive changes. Compare like machines and inputs. Keep benchmarks and E2E out of routine and release CI. Only add a separate daily E2E workflow with demonstrated recurring value.

## Release

For macOS packaging changes, run `pnpm pack:all` on Apple silicon, then `sh scripts/pack-homebrew.sh output/archives VERSION` and `sh scripts/check-homebrew.sh output/archives/asd2d-VERSION-macos-arm64.tar.gz` using the checkout version.

Dispatch **Release** on main with one new version for both packages. It versions the release checkout, packs once, tests, builds the macOS bundle, publishes ASDTOON through npm trusted publishing and attaches ASD2D and checksums to the GitHub release. Dispatch **Promote asd2d** in `dante-teo/homebrew-tap` with the same version and verify with `brew test dante-teo/tap/asd2d`.
