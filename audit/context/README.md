# Instruction audit

**Select C for the tested animation revision.** Each of the nine submissions scored 12/12. The larger bundles showed no improvement on this task. The root instruction file was removed. The installed skill retains a 235-byte discovery manifest and lesson command. The artistic guidance and four lesson prose files were removed.

## Scorecard

| Condition | Probe scores / 8 | Blind visual scores / 4 | Median total / 12 | Median cumulative input tokens |
| --- | --- | --- | ---: | ---: |
| A · full | 8, 8, 8 | 4, 4, 4 | 12 | 93,878 |
| B · domain only | 8, 8, 8 | 4, 4, 4 | 12 | 63,713 |
| C · empty root, no skill or extra Markdown | 8, 8, 8 | 4, 4, 4 | 12 | 63,934 |

Three fresh GPT-6.1-Sol sessions per condition authored a two-courier shot with a retimed, interruptible reaction. The harness compiled each submission against the baseline SDK and rendered both takes. Eight independent probes checked compilation, staging, witness preservation, edit boundaries, the revised beat, shuffled seeks, fractional-frame agreement, and cue retiming. Each probe rejected its corresponding negative control. Nine fresh GPT-6.2-Sol judgments used the anonymous diff and two-row render, with the same task and visual rubric. Judges made zero tool calls. The [scorecard](scorecard.tsv), [negative controls](negative-controls.tsv) and [judging packets and read transcripts](evidence.zip) contain the individual results.

The registration was written and its SHA-256 printed before the workers started. Its digest is `8d6d09a4aeb46af2a0c3599c69e57dfc4d79f59c005f8c4de762afb0bef40e99`. The rule required a gain of two median points without a lower probe median. B tied C, then A tied C. There were no excluded runs, worker retries or recurring submission failures. [Registration](protocol.md)

## Exposure

Each worker started in an independent, clean, parentless Git repository. A matched the original tree at `2630ed48cf8813dbe49b6ef7f292d4b1c183e0d5`. All nine non-Markdown trees matched byte for byte, including the executable lessons and reference images. Code comments and paths in that shared material were available to every condition. Workers received the tracked path inventory. A received the root text automatically. A and B received the skill name and description automatically. Each worker chose which bodies to open.

- All three A workers opened the skill body and its runtime reference. No worker opened the root file separately. The other 44 Markdown bodies in A were neither injected nor opened, including all architecture, roadmap and assessment documents.
- All three B workers opened the shorter skill. C had no Markdown bodies. Every worker opened the executable courier rig.
- Successful read commands used only `cat` on files tracked in the assigned tree. Captured output confirms the full skill, the shorter skill and the runtime reference appeared in their respective runs. The judge received no branch, commit, condition, probe results or worker narrative. The archive preserves the supplied project prompts, command outputs, anonymous diffs, renders, judge inputs and verdicts. The service’s internal prompt is opaque. Two workers logged a host system-skill initialization error with host skill discovery disabled. One judge logged transport connection errors and completed in the same CLI invocation. All nine submissions and verdicts were captured.

A consumed more median cumulative input tokens. That count includes cached input and repeated tool turns. It measures total model input across the task. It cannot assign the difference to a particular file. The equal scores give no evidence that any text helped or hurt correctness. The task reached the rubric ceiling with the executable examples available. The experiment did not measure SDK maintenance, independent skill discovery, or the value of the examples themselves.

## Inventory and changes

The [file inventory](inventory.tsv) records the 167 baseline files at audit close, including every document, CI rule, skill asset and executable lesson. Each row gives byte counts before and after pruning, disposition, automatic injection, and worker-open counts for each arm. There were no repository Cursor rules. At audit close, 22 of the original 47 Markdown files remained, totaling 35,473 bytes versus 243,435 before pruning (85.4% smaller). Audit evidence is stored separately from published package and skill content.

The [claim ledger](claims.tsv.gz) indexes 2,645 clauses, examples, labels and inline explanations by baseline path and line span. R identifies restated implementation or interface, M identifies a mechanically checkable behavior or procedure, and J identifies a judgment or interpretation. The role column distinguishes archival measurements, navigation, and example fences. Mixed passages use clause numbers. Source or probe identifies where to examine the implementation or evidence. The last columns record verbatim survival and the original wording. Historical run measurements stay available at the baseline revision. Their original values are observations from that environment. No runtime budget was derived from them.

| Former prose | Executable authority |
| --- | --- |
| Core works without browser or Node globals and without runtime packages | [Portable TypeScript build](../../tsconfig.runtime.json) and [bundle test for each portable export](../../tests/package-boundaries.ts) |
| Public examples match the API | The build strictly checks all 15 published TypeScript fences against package declarations. [Documentation check](../../scripts/check-doc-examples.mjs) |
| Fast suite discovery, isolation and synchronization | [Shared discovery patterns](../../scripts/test-files.mjs), [fast import and timer checks](../../scripts/check-test-boundaries.mjs), [concurrent writes](../../tests/sdk.ts) and [stale playback callbacks](../../tests/m5-transport.ts) |
| Exercise both supported worker counts | [Regular CI at the default of two](../../.github/workflows/checks.yml) and [daily CI at one](../../.github/workflows/daily.yml) |
| Copy, compile, render and compare the skill lessons | [Executable lesson command](../../skills/asdtoon-animator/examples/package.json), [relocated installation check](../../scripts/check-animator-install.sh) and [retiming checks](../../scripts/check-animator-retiming.sh) |
| Pack once and keep artifact outputs separate | [Owned scratch directory and single-archive E2E](../../scripts/e2e.sh) and [packed consumer isolation](../../docs/check-packed-release.sh) |

The timer check covers the common Promise-resolver sleep idiom. The import check follows statically discoverable fast-suite runtime imports. Barriers and fixture cleanup are exercised by representative tests. Manual builds and packs can still race in a shared checkout. Choosing a meaningful boundary or diagnosing the cause of a timeout remains review judgment.

Public migration instructions and consumer guides remain available on demand. Historical assessment and milestone text remains retrievable from the baseline in Git. The registration preserved the skill’s install contract. The shipped manifest supplies discovery and execution metadata, so the shipped product differs from experimental C by that metadata. The audit did not establish a score for it in isolation.

## Checkout verification

The fast suite passed all 106 cases at one and two workers. All seven integration cases passed, as did the strict build, snippet checks, formatting and package E2E. The relocated installed lesson built against its own locked 0.3.2 dependency and matched all six reference sheets and both retiming checks. The E2E scratch parent was empty afterward. The experiment itself used the 0.3.3 checkout SDK. Rebuilding that SDK from the registered snapshot reproduced all nine judged packets. Hosted CI and the weekly performance benchmark were not run.

## Review a recorded run

Open the [evidence archive](evidence.zip) and choose a packet directory. For a blind review, read `judge.prompt` and compare the two rows in `sheet.png` using the cue times in the prompt. Record your four visual scores before opening `judge.json`. The eight automated results are in `scores.json`. To check exposure afterward, compare `worker.prompt` (supplied context) with `reads.jsonl` (file reads and returned text). The top-level `unblind.json` maps packet IDs to conditions.

To recover a retired guide from a source checkout, use its path from the inventory. For example, `git show 2630ed48cf8813dbe49b6ef7f292d4b1c183e0d5:docs/agents.md` prints the former contributor guide.

## Run a fresh study

From the repository root, use the checkout’s frozen pnpm installation and Python 3.12 or newer. Workers and judges use the Codex CLI and the registered OpenAI models. Preparing snapshots and building submitted modules are local steps.

```sh
study=$(mktemp -d "${TMPDIR:-/tmp}/asdtoon-study.XXXXXXXX")
results="$study/results"
python3 audit/context/study.py prepare "$study"
python3 audit/context/study.py workers "$study"
python3 audit/context/collect.py build "$study"
python3 audit/context/collect.py judge "$study"
python3 audit/context/tabulate.py "$study" "$study/packets" "$results"
```
