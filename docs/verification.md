# Verification

From the checkout, use the Node release in `.nvmrc` and the pnpm release in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm test tests/sdk.ts --test-name-pattern="world pins"
pnpm test
pnpm build
```

The static comment checks use Python 3 and Ruby in addition to Node. Run `node scripts/check-comments.mjs` and `node --test scripts/comments-interpreters.test.mjs` to verify them.

`pnpm build` checks each TypeScript block in the READMEs and guides as a standalone consumer example against the built SDK. A snippet error names the Markdown file and line to edit. To reproduce a fast-suite boundary error for one test and its imports, run `node scripts/check-test-boundaries.mjs tests/sdk.ts`.

`pnpm test:integration` exercises raster and platform behavior. `pnpm test:e2e "$external_scratch_parent"` needs an existing writable directory outside the checkout, POSIX tools, Ruby, npm and registry access or cached lesson dependencies. For measurements run `pnpm build && pnpm test:performance`. Build and pack share the checkout’s `dist/` directory.

The [0.3.0 benchmarks and packed consumer exercise](https://github.com/dante-teo/asdtoon/blob/2630ed48cf8813dbe49b6ef7f292d4b1c183e0d5/docs/verification.md#historical-verification-of-030) record the workload, environment and observed results.
