# CircularAI India — System Architecture

## Data & Decision Flow

```mermaid
flowchart LR
    A[Inputs: SoH, Cycles, Age, Temp, Faults, DataTier] --> B[Battery Record: Simulated / Scanned / Telemetry]
    B --> C[Health & RUL Estimator: Linear Demo RUL / Python Ridge LOBO]
    C --> D{Safety Gate: maxTempC >= 48C, safetyFlag, Optional Limits}
    D -- Triggered --> E[RECYCLE: Mandatory Override]
    D -- Clear --> F[Certainty Gate: Normal CDF of Margin / Uncertainty]
    F -- "< 80%" --> G[TEST_REQUIRED + Provisional Route]
    F -- ">= 80%" --> H[CONTINUE_EV / REPAIR / SECOND_LIFE / RECYCLE]
    H --> I[Outputs: Passport, Reasoning, Economics Comparison]
    G --> I
    E --> I
```

## Module Responsibilities

- `src/lib/decisionEngine.ts`: Centralized `THRESHOLDS`, `standardNormalCdf`, safety-first override, certainty calculation, `TEST_REQUIRED` gate, and demo RUL range.
- `src/lib/economics.ts`: Placeholder INR valuation per route, break-even `newPackPricePerKwhInr` solver, and safety-wins reconciliation.
- `src/data/batteries.ts`: Six synthetic fleet archetypes (`IND-EVB-*`) for demonstration.
- `validation/run.py`: Leakage-free Leave-One-Battery-Out (LOBO) pipeline on NASA PCoE cells outputting `validation/results.json`.
- `app/`: Next.js 14 App Router pages separating core implemented tools (`/`, `/scan`, `/passport`, `/intelligence`, `/analysis`, `/validation`, `/economics`, `/roadmap`, `/about`) from illustrative vision concepts.
