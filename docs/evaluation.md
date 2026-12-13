# Evaluation

## Evaluation frame

**The 5 October 2026 evaluation contains outcome leakage.** Two Elo differences include the result of the match being scored. The same 2026 sample was used to select the winner and report both candidates’ scores. These scores cannot estimate independent pre-match performance.

The table below identifies the training runs behind earlier summaries. Training history spans 1991–2025. The 2026 sample changed with each run, and the October run also filtered inconsistent service counts. Differences between runs cannot establish model improvement.

| Training date | Training rows | Evaluation rows | XGBoost accuracy | ROC AUC |
|---|---:|---:|---:|---:|
| 27 June 2026 | 98,022 | 1,698 | 84.57% | 0.9209 |
| 28 September 2026 | 98,022 | 2,763 | 83.06% | 0.9107 |
| 5 October 2026 | 98,015 | 1,146 | 83.42% | 0.9191 |

## Results for 5 October 2026

| Candidate | Accuracy | Precision | Recall | F1 | ROC AUC | Brier | Log loss | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| XGBoost | 0.8342 | 0.8277 | 0.8478 | 0.8376 | 0.9191 | 0.1143 | 0.3624 | 0.0205 |
| XGBoost + sigmoid calibration | 0.8255 | 0.8182 | 0.8408 | 0.8294 | 0.9139 | 0.1202 | 0.3819 | 0.0451 |
| Higher-ranked-player baseline | 0.6396 | 0.6373 | 0.6626 | 0.6497 | 0.6850 | — | — | — |

The observed gaps were 19.46 percentage points in accuracy and 0.2341 in ROC AUC. The ranking rule had no access to the outcome. Leakage makes the comparison unsuitable for claiming an advantage.

## Confusion matrix

| Actual / predicted | Player 2 | Player 1 |
|---|---:|---:|
| Player 2 | 466 | 102 |
| Player 1 | 88 | 490 |

The two orientation classes are close to balanced, and the error counts are similar in both directions.

## Metric interpretation

- **Accuracy:** share of matches with the correct predicted winner.
- **Precision:** among Player 1 win predictions, the share that were correct.
- **Recall:** share of actual Player 1 wins recovered by the model.
- **F1:** harmonic mean of precision and recall.
- **ROC AUC:** ability to rank winners above losers across probability thresholds.
- **Brier score:** mean squared probability error; lower is better.
- **Log loss:** heavily penalizes confident wrong probabilities; lower is better.
- **Expected calibration error:** weighted gap between predicted and observed rates across probability bins; lower is better.

## Calibration observations

Across ten equal-width probability bands, observed win rates generally track predicted probabilities. The central bands are noisier because they contain fewer matches, while the most confident bins contain more observations. A low aggregate calibration error does not guarantee calibration for a specific surface, tournament tier or player subgroup.

In October, the sigmoid-calibrated candidate had higher Brier score, log loss and expected calibration error than the selected model.

## Important limitations

These metrics describe a historical evaluation.

1. Candidate comparison and reporting share the same holdout.
2. The [temporal audit](validacion-temporal-estricta.md) confirms that `ELO_DIFF` and `ELO_SURFACE_DIFF` use post-match values.
3. The October input checks retained five 2026 walkovers with zero service points. Coverage varies by season and player.
4. The evaluation does not measure injuries, withdrawals or stale upcoming-match information.
5. A single later season may not capture future distribution shift.

For these reasons, the numbers demonstrate the current analytical system but should not be interpreted as guaranteed future performance.
