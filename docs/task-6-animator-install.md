# Animator skill release check

From the checkout root, use Node 26.14.0, pnpm 11.28.13 (also check `pnpm --version` outside the checkout), Corepack (for the pinned repeat), and Ruby with YAML/Psych for the skill validator. Set `scratch` to an existing empty disposable directory outside the checkout:

```sh
pnpm install --frozen-lockfile
sh scripts/test-animator-install-path.sh
pnpm test
pnpm regression
pnpm view asdtoon dist-tags.latest
sh scripts/check-animator-install.sh "$scratch"
```

Checkout: 106 tests passed; regression and pack succeeded. Public package: registry latest and the separate consumer's locked dependency were both 0.3.2. No SDK workaround required. The checker ran these commands from an empty project (`root` is the absolute checkout path):

```sh
pnpm dlx skills@1.11.0 add "$root" --list --project --no-telemetry
pnpm dlx skills@1.11.0 install "$root" --skill asdtoon-animator --project --agent codex --copy --yes --no-telemetry
```

In the original successful run, pnpm reported six packages reused and zero downloaded. Its store was warm; the metadata-cache history was not recorded. This is not evidence of a successful cold install. Discovery and project-only installation succeeded. `.agents/skills/asdtoon-animator` contained no links and matched the source recursively. A separate copy passed YAML, name, description, required-file and local-link validation, frozen installation, consumer-local SDK resolution and strict compilation. All three lessons and the rig probe ran; six regenerated sheets matched the shipped bytes. The CLI project and consumer were separate directories under `$scratch`, outside the checkout. To repeat, substitute a new empty disposable directory. The checkout supplied only the verification harness, not the consumer's runtime or compiler (TypeScript 5.9.3).

**Fresh-cache repeat, 2026-12-17 UTC:** Checkout install, tests, regression and pack passed. Skills CLI discovery/install, recursive comparison and relocated Ruby validation passed again. Corepack selected pnpm 12.29.0 outside the checkout; the frozen install rejected 0.3.2 under its minimum release age policy. To isolate the reported version, from the relocated examples directory we also ran:

```sh
XDG_CACHE_HOME="$scratch/cache11" corepack pnpm@11.28.13 install --store-dir "$scratch/store11" --frozen-lockfile
```

With a new cache and store (zero reused), pnpm 11.28.13 reported `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`. Thus the cold run did **not** reach resolution verification, compilation, rendering or retiming.

**Approved isolated repeat, 2026-12-17 UTC:** With a new empty external directory, we ran `ASDTOON_VERIFY_032=1 sh scripts/check-animator-install.sh "$scratch"`. Before the frozen install, the harness appended `minimumReleaseAgeExclude: ['asdtoon@0.3.2']` to the relocated examples’ `pnpm-workspace.yaml`, retaining `packages: []`. It then ran the pinned Corepack command above with a fresh cache and store. Only this registry install used the exception; shipped and global policy did not change. The default-policy failure is accepted, not superseded by a default-policy pass. No post-window repeat is required.

Discovery, project copy, validation, frozen install, local resolution of 0.3.2, strict compilation, all six sheet comparisons and both retiming comparisons passed. The sampled results below were reproduced in this run. Checkout tests (106), regression and pack also passed again. The path regression rejected the root, an empty descendant and a symlink to that descendant before creating a project.

Separately, to test the checkout archive rather than the published dependency, we ran from the checkout root:

```sh
mkdir "$scratch/archive"
pnpm pack --pack-destination "$scratch/archive"
cp examples/consumer.ts "$scratch/archive/"
cd "$scratch/archive"
printf '%s\n' '{"private":true,"type":"module"}' > package.json
pnpm add ./asdtoon-0.3.2.tgz
pnpm add -D typescript@5.9.3 @types/node@22.19.3
pnpm list asdtoon
pnpm exec tsc --strict --module NodeNext --target ES2022 consumer.ts
node consumer.js
```

The archive installed as 0.3.2; all 15 public authoring tasks passed. This archive check does not establish that a fresh install from the registry succeeds.

- [Rig](../skills/asdtoon-animator/assets/rig-sheet.png): finite geometry, ordered/reversed/shuffled seeks, fractional 30/60 fps samples and face/hand pixel tests passed.
- [Frustration comparison](../skills/asdtoon-animator/assets/frustration-compare.png): second outburst delayed 360 ms; the additional hesitation edit made it 410 ms. Earlier state and pixels matched; the baseline sheet was unchanged.
- [Roll](../skills/asdtoon-animator/assets/roll-sheet.png): maximum broom/pan grip error 0/0 scene pixels (tolerance 1e−6). Inversion probes distinguished coat coverage at the far fist from visible bristles and pan blade.
- [Delivery](../skills/asdtoon-animator/assets/delivery-sheet.png): point/release moved from 2.50/4.50 s to 3.25/5.25 s and then 3.50/5.50 s after editing the longer take. The original sheet still matched.

These are sampled geometry, timing and raster checks, not subjective review, playback or listening. The cues have no audio. No generated videos, caches, archives or temporary projects are included in review changes. Public `pnpm dlx skills install dante-teo/asdtoon --skill asdtoon-animator` remains pending merge.

Review changes: `scripts/check-animator-install.sh`, `scripts/test-animator-install-path.sh`, this report and the invocation in `skills/asdtoon-animator/references/runtime.md`.
