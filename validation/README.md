# CircularAI India — Public Dataset Validation Pipeline

This directory contains the reproducible Python validation pipeline for the CircularAI India battery health estimator and asymmetric-risk decision engine.

## Datasets

1. **NASA PCoE Li-ion Battery Aging Dataset** (Evaluated)
   - B. Saha and K. Goebel (2007). *"Battery Data Set"*, NASA Prognostics Data Repository, NASA Ames Research Center, Moffett Field, CA.
   - Cells evaluated: `B0005`, `B0006`, `B0007`, `B0018` (`636` discharge cycles total).
   - SHA-256 hashes of each `.mat` file are recorded in `validation/results.json`.
2. **Oxford Battery Degradation Dataset 1** (Attempted — Not Included)
   - C. Birkl (2017), University of Oxford ORA (`uuid:03ba4b01-cfed-46d3-9b1a-7d4a7bdf6fac`).
   - Direct automated file fetch returned `HTTP 404` (ORA serves dynamic file UUIDs behind its landing page). Kept NASA-only results rather than blocking or fabricating.
3. **CALCE CS2 Battery Data** (Attempted — Not Included)
   - Center for Advanced Life Cycle Engineering (CALCE), University of Maryland.
   - Direct zip fetch (`calce.umd.edu/sites/default/files/CS2_33.zip`) returned `HTTP 404`. Kept NASA-only results.

## Nested Leave-One-Battery-Out (LOBO) Protocol (Zero Test Leakage)

- **Outer split**: 4-fold Leave-One-Battery-Out across `B0005`, `B0006`, `B0007`, `B0018`. No cycles from the held-out test battery ever enter training or tuning.
- **Inner LOBO tuning (inside the 3 training batteries only)**:
  1. Causal rolling-median smoothing window $W \in \{1, 3, 5, 7, 9\}$ (uses only past/current cycles, never future cycles) selected by minimum inner out-of-fold SoH MAE.
  2. Monotone non-increasing-SoH heteroscedastic $\sigma(\widehat{\text{SoH}}) = \text{clip}(\max(\text{RMSE}_{\text{inner}}, a + b \max(0, 80 - \widehat{\text{SoH}})), \text{RMSE}_{\text{inner}}, 15)$ fit on inner out-of-fold $|\text{residual}| \cdot \sqrt{\pi/2}$ with $b \ge 0$.
  3. Asymmetric cost ratio $C_{\text{UNSAFE}} \in \{3, 10, 30, 100\}$ (with $C_{\text{WASTE}} = 1, C_{\text{TEST}} = 0.5$) selected on inner out-of-fold predictions by minimizing unsafe rate, tie-breaking by lowest `TEST_REQUIRED` deferral rate.
- **Random seed**: `42` (for `GradientBoostingRegressor` and `GaussianProcessRegressor` in the estimator comparison).
- **Historical baseline**: `validation/results_v1.json` preserves the v1 constant-uncertainty symmetric-gate run for Before/After comparison.

## One-Command Reproduction

```bash
python3 -m venv validation/.venv && validation/.venv/bin/pip install -r validation/requirements.txt && validation/.venv/bin/python validation/run.py
```

## Limitations

- **Small sample size (4 cells)**: Only 4 laboratory 18650 cells are evaluated; per-battery spread is wide (only `B0006` degrades below 69% SoH).
- **Lab cells vs. Indian field packs**: Controlled room-temperature 2A cycling does not represent multi-cell EV packs in Indian ambient conditions.
- **Thresholds pending expert review**: The `60% / 80%` SoH bands and `48 °C` thermal cutoff are assumed values from published guidance; ground-truth labels use these same policy thresholds, so threshold-shift sensitivity tests estimation quality for the policy, not the policy itself.
