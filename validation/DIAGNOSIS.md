# Phase A — Diagnosis of v1 Validation Results

This document diagnoses the v1 validation run (`validation/results_v1.json`, preserved before any fixes) on the NASA PCoE Li-ion Battery Aging Dataset (`B0005`, `B0006`, `B0007`, `B0018`; 636 discharge cycles; Leave-One-Battery-Out cross-validation with Ridge regression, constant uncertainty `±4.60` pts).

## 1. Definitions

- **Lifecycle Levels**: `0 = RECYCLE` (SoH < 60% or `maxTempC >= 48 °C`), `1 = SECOND_LIFE / REPAIR` (60% ≤ SoH < 80%), `2 = CONTINUE_EV` (SoH ≥ 80%).
- **Unsafe error**: A committed recommendation where `recommended_level > true_level` (e.g., `RECYCLE` routed to `SECOND_LIFE`, or `SECOND_LIFE` routed to `CONTINUE_EV`).
- **Wasteful error**: A committed recommendation where `recommended_level < true_level` (safe, but loses economic/useful life value).
- **Severity-weighted unsafe score**: $\sum (\text{recommended\_level} - \text{true\_level})$ over all unsafe cases.
- **Band floor deficit**: For each unsafe case, `60 - true_soh` (when true level is 0) or `80 - true_soh` (when true level is 1).

## 2. Summary Metrics (v1)

| Metric | Value |
|---|---|
| Total discharge cycles | `636` (4 batteries) |
| Held-out SoH RMSE (constant `sigma`) | `4.60` pts |
| Unsafe cases | `13` (`2.04%` of all cycles) |
| Severity-weighted unsafe score | `13` (all 1-level jumps) |
| Mean SoH pts below band floor (unsafe cases) | `1.85` pts |
| Wasteful cases | `11` (`1.73%` of all cycles) |
| `TEST_REQUIRED` deferrals | `293` (`46.07%` of all cycles) |

## 3. Complete List of Unsafe Cases (v1)

All `13` unsafe cases occurred on held-out battery **`B0006`**:

| Battery | Cycle | True SoH (%) | Est. SoH (%) | Error (pts) | True Route | Recommended Route | Below Floor (pts) |
|---|---|---|---|---|---|---|---|
| `B0006` | 61 | 79.05 | 84.19 | +5.15 | `SECOND_LIFE` | `CONTINUE_EV` | 0.95 |
| `B0006` | 157 | 59.50 | 65.81 | +6.31 | `RECYCLE` | `SECOND_LIFE` | 0.50 |
| `B0006` | 158 | 59.23 | 65.70 | +6.47 | `RECYCLE` | `SECOND_LIFE` | 0.77 |
| `B0006` | 159 | 59.00 | 65.42 | +6.42 | `RECYCLE` | `SECOND_LIFE` | 1.00 |
| `B0006` | 160 | 58.50 | 65.46 | +6.96 | `RECYCLE` | `SECOND_LIFE` | 1.50 |
| `B0006` | 161 | 58.23 | 65.31 | +7.08 | `RECYCLE` | `SECOND_LIFE` | 1.77 |
| `B0006` | 162 | 57.96 | 65.19 | +7.23 | `RECYCLE` | `SECOND_LIFE` | 2.04 |
| `B0006` | 163 | 57.71 | 64.94 | +7.23 | `RECYCLE` | `SECOND_LIFE` | 2.29 |
| `B0006` | 164 | 56.69 | 64.72 | +8.03 | `RECYCLE` | `SECOND_LIFE` | 3.31 |
| `B0006` | 165 | 57.21 | 64.86 | +7.65 | `RECYCLE` | `SECOND_LIFE` | 2.79 |
| `B0006` | 166 | 56.93 | 64.41 | +7.47 | `RECYCLE` | `SECOND_LIFE` | 3.07 |
| `B0006` | 167 | 57.73 | 64.70 | +6.97 | `RECYCLE` | `SECOND_LIFE` | 2.27 |
| `B0006` | 168 | 58.25 | 64.68 | +6.42 | `RECYCLE` | `SECOND_LIFE` | 1.75 |

## 4. Confusion Matrices (v1)

### Overall (n = 636)

| True \ Predicted | `CONTINUE_EV` | `SECOND_LIFE` | `TEST_REQUIRED` | Total |
|---|---|---|---|---|
| `CONTINUE_EV` | 267 | 11 | 81 | 359 |
| `SECOND_LIFE` | 1 | 52 | 212 | 265 |
| `RECYCLE` | 0 | 12 | 0 | 12 |
| **Total** | **268** | **75** | **293** | **636** |

### Per-Battery Breakdown

- **`B0005` (n = 168)**: `CONTINUE_EV` → 70 EV, 2 2nd-life (wasteful), 30 test; `SECOND_LIFE` → 17 2nd-life, 49 test. (0 unsafe)
- **`B0006` (n = 168)**: `CONTINUE_EV` → 60 EV; `SECOND_LIFE` → 1 EV (**unsafe**), 14 2nd-life, 81 test; `RECYCLE` → 12 2nd-life (**unsafe**).
- **`B0007` (n = 168)**: `CONTINUE_EV` → 79 EV, 9 2nd-life (wasteful), 35 test; `SECOND_LIFE` → 7 2nd-life, 38 test. (0 unsafe)
- **`B0018` (n = 132)**: `CONTINUE_EV` → 58 EV, 16 test; `SECOND_LIFE` → 14 2nd-life, 44 test. (0 unsafe)

## 5. Data-Driven Root Causes

1. **Late-life extrapolation bias on `B0006`**:
   Residual statistics by true SoH band (`residual = pred_soh - true_soh`):

   | True SoH Band | Count | Mean Error (pts) | Std Dev (pts) | MAE (pts) |
   |---|---|---|---|---|
   | `< 60%` | 12 | `+7.02` | `0.54` | `7.02` |
   | `60–70%` | 58 | `+3.59` | `2.57` | `4.33` |
   | `70–80%` | 207 | `-2.59` | `3.68` | `4.35` |
   | `≥ 80%` | 359 | `-2.59` | `3.80` | `4.36` |

   When `B0006` (the only cell reaching `< 69%` SoH, down to `56.69%`) is held out, the training cells (`B0005`, `B0007`, `B0018`) only span `69.35%–100%`. The linear Ridge model extrapolates optimistically below `70%`, over-predicting `B0006` by `+7.02` pts in the `< 60%` region.

2. **Why the v1 symmetric certainty gate failed on cycles 157–168**:
   Predicted SoH was `64.4%–65.8%`, i.e., `4.4–5.8` pts above the `60%` threshold. With constant `sigma = 4.60`, `Φ(4.5 / 4.60) = 83.6% ≥ 80%`, so the symmetric gate committed to `SECOND_LIFE` instead of deferring or choosing `RECYCLE`. Meanwhile, `212 / 265` (`80%`) of true `SECOND_LIFE` cycles were deferred to `TEST_REQUIRED` because `60–80%` is only `20` pts wide and `±4.6` pts around `70%` triggered unnecessary uncertainty near the internal `70%` boundary.

3. **Poorly calibrated constant interval (`±4.60` pts)**:
   Empirical coverage of the constant `±4.60` (`1.0 × RMSE`, nominal `68.3%`) interval is `60.7%` overall, with wide per-battery miscalibration: `B0006 = 40.5%`, `B0007 = 42.9%`, `B0005 = 72.0%`, `B0018 = 94.7%`. Nominal `80%` (`±5.90`) achieves `86.9%` overall (`73.8%` on `B0007`), and nominal `90%` (`±7.57`) achieves `98.1%`.
