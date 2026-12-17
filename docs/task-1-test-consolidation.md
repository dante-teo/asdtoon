# Task 1 — SDK regression consolidation

**106 → 100 passing tests** on `d0ccb33` and this patch, respectively (`pnpm test`, including both TypeScript builds; no skips). The historical 42 is not the denominator. Six registrations removed, not six behaviors. Reaching 53 would take 47 further reductions. There is some duplicate setup, but the number of cases alone is poor evidence of over-testing.

## Behavioral inventory and disposition

| Tests | Before → after | Independent contracts and decisions |
|---|---:|---|
| author | 17 → 15 | Keep pixel-probed outlines, clothing isolation, expression/gaze, constraint release, mirrored IK, mount bases/sway, view order, dispatch, debug/sheet metadata and deformation. Move endpoint equality and 59-unit step to the existing M2 loop fixture. Drop the socket-overflow reproduction: M2 geometry already checks the finite hub, infinite tip **and** infinite marker translation. |
| refinement | 16 → 15 | Test partial-edit rejection on the existing validation actor: both prior x and override count survive NaN. Retain invalid literal reference checks, garment pixel/depth probes, face/view/part independence, affine/gravity history, indexed vs mixed timeline values, and wide-pose/explain evaluator call counts. |
| sdk | 12 → 11 | Exercise equal-link signed folding in the existing two-branch/limit test (±180°, half weight ±90°). Keep FK, pins, keyframes, sequence cursor, inclusive ends, waits, random seeks, scoped SVG/XML, dimensions and Node file output independent. |
| contours | 2 → 2 | Static winding/resampling/path validation and animated interrupted morphs catch different faults. Share the feature sample and shuffled-time list rather than merging unrelated tests. |
| m2-geometry | 3 → 2 | Reuse the broken hub as the watcher's gaze target; still assert unknown ownership and requested frame. Invalid samples fail immediately if output is called; normal samples must visit output. Keep the distinct mixed-fps render check. |
| m2-motion | 4 → 3 | Use the same jump for cut classification and mutable-pair snapshot ownership. Loop fixture independently checks coordinates at 0/59/60 and consumer findings across seek orders. Keep the missing-endpoint socket case. |
| handoff / interaction | 4 / 4 unchanged | Affine grip agreement, non-aliasing, takeover/release, singular rejection; contact phases, edited endpoint propagation, cold seeks and command output. |
| m4-celebrate / semantic-actions | 8 / 8 unchanged | Three designs each for delayed or interrupted intent; accents, local maps, pivots, sheets, predecessor sampling, phase/cutoff, entry guard and saved breath. |
| m5-fixture / m5-transport / playback | 3 / 12 / 1 unchanged | SVG references, invalid prefix/collision atomicity; clock/rate/wrap arithmetic, stale/reentrant requests, disposal in two states, rollback at two failure sites; headless host integration. |
| secondary / style | 8 / 4 unchanged | Two designs × two recipes, independent rest states per recipe, invalid configuration and subframe contact; shuffled phase, timing/defaults, snapshots and invalid intensity. |

Dynamic design, recipe, disposal and failure-mode registrations above count as executed tests. Later stages could share fixture setup across variants, but should keep variant-specific oracles and failure diagnostics.

## Reproduce and compare

Use Node 26.14.0, pnpm 11.28.13 and locked tsx 4.23.16. Run both revisions at the same absolute checkout path with identical settings (save the baseline artifacts before applying the test changes). tsx embeds paths in its generated scripts, so raw function offsets need not match between checkout paths. Use a fresh directory for each raw capture; do not mix baseline and candidate files.

```sh
pnpm test
pnpm exec tsx --test --test-concurrency=1 --test-isolation=none \
  --experimental-test-coverage --test-reporter=lcov \
  --test-coverage-include='**/dist/*.js' \
  --test-coverage-include='**/examples/**/*.{ts,js,mjs}' \
  --test-coverage-include='**/docs/**/*.{ts,js,mjs}' tests/*.ts > report.info
NODE_V8_COVERAGE="$PWD/raw" pnpm exec tsx --test tests/*.ts
```

LCOV hit/total below (lines, branches, functions); single values apply to both runs. The only summary discrepancy was the CLI-only `console.log(sheet())` at `examples/spatial-sheet.ts:28`. This file is both imported and executed in a child process: the unchanged CLI test requires stdout to equal the sheet. Node's merged line report missed that line in the second run. All other covered lines and per-line branch hit counts matched. Function names/branch ordinals in LCOV are not stable identities across processes.

| Implementation | Lines | Branches | Functions |
|---|---:|---:|---:|
| `dist/art.js` | 139/139 | 81/91 | 35/35 |
| `dist/character.js` | 304/308 | 176/189 | 40/41 |
| `dist/contours.js` | 90/90 | 41/44 | 15/15 |
| `dist/debug.js` | 32/32 | 11/13 | 8/10 |
| `dist/direction.js` | 172/193 | 44/51 | 29/31 |
| `dist/envelope.js` | 46/46 | 22/24 | 5/5 |
| `dist/face.js` | 44/44 | 31/34 | 6/6 |
| `dist/human.js` | 51/51 | 8/9 | 1/1 |
| `dist/index.js` | 11/11 | 1/1 | 0/0 |
| `dist/layers.js` | 114/114 | 63/75 | 6/6 |
| `dist/node.js` | 13/13 | 5/6 | 3/3 |
| `dist/rig.js` | 163/163 | 96/101 | 14/14 |
| `dist/scene.js` | 98/98 | 44/48 | 15/15 |
| `dist/shapes.js` | 27/27 | 16/18 | 12/12 |
| `dist/surfaces.js` | 123/123 | 43/56 | 6/6 |
| `dist/time.js` | 233/233 | 123/128 | 49/49 |
| `docs/m2/geometry.ts` | 87/87 | 16/18 | 1/1 |
| `docs/m2/motion.ts` | 111/111 | 22/25 | 5/5 |
| `docs/m5/binding.ts` | 97/97 | 40/47 | 12/12 |
| `docs/m5/host.ts` | 109/110 | 39/41 | 21/21 |
| `docs/m5/transport.ts` | 194/204 | 75/87 | 16/16 |
| `examples/celebrate.ts` | 166/166 | 23/24 | 17/17 |
| `examples/contours.ts` | 48/50 | 7/7 | 5/6 |
| `examples/geometry.ts` | 77/77 | 4/4 | 3/3 |
| `examples/handoff.ts` | 103/103 | 21/21 | 14/14 |
| `examples/intention-replay.ts` | 114/116 | 29/30 | 6/6 |
| `examples/occlusion.ts` | 29/85 | 2/2 | 1/2 |
| `examples/secondary.ts` | 116/116 | 35/35 | 10/10 |
| `examples/spatial-score.ts` | 102/102 | 23/23 | 11/11 |
| `examples/spatial-sheet.ts` | 28/28 → 27/28 | 3/3 | 2/2 |
| `examples/style.ts` | 68/68 | 15/16 | 8/8 |

As a location-level check independent of LCOV merge order, compare the raw V8 captures (including children). The following Python check found **no lost executed source spans in any function**, including the CLI. Nested block counts override enclosing counts within one sample; take the union across processes before comparing. Save the snippet as `compare.py` and run `python3 compare.py CHECKOUT_ROOT BASE_RAW CANDIDATE_RAW`, using the single absolute checkout path shared by both captures (implementation sources must be identical).

```python
import json,sys
from collections import defaultdict
from pathlib import Path
def spans(checkout,folder):
 root=Path(checkout).resolve().as_uri()+'/'
 out=defaultdict(set)
 for p in Path(folder).glob('*.json'):
  for s in json.loads(p.read_text())['result']:
   if not s['url'].startswith(root):continue
   u=s['url'].removeprefix(root).split('?')[0]
   if not u.startswith(('dist/','docs/','examples/')):continue
   for fn in s['functions']:
    rr=fn['ranges'];first=rr[0];key=(u,first['startOffset'],first['endOffset']); on=set()
    for r in rr:
     span=range(r['startOffset'],r['endOffset']);(on.update if r['count'] else on.difference_update)(span)
    if on:out[key]|=on
 if not out:sys.exit(f'No executed implementation coverage in {folder} for {root}')
 return out
root,base_raw,candidate_raw=sys.argv[1:]
a,b=spans(root,base_raw),spans(root,candidate_raw)
lost=[(k,len(v-b[k])) for k,v in a.items() if v-b[k]]
print(lost)
sys.exit(bool(lost))
```

Task 2 owns action and motion consolidation against this baseline. Task 3 owns playback and transport consolidation, the combined suite and final per-file coverage and count comparison.
