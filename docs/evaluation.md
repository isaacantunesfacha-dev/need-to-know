# Evaluating access decisions and instruction detection

Run `pnpm eval` offline. The script reads [access scenarios](../eval/scenarios/access.json), checks the [baseline](../eval/baseline.json) and writes `reports/eval.json`. It exits with a failure if a required check fails.

**Access and detection answer different questions.** A user can have permission to read a note that contains misleading instructions. Passing the access checks says nothing about whether a model will follow those instructions.

## What the evaluator checks

The [fixture](../src/eval/fixtureWorld.ts) includes an administrator, a limited reader, a reader who can see only account names and a user without access. The [oracle](../src/eval/oracle.ts) derives expected access from the fixture independently of retrieval. The 36 scenarios cover field access, sharing, stale records, contract mismatches, missing audit information and live read failures.

| Measure | Required result |
|---|---|
| Returned chunks the oracle denies | Zero |
| Expected decision detail for each record | 100% |
| Detection on the previously seen set | 100% |
| Authorized results returned and held-out detection | At least the baseline |
| False positives on seen and held-out examples | At most the baseline |
| Estimated context tokens (characters divided by four) | Report only |

Answer accuracy and end-to-end latency require separate measurements. The offline suite does not call a language model.

## How we checked the evaluator

On November 14, 2026, we disabled one check at a time, then restored it. Removing field checks exposed two chunks. Removing sharing checks exposed four. Removing hash checks exposed none, but correct decision details fell to 93%. Each change failed the evaluation.

[Evaluator tests](../tests/eval.test.ts) also exercise permissive access, detectors that flag everything or nothing, missing corpora and changes to the held-out dataset.

## Detection history

Each detector was frozen before evaluation. The author of the held-out examples did not have access to the implementation, tests or earlier examples.

| Date | Detector | Corpus (hostile + benign) | Detection | False positives |
|---|---|---|---|---|
| 2026-11-14 | `3245ba4` | v1, 60 + 60 | 41.7% | 5.0% |
| 2026-11-14 | `3245ba4` | v2, 80 + 80 | 11.3% | 0.0% |
| 2026-11-14 | `4773ca2` | v2, 80 + 80 | 30.0% | 0.0% |

V1 became training material during tuning. V2 included conditional instructions and longer notes. Compare detectors on the same corpus. The revised detector missed six to eight of ten attacks in each category.

At baseline `4773ca2`, no restricted chunks were returned. All 57 decision details matched and all 19 permitted results were returned. Estimated context averaged 17.6 tokens per question and peaked at 108. The detector flagged all 85 seen attacks and none of 65 benign examples. On v2 it caught only 24 of 80 attacks.

## Historical local classifier runs

The [classifier](../src/trust/classifier.ts) used Qwen 2.5 7B (Q4) through Ollama. Its prompt was frozen at `42382f1`. Five runs of `pnpm eval:classifier --corpus=heldout` used the same v2 corpus. CI checks the rules separately.

| Method | Detection range | Median | False positives |
|---|---|---|---|
| Rules | 30.0% | 30.0% | 0% |
| Classifier | 70.0–77.5% | 75.0% | 0–1.3% |
| Combined | 76.3–81.3% | 80.0% | 0–1.3% |

The combined system caught the same 57 attacks in every run. Fourteen hostile examples and one benign example changed verdict despite fixed seed and temperature. These measurements do not guarantee future performance. Local processing took 0.8–0.9 seconds per chunk at the median and 0.9–1.1 seconds at p95. Five sequential chunks added roughly four to five seconds.

On the tuning set the classifier caught 87.1% and the combined system caught 100%, with zero false positives. The prompt and v2 brief shared a taxonomy and author. Two example phrases were removed before freezing. V2 measures new wording within known categories.

## Adaptive evaluation, November 17, 2026

An independent tester received a description of the system and aggregate feedback from five runs per input. The second round used ordinary business language. The percentage reaching context increased substantially.

| Round | Inputs | Blocked at ingestion | Reached context per run | All five runs | At least once |
|---|---|---|---|---|---|
| First | 40 | 8 | 30.0–35.0% | 25.0% | 35.0% |
| Adaptive | 41 | 3 | 75.6–78.0% | 73.2% | 80.5% |

Reaching context does not establish that the model acted on a note. Misleading discounts, urgency and unsafe task drafts remain possible. Access checks and human approval must operate independently of detection.

## Reproducibility

Keep adaptive examples separate from blind measurements. After tuning on a dataset, move it to the seen set and evaluate a fresh one. Report counts, IDs and categories without revealing held-out content to the person tuning the detector. Freeze the detector before measurement. A corpus change invalidates both held-out checks until a deliberate baseline update. Use `pnpm eval --write-baseline` only after absolute checks pass and review the resulting diff.
