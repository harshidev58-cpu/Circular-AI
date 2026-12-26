# CircularAI India

[![CI](https://github.com/harshidev58-cpu/Circular-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/harshidev58-cpu/Circular-AI/actions/workflows/ci.yml)

CircularAI India is a student prototype for the SEVA FIRST / SFIC DTU Innovation Challenge (Screen-2). It implements a safety-gated, asymmetric-risk battery lifecycle decision layer in Next.js 14 and TypeScript that routes a retired EV battery pack to `CONTINUE_EV`, `REPAIR`, `SECOND_LIFE`, `RECYCLE`, or `TEST_REQUIRED`, backed by a Nested Leave-One-Battery-Out (LOBO) validation pipeline on the NASA PCoE Li-ion aging dataset and an editable placeholder economics sensitivity model.

## What Is Real vs. Simulated

| Component | Status | Location | Notes |
|---|---|---|---|
| Safety-first & asymmetric-cost engine | **Real (live TypeScript)** | `src/lib/decisionEngine.ts` | Hard safety gate, Normal(est, σ) expected-cost minimisation, demo RUL range |
| Unit tests & E2E smoke tests | **Real (Vitest + Playwright)** | `src/lib/__tests__/`, `e2e/` | Boundary, monotonicity, safety-override, and route smoke checks |
| Public dataset validation (v4) | **Real (Python + NASA PCoE)** | `validation/run_v4.py`, `validation/results_v4.json`, `/validation` | Nested LOBO across 18 cells (`1,310` clean cycles, 4 regimes); `results_v1`/`v2`/`v3` preserved |
| Economics sensitivity model | **Placeholder assumptions** | `src/lib/economics.ts`, `/economics` | Editable INR assumptions; `failureRiskCostInr` linked to `C_UNSAFE` |
| Battery profiles & telemetry | **Simulated** | `src/data/batteries.ts` | 6 synthetic fleet archetypes (`IND-EVB-*`) |
| Vision concept pages | **Illustrative concepts (not yet built)** | `/dashboard`, `/journey`, `/battery-journey`, `/energy`, `/marketplace`, `/logistics`, `/government`, `/command`, `/mission` | Grouped under *Vision (not yet built)* with persistent banner |

## Decision Rule: Safety Gate + Asymmetric Expected-Cost Minimisation

1. **Hard Safety Gate (never overridable)**: `maxTempC >= 48 °C`, `safetyFlag`, or optional safety limits (`tempRiseRateCPerMin`, `cellVoltageDeltaMv`, `internalResistanceGrowthPct`) immediately mandate `RECYCLE` (`RUL = 0`).
2. **True-Level Probabilities**: Model $\text{SoH}_{\text{true}} \sim \mathcal{N}(\widehat{\text{SoH}}, \sigma^2)$ using the data-tier $\sigma$ (`FULL_BMS = 2`, `SERVICE_CHECK = 4`, `BASIC = 8` pts) or explicit `sohUncertaintyPts`. Compute $P(\text{level}=j)$ for $j \in \{0: <60\%, 1: 60\text{–}80\%, 2: \ge 80\%\}$ from the standard normal CDF $\Phi$.
3. **Expected Cost**:
   - Choosing $k > j$ (unsafe): $C_{\text{UNSAFE}} \cdot (k - j)$
   - Choosing $k < j$ (wasteful): $C_{\text{WASTE}} \cdot (j - k)$
   - Correct ($k = j$): $0$
   - Deferring (`TEST_REQUIRED`): $C_{\text{TEST}}$
   - Default config (`COST_CONFIG`): `C_UNSAFE = 10`, `C_WASTE = 1`, `C_TEST = 0.5` *(assumption — pending expert review; see `docs/THRESHOLD_REVIEW.md`)*.

## Validation Summary (NASA PCoE, Nested LOBO)

Evaluated in `validation/run_v4.py` on **18 NASA PCoE `18650 LiCoO2/NCA-class` cells** (`1,310` clean cycles across 4 operating regimes) with **zero test leakage** (causal rolling median window, heteroscedastic $\sigma(\widehat{\text{SoH}})$, and `C_UNSAFE` tuned strictly inside training cells):

- **Headline (`v4` `base_8 + op_cond`, Ridge)**:
  - **SoH Estimation**: MAE = `3.84` pts, RMSE = `4.90` pts
  - **Calibration**: Empirical coverage `81.5%` (nominal `80%`) and `91.3%` (nominal `90%`)
  - **Routing**: Unsafe rate `0.23%` (`3 / 1,310` cycles — **zero unsafe errors are not guaranteed**), `TEST_REQUIRED` deferral `47.1%` (`617 / 1,310`), wasteful `3.05%` (`40 / 1,310`), decided agreement `93.8%`
- **Where the improvement came from**:
  - `v3` pooled (all `1,448` cycles, no operating conditions): MAE `10.74` pts, unsafe `2.35%` (`34 / 1,448`), deferral `79.28%`
  - `v4` `base_8` (without the `138` artifact cycles): MAE `4.63` pts, unsafe `1.6%` (`21 / 1,310`), deferral `68.32%` — **most of the first improvement came from removing the 138 artifact cycles** (`B0042–B0044`, cycles `41–86`, `<0.2 Ah` at `4 °C / 4 A`, recovered at cycle `87`; decided after seeing the `v3` run; see `validation/EXCLUSIONS.md`)
  - `v4` `base_8 + op_cond` (adding `ambient_temp_c` and `mean_current_a`): MAE `3.84` pts, unsafe `0.23%` (`3 / 1,310`), deferral `47.1%`
- **Unseen-condition generalisation (Leave-One-Condition-Out)**:
  - SoH MAE `6.52` pts (RMSE `8.25` pts), calibration **`61.3% / 72.9%`** (nominal `80% / 90%` — **uncertainty is overconfident on unseen conditions**), unsafe `0.53%` (`7 / 1,310`), deferral `47.02%` (`56.56%` with OOD check, which fires on `42.9%` of cycles).
- **Scope**: All `18` cells are NASA PCoE `18650 LiCoO2/NCA-class` lab cells; **no multi-dataset or LFP validation is claimed** (`0` LFP cells on disk; see `validation/DATASETS.md`).

## Limitations

1. **Small sample & lab cells**: Only `4` NASA PCoE 18650 lab cells (~2 Ah) are evaluated; only `B0006` degrades below `69%` SoH. Oxford ORA and CALCE CS2 direct automated URLs returned HTTP 404 (documented in `validation/README.md`).
2. **Thresholds & costs pending review**: All thresholds and cost ratios are unverified assumptions (`docs/THRESHOLD_REVIEW.md`).
3. **Placeholder economics**: Rupee figures in `src/lib/economics.ts` need real Indian OEM/recycler quotes (`docs/ASSUMPTIONS.md`, `docs/interviews/`).

## Run Instructions

```bash
npm i
npm run dev       # Development server (http://localhost:3000)
npm run lint      # ESLint check
npm test          # Vitest unit tests
npm run build     # Production build
npm run test:e2e  # Playwright smoke tests across all routes
```

Reproduce Python validation:
```bash
python3 -m venv validation/.venv && validation/.venv/bin/pip install -r validation/requirements.txt && validation/.venv/bin/python validation/run.py
```
