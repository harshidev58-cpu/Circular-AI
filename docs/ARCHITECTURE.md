# CircularAI India — System Architecture

## Data & Decision Flow

```mermaid
flowchart LR
    A[Inputs: SoH, Cycles, Age, Temp, Faults, DataTier] --> B[Battery Record: Simulated / Scanned / Telemetry]
    B --> C[Health & RUL Estimator: Linear Demo RUL / Python Ridge + Causal Median]
    C --> D{Hard Safety Gate: maxTempC >= 48C, safetyFlag, Optional Limits}
    D -- Triggered --> E[RECYCLE: Mandatory Override]
    D -- Clear --> F[Asymmetric Expected-Cost Minimisation: Normal CDF + C_UNSAFE / C_WASTE / C_TEST]
    F -- "C_TEST < min commit cost" --> G[TEST_REQUIRED + Provisional Route]
    F -- "Commit level wins" --> H[CONTINUE_EV / REPAIR / SECOND_LIFE / RECYCLE]
    H --> I[Outputs: Passport, Cost Breakdown, Economics Comparison]
    G --> I
    E --> I
```

## Module Responsibilities

- `src/lib/decisionEngine.ts`: Centralized `THRESHOLDS`, `COST_CONFIG` (`C_UNSAFE=10, C_WASTE=1, C_TEST=0.5`), `standardNormalCdf`, hard safety-first override, asymmetric expected-cost minimisation, `TEST_REQUIRED` gate, and demo RUL range.
- `src/lib/economics.ts`: Placeholder INR valuation per route (with `failureRiskCostInr` linked to `COST_CONFIG.C_UNSAFE`), break-even `newPackPricePerKwhInr` solver, and safety-wins reconciliation.
- `src/data/batteries.ts`: Six synthetic fleet archetypes (`IND-EVB-*`) for demonstration.
- `validation/run_v4.py` (and `validation/run.py`): Leakage-free Nested Leave-One-Battery-Out (LOBO) and Leave-One-Condition-Out pipelines on NASA PCoE cells outputting `validation/results_v4.json` (18 cells, 1,310 clean cycles; `results_v1.json`, `results.json`, and `results_v3.json` preserved).
- `app/`: Next.js 14 App Router pages separating core implemented tools (`/`, `/scan`, `/passport`, `/intelligence`, `/analysis`, `/validation`, `/economics`, `/roadmap`, `/about`) from illustrative vision concepts.
