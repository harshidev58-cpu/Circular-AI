# CircularAI India

[![CI](https://github.com/harshidev58-cpu/Circular-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/harshidev58-cpu/Circular-AI/actions/workflows/ci.yml)

CircularAI India is a student prototype for the SEVA FIRST / SFIC DTU Innovation Challenge (Screen-2). It implements a safety-gated, asymmetric-risk battery lifecycle decision layer in Next.js 14 and TypeScript that routes a retired EV battery pack to `CONTINUE_EV`, `REPAIR`, `SECOND_LIFE`, `RECYCLE`, or `TEST_REQUIRED`, backed by a Nested Leave-One-Battery-Out (LOBO) validation pipeline on the NASA PCoE Li-ion aging dataset and an editable placeholder economics sensitivity model.

## What Is Real vs. Simulated

| Component | Status | Location | Notes |
|---|---|---|---|
| Safety-first & asymmetric-cost engine | **Real (live TypeScript)** | `src/lib/decisionEngine.ts` | Hard safety gate, Normal(est, σ) expected-cost minimisation, demo RUL range |
| Unit tests & E2E smoke tests | **Real (Vitest + Playwright)** | `src/lib/__tests__/`, `e2e/` | Boundary, monotonicity, safety-override, and route smoke checks |
| Public dataset validation (v2) | **Real (Python + NASA PCoE)** | `validation/run.py`, `validation/results.json`, `/validation` | Nested LOBO across `B0005`, `B0006`, `B0007`, `B0018` (`636` cycles); `results_v1.json` preserved |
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

Evaluated in `validation/run.py` on **4 NASA PCoE cells** (`B0005`, `B0006`, `B0007`, `B0018`, `636` discharge cycles) with **zero test leakage** (smoothing window, heteroscedastic $\sigma(\widehat{\text{SoH}})$, and `C_UNSAFE` ratio tuned strictly inside training folds):

- **SoH Estimation**: MAE = `3.94` pts, RMSE = `4.29` pts (causal rolling median improves over raw Ridge MAE `4.40` pts).
- **Calibration**: Empirical coverage `78.5%` (nominal `80%`) and `88.7%` (nominal `90%`).
- **Routing Performance (v2, 4-cell 24 °C baseline, `636` cycles)**:
  - **Unsafe rate**: `0.94%` (`6 / 636` cycles — down from `2.04%` / `13` in v1). **Zero unsafe errors are not guaranteed.**
  - **`TEST_REQUIRED` deferral rate**: `28.46%` (`181 / 636` cycles — down from `46.07%` in v1).
  - **Wasteful under-routing rate**: `6.13%` (`39 / 636` cycles — up from `1.73%` in v1 due to conservative asymmetry).
  - **Decided agreement**: `90.11%` (overall exact agreement `64.47%`).
- **Expanded Multi-Regime Run (`validation/results_v3.json`, `18` cells / `1,448` cycles across 4 °C, 24 °C, 43 °C)**:
  - Per-regime MAE: `3.94` pts (`FY08Q4 24C`), `2.41` pts (`SquareWave 24C`), `1.68` pts (`43C`, `0%` unsafe via safety gate), `10.97` pts (`4C`).
  - Pooled across all 18 cells: SoH MAE `10.74` pts (`95% CI [6.55, 16.97]`), `2.35%` unsafe (`34 / 1,448`), `79.28%` `TEST_REQUIRED` deferral (`95% CI [62.21%, 90.48%]`). LFP validation remains pending (`0` LFP cells on disk; see `validation/DATASETS.md`).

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
