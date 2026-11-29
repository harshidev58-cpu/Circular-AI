# CircularAI India

CircularAI India is a student prototype for the SEVA FIRST / SFIC DTU Innovation Challenge (Screen-2). It implements a safety-gated, uncertainty-aware battery lifecycle decision layer in Next.js 14 and TypeScript that routes a retired EV battery pack to `CONTINUE_EV`, `REPAIR`, `SECOND_LIFE`, `RECYCLE`, or `TEST_REQUIRED`, backed by a leakage-free validation pipeline on the NASA PCoE Li-ion aging dataset and an editable placeholder economics sensitivity model.

## What Is Real vs. Simulated

| Component | Status | Location | Notes |
|---|---|---|---|
| Safety-first & uncertainty-aware decision engine | **Real (live TypeScript)** | `src/lib/decisionEngine.ts` | Deterministic rules, Normal CDF certainty, `TEST_REQUIRED` gate, RUL demo estimate |
| Unit tests (11 tests) | **Real (Vitest)** | `src/lib/__tests__/` | Covers boundaries, safety overrides, certainty tiers, economics |
| Public dataset validation | **Real (Python + NASA PCoE)** | `validation/run.py`, `validation/results.json`, `/validation` | Leave-One-Battery-Out CV across `B0005`, `B0006`, `B0007`, `B0018` |
| Economics sensitivity model | **Placeholder assumptions** | `src/lib/economics.ts`, `/economics` | Editable INR assumptions; break-even & Recharts sensitivity |
| Battery profiles & telemetry | **Simulated** | `src/data/batteries.ts` | 6 synthetic fleet archetypes (`IND-EVB-*`) |
| Vision concept pages | **Illustrative concepts (not yet built)** | `/dashboard`, `/journey`, `/battery-journey`, `/energy`, `/marketplace`, `/logistics`, `/government`, `/command`, `/mission` | Grouped under *Vision (not yet built)* with persistent banner |

## How the Decision Engine Works

```mermaid
flowchart TD
    A[Battery Inputs: SoH, Temp, Cycles, Age, Faults, DataTier] --> B{Safety Gate: maxTempC >= 48C, safetyFlag, or optional limits?}
    B -- Yes --> C[RECYCLE - Mandatory Safety Override, RUL = 0]
    B -- No --> D[Compute Margin to 60/70/80 & Certainty via Normal CDF]
    D --> E{SoH & Fault Provisional Route}
    E -- "SoH >= 80" --> F[Provisional: CONTINUE_EV]
    E -- "70 <= SoH <= 80 + Fault" --> G[Provisional: REPAIR]
    E -- "60 <= SoH <= 80" --> H[Provisional: SECOND_LIFE]
    E -- "SoH < 60" --> I[Provisional: RECYCLE]
    F & G & H & I --> J{Certainty >= 80%?}
    J -- No --> K[TEST_REQUIRED - Physical Capacity Test Recommended]
    J -- Yes --> L[Emit Provisional Route + Demo RUL Range]
```

### Thresholds (Assumptions Pending Expert Review)

All thresholds are centralized in `THRESHOLDS` (`src/lib/decisionEngine.ts`) with optional `LFP` / `NMC` overrides:
- `continueEvMinSoh`: `80%`
- `repairMinSoh`: `70%` (with `repairableFault` or `voltageAnomaly`)
- `secondLifeMinSoh`: `60%`
- `criticalTempC`: `48 °C`
- Optional safety signals (marked *"assumption, needs expert review"*): `tempRiseRateCPerMin >= 2.0 °C/min`, `cellVoltageDeltaMv >= 150 mV`, `internalResistanceGrowthPct >= 50%`.

**Note:** These thresholds are assumed values from published second-life guidance and are pending domain expert review. See `docs/ASSUMPTIONS.md`.

### Certainty Formula

- Default SoH uncertainty by telemetry tier (modelling assumptions): `FULL_BMS = ±2 pts`, `SERVICE_CHECK = ±4 pts`, `BASIC = ±8 pts`.
- Margin: $\text{margin} = \min(|\text{SoH} - 60|, |\text{SoH} - 70|, |\text{SoH} - 80|)$.
- Certainty: $\text{certainty} = \text{round}\big(\Phi(\text{margin} / \text{uncertainty}) \times 100\big)$, where $\Phi$ is the standard normal CDF.
- If `certainty < 80%` and the safety gate did not fire, the engine outputs `TEST_REQUIRED` with the SoH interval and provisional route.

## Validation Results

Evaluated in `validation/run.py` on the **NASA PCoE Li-ion Battery Aging Dataset** (`B0005`, `B0006`, `B0007`, `B0018`, 636 discharge cycles) using **Leave-One-Battery-Out (LOBO)** splitting (zero cycle leakage). Full metrics and plots are in [`validation/results.json`](validation/results.json) and rendered at `/validation`:

- **SoH Estimation (Held-Out)**: MAE = `4.4` pts, RMSE = `4.6` pts
- **RUL Estimation (Held-Out)**: MAE = `20.55` cycles (to 80%), `30.68` cycles (to 70%), `13.78` cycles (to 60%)
- **Decision Agreement (with uncertainty = ±4.6 pts)**:
  - Overall exact agreement: `50.16%` (`46.07%` gated to `TEST_REQUIRED`)
  - Agreement on decided cases (non-`TEST_REQUIRED`): `93.0%`
  - Dangerous error rate (ground-truth `RECYCLE` routed to reuse): `1.89%` (`12 / 636` cycles)

## Limitations

1. **Lab cells vs. Indian field packs**: NASA PCoE uses 18650 laboratory cells (~2 Ah) at controlled temperatures, not multi-cell EV packs in Indian ambient conditions.
2. **Thresholds pending expert review**: `80/70/60%` SoH bands and `48 °C` / optional safety limits are unverified assumptions.
3. **Placeholder economics**: Rupee values in `src/lib/economics.ts` are editable placeholder assumptions, not verified market quotes.
4. **Demo RUL**: RUL in the TypeScript engine uses a simple linear degradation rate `(100 - SoH) / ageMonths` labelled as a demo estimate.

## Roadmap

1. **Phase 1 (Current)**: Uncertainty-aware decision engine, public-dataset LOBO validation, economics sensitivity, and honest UI separation.
2. **Phase 2**: Calibrate thresholds with domain experts and expand validation to CALCE / Oxford / Indian fleet telemetry.
3. **Phase 3**: Pilot integration with fleet depots, certified refurbishers, and EPR compliance workflows.

## References

- **RMI India (2022)** — Second-life EV battery reuse and circular economy guidance for India.
- **WRI India** — EV battery lifecycle management and safety frameworks.
- **NITI Aayog** — National Digital Battery Passport & Battery Swapping/EPR policy context.
- **NASA PCoE** — B. Saha and K. Goebel (2007), *"Battery Data Set"*, NASA Ames Prognostics Data Repository.
- **CALCE** — Center for Advanced Life Cycle Engineering, University of Maryland Battery Data.
- **Oxford** — C. Birkl (2017), *"Oxford Battery Degradation Dataset 1"*, University of Oxford ORA.
- **IEC 63330** — Requirements for reuse of secondary batteries.

## Run Instructions

```bash
# Install dependencies
npm i

# Run development server
npm run dev

# Run unit tests
npm test

# Lint & build for production
npm run lint
npm run build
```

For Python validation (`validation/results.json` is already generated):
```bash
python3 -m venv validation/.venv
source validation/.venv/bin/activate
pip install -r validation/requirements.txt
python validation/run.py
```
