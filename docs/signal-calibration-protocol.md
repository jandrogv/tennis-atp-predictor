# Testing new pre-match signals and calibration

**Research plan.** The [historical scores](evaluation.md) include outcome leakage. They cannot serve as the reference for a new comparison. No result or model promotion is implied by this plan.

## Population and timing

Use the [strict pre-match contract](validacion-temporal-estricta.md). Document the verified starting state, warm-up, feature and statistics versions, and a source for every UTC day. A tournament start date cannot stand in for a match date. Keep the final test partition outside the research workspace.

1. Freeze a manifest of match IDs, player orientation, targets and their availability, eligibility reasons, snapshots and split boundaries before trying variants. Exclude walkovers and pending matches. Report retirements separately and rerun the comparison without them. Never invent point denominators for partial statistics.
2. Keep whole UTC days together. Use the existing chronological selection and final split. Purge any result that became available on or after the final boundary from selection. Hold the final features, labels and fingerprint under separate control. Do not query their distributions while tuning.
3. For each expanding origin, train on earlier matches with results available **strictly before** that origin. Refit preprocessing within the window. Score the next contiguous block once. Update player state only from results available before each match day. Everyone playing on the same UTC day reads the same start-of-day history. Keep fitted parameters frozen through the block.
4. Use the same inner expanding splits, random seeds, model family and compute allowance for comparable variants. Purge unavailable labels at every boundary, including the calibration split. Fail a fold with a single target class. Never reshuffle to recover it. Log the IDs removed, support, wall time and peak memory.
5. Score a pre-match Elo reference and a fixed strict feature baseline. For each trial, compare a single change against the frozen baseline. Include the baseline with the same missing-input policy as a control. Evaluate combinations only after individual ablations.

## Hypotheses to register before observing scores

The parameter sets below are proposed starting points. Freeze the actual sets and slice definitions before an authorized run.

| Trial | Comparison | Evidence and failure check |
|---|---|---|
| Era and decay | All eligible history with uniform weights versus trailing five seasons or exponential half-life of one, two or four years | Compute age at each fit origin. Report effective sample size, era coverage and stability across season boundaries. |
| Rest | Add days since last completed match, capped at 30, and a missing-history indicator | Require a verified completion date. Report separately the cases with only a date of publication. These do not identify elapsed rest. |
| Travel | Add distance from the last verified venue and absolute time-zone change | Freeze coordinates and historical offsets before play. Missing venues and team events with multiple sites stay unknown. The distance is a proxy for travel. |
| Workload | Add prior match, set and minute totals over 7 and 28 days | Keep minutes coverage separate. Missing durations must not count as zero. Check late finishes and retirements. |
| Adjusted form | Replace unadjusted recent win rate with the mean of outcome minus pre-match Elo probability over the previous 5 or 10 completed matches | Reconstruct the opponent's rating before that earlier match. Check that changing a future result cannot change past features. |
| Serve and return | Separate service and return points won, with overall and surface-specific shrinkage | Require verified numerators and denominators under one statistics contract. Compare serve alone, return alone and both. |
| Limited history | Compare a pooled prior against smoothing based on 20 or 100 prior points and an explicit support count | Estimate priors in the training window. Measure coverage and error with zero history, little history and established records. |
| Search | Fixed parameters versus a small `GridSearchCV` grid, for instance two depths and two learning rates | Pass explicit purged inner folds and a declared score. Count all fits and record failures. Fit any transformer inside the search pipeline. |
| Ensemble | Compare a fixed equal-weight probability blend with weights chosen from 0, .25, .5, .75 and 1 | Fit weights on earlier out-of-fold predictions only. Require improvement over both components on the same rows. |
| Calibration | Uncalibrated versus a global sigmoid, then a group sigmoid by surface or rank band | Calibrate on a later interval inside training. Require both outcomes and a predeclared minimum per group. Fall back to the global fit and report the fraction using it. |

## Comparing forecasts

- **Coverage.** Report all eligible rows, predictions per candidate, pairwise overlap and the intersection across every candidate in the selection round. Use that single common set for the ranking. A missing forecast must remain visible. Evaluate the intended fallback on the full population separately.
- **Discrimination and reliability.** Use mean Brier score as the proposed primary loss, with log loss, ROC AUC, signed bias (mean probability minus outcome rate), ten equal-width reliability bins and expected calibration error as diagnostics. Report the counts at the extremes. An undefined metric is missing. Do not report a perfect score for an empty slice.
- **Drift.** Track changes between consecutive blocks in bias, coverage, outcome rate and error. Break out surface, tournament tier and the better pre-match ranking (1–10, 11–50, 51–100, 101+). Use an unknown group when ranks or other evidence are missing. Check both class counts and the number of independent days before interpreting a slice.
- **Uncertainty.** For a paired loss difference, resample entire UTC days with replacement using the same rows for both forecasts. Compute the pooled match-weighted difference each time. Record the seed, number of draws and 2.5th and 97.5th percentiles. Check sensitivity to larger blocks such as event-weeks and repeat-player dependence. These bands describe a difference in average loss. They cannot quantify confidence in a specific player's win probability.
- **Decision.** Predeclare the smallest useful gain, coverage floor, acceptable regressions by slice, compute budget and multiple-comparison policy. A negative candidate-minus-baseline loss favors the candidate. Treat an interval spanning zero as inconclusive. Reject apparent gains driven by missing predictions, chronology defects or a single period. Record unsuccessful trials too.

Only a separately authorized evaluation may assess a frozen selection on the sealed final population. Verify the manifest and fingerprint first. Any subsequent retuning requires a fresh future test period. A positive experiment alone cannot replace the serving model.
